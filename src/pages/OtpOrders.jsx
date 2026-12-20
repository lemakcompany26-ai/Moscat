
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { Link, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { otpOrderAction } from "../lib/otpOrders";
import InnerPage from "../components/InnerPage";
import "./OtpOrders.css";

const FINAL_STATES = [
  "received",
  "cancelled",
  "expired",
  "failed"
];

const money = value =>
  `₦${Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

const formatDate = value => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-NG");
};

const isRental = order =>
  order?.service_type === "number-rentals";

const getMinutes = order => {
  if (!order || isRental(order)) return null;

  const configured = Number(order.session_minutes);

  if (configured === 3 || configured === 10) {
    return configured;
  }

  if (order.server_key === "server_1") return 3;
  if (order.server_key === "server_2") return 10;

  return null;
};

const getExpiry = order => {
  if (!order) return null;

  if (isRental(order)) {
    return order.expires_at || null;
  }

  if (order.service_type === "email-otp") {
    return (
      order.otp_expires_at ||
      order.expires_at ||
      order.session_expires_at ||
      null
    );
  }

  if (order.service_type === "sms-otp") {
    if (order.otp_expires_at) return order.otp_expires_at;
    if (order.session_expires_at) return order.session_expires_at;

    const minutes = getMinutes(order);

    if (minutes && order.created_at) {
      return new Date(
        new Date(order.created_at).getTime() +
          minutes * 60000
      ).toISOString();
    }
  }

  return null;
};

const codeFrom = body => {
  const match = String(body || "").match(
    /(?:^|\D)(\d{4,8})(?:\D|$)/
  );

  return match?.[1] || "";
};

function Countdown({ expiry, now }) {
  if (!expiry) {
    return (
      <span className="mc-time-pending">
        Provider timer pending
      </span>
    );
  }

  const timestamp = new Date(expiry).getTime();

  if (!Number.isFinite(timestamp)) {
    return <span>Timer unavailable</span>;
  }

  const remaining = Math.max(
    0,
    Math.floor((timestamp - now) / 1000)
  );

  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;

  const display =
    hours > 0
      ? `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
      : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  return (
    <span
      className={
        remaining === 0
          ? "mc-time-expired"
          : "mc-time-active"
      }
    >
      <strong>{display}</strong>
      <small>
        {remaining === 0 ? "Expired" : "remaining"}
      </small>
    </span>
  );
}

function TypingIndicator({ rental = false }) {
  return (
    <div className="mc-chat-typing" aria-live="polite">
      <span className="mc-chat-typing-avatar">M</span>

      <div className="mc-chat-typing-content">
        <b>
          {rental
            ? "Checking rental inbox"
            : "Waiting for incoming message"}
        </b>

        <span className="mc-chat-dots">
          <i />
          <i />
          <i />
        </span>
      </div>
    </div>
  );
}

function StatusLabel({ status }) {
  const labels = {
    waiting: "Waiting",
    active: "Active",
    pending: "Pending",
    confirmation_pending: "Provider confirmation",
    received: "OTP received",
    cancelled: "Cancelled",
    expired: "Expired",
    failed: "Failed",
    processing: "Processing"
  };

  return labels[status] || status || "Unknown";
}

export default function OtpOrders() {
  const location = useLocation();

  const [orders, setOrders] = useState([]);
  const [messages, setMessages] = useState([]);

  const [selected, setSelected] = useState(
    location.state?.orderId || ""
  );

  const [chatClosed, setChatClosed] = useState(false);

  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [expiryBusy, setExpiryBusy] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [lastUpdate, setLastUpdate] = useState(null);
  const [now, setNow] = useState(Date.now());

  const expiryStarted = useRef(new Set());
  const activeRequest = useRef(false);
  const cancelRequest = useRef(false);
  const mountedRef = useRef(true);

  // A newly opened order from a purchase page should open its chat.
  // Background order refreshes never reopen a chat the user closed.
  useEffect(() => {
    const requested = location.state?.orderId;

    if (requested) {
      setSelected(requested);
      setChatClosed(false);
      setNotice("");
      setError("");
    }
  }, [location.state?.orderId]);

  const active = useMemo(() => {
    if (chatClosed) return null;

    return (
      orders.find(
        order => String(order.id) === String(selected)
      ) ||
      (!selected ? orders[0] : null) ||
      null
    );
  }, [orders, selected, chatClosed]);

  const incoming = useMemo(
    () =>
      messages.filter(
        message => message.sender !== "user"
      ),
    [messages]
  );

  const latestCode = useMemo(
    () =>
      [...incoming]
        .reverse()
        .map(message => codeFrom(message.body))
        .find(Boolean) || "",
    [incoming]
  );

  const expiry = getExpiry(active);
  const rental = isRental(active);
  const minutes = getMinutes(active);

  const final =
    !active || FINAL_STATES.includes(active.status);

  const address =
    active?.phone_number ||
    active?.email_address ||
    "";

  const canCancel = Boolean(
    active &&
      !rental &&
      !latestCode &&
      active.can_cancel !== false &&
      ["waiting", "active", "pending"].includes(
        active.status
      ) &&
      (
        active.provider_order_id ||
        active.provider_request_id
      )
  );

  // Load only the signed-in user's orders.
  // This callback deliberately does not depend on selected order
  // or navigation state, preventing refresh loops and chat reopening.
  const loadOrders = useCallback(async () => {
    const {
      data: auth,
      error: authError
    } = await supabase.auth.getUser();

    if (authError || !auth?.user) {
      if (mountedRef.current) {
        setError("Sign in to view your OTP orders.");
        setLoading(false);
      }
      return [];
    }

    const {
      data,
      error: queryError
    } = await supabase
      .from("otp_orders")
      .select("*")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false });

    if (queryError) {
      if (mountedRef.current) {
        setError(
          queryError.message ||
            "Could not load OTP orders."
        );
        setLoading(false);
      }
      return [];
    }

    const rows = data || [];

    if (mountedRef.current) {
      setOrders(rows);

      setSelected(previous => {
        if (
          previous &&
          rows.some(
            order => String(order.id) === String(previous)
          )
        ) {
          return previous;
        }

        return rows[0]?.id || "";
      });

      setLoading(false);
    }

    return rows;
  }, []);

  const loadMessages = useCallback(
    async (orderId, quiet = false) => {
      if (!orderId) return [];

      if (!quiet && mountedRef.current) {
        setChecking(true);
      }

      const {
        data,
        error: queryError
      } = await supabase
        .from("otp_order_messages")
        .select("*")
        .eq("order_id", orderId)
        .order("created_at", { ascending: true });

      if (!queryError) {
        if (mountedRef.current) {
          setMessages(data || []);
          setLastUpdate(new Date());
        }

        if (!quiet) setError("");

        return data || [];
      }

      if (!quiet && mountedRef.current) {
        setError(
          queryError.message ||
            "Could not load chat messages."
        );
      }

      return [];
    },
    []
  );

  const refreshOrder = useCallback(
    async (order, quiet = false) => {
      if (!order || FINAL_STATES.includes(order.status)) {
        return null;
      }

      if (activeRequest.current || cancelRequest.current) {
        return null;
      }

      if (
        order.status === "confirmation_pending" &&
        !order.provider_order_id
      ) {
        return null;
      }

      activeRequest.current = true;

      if (!quiet && mountedRef.current) {
        setChecking(true);
        setError("");
      }

      try {
        const action = isRental(order)
          ? "rental_messages"
          : "check";

        const result = await otpOrderAction(action, {
          order_id: order.id
        });

        if (!mountedRef.current) return result;

        if (result.status) {
          setOrders(previous =>
            previous.map(item =>
              String(item.id) === String(order.id)
                ? {
                    ...item,
                    status: result.status,

                    ...(result.otp_expires_at
                      ? {
                          otp_expires_at:
                            result.otp_expires_at
                        }
                      : {}),

                    ...(result.expires_at
                      ? {
                          expires_at: result.expires_at
                        }
                      : {}),

                    ...(result.phone_number
                      ? {
                          phone_number:
                            result.phone_number
                        }
                      : {}),

                    ...(result.email_address
                      ? {
                          email_address:
                            result.email_address
                        }
                      : {}),

                    ...(typeof result.can_cancel ===
                    "boolean"
                      ? {
                          can_cancel: result.can_cancel
                        }
                      : {})
                  }
                : item
            )
          );
        }

        await loadMessages(order.id, true);
        await loadOrders();

        return result;
      } catch (requestError) {
        if (!quiet && mountedRef.current) {
          setError(
            requestError.message ||
              "Could not check the provider inbox."
          );
        }

        return null;
      } finally {
        activeRequest.current = false;

        if (!quiet && mountedRef.current) {
          setChecking(false);
        }
      }
    },
    [loadMessages, loadOrders]
  );

  useEffect(() => {
    mountedRef.current = true;
    loadOrders();

    return () => {
      mountedRef.current = false;
    };
  }, [loadOrders]);

  // Countdown display.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  // Live chat subscription and provider polling.
  useEffect(() => {
    if (!active?.id) {
      setMessages([]);
      return undefined;
    }

    let mounted = true;

    loadMessages(active.id, true);

    const channel = supabase
      .channel(`moscat-otp-chat-${active.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "otp_order_messages",
          filter: `order_id=eq.${active.id}`
        },
        () => {
          if (mounted) {
            loadMessages(active.id, true);
          }
        }
      )
      .subscribe();

    const interval = window.setInterval(() => {
      if (mounted) {
        refreshOrder(active, true);
      }
    }, 12000);

    return () => {
      mounted = false;
      window.clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [
    active?.id,
    loadMessages,
    refreshOrder
  ]);

  // Automatically process temporary OTP expiry.
  useEffect(() => {
    if (!active || rental || latestCode) return;
    if (FINAL_STATES.includes(active.status)) return;
    if (!expiry) return;

    const expiryTime = new Date(expiry).getTime();

    if (
      !Number.isFinite(expiryTime) ||
      expiryTime > now
    ) {
      return;
    }

    const orderKey = String(active.id);

    if (expiryStarted.current.has(orderKey)) return;

    expiryStarted.current.add(orderKey);
    setExpiryBusy(true);
    setError("");

    otpOrderAction("expire", {
      order_id: active.id
    })
      .then(async result => {
        if (!mountedRef.current) return;

        if (result.status) {
          setOrders(previous =>
            previous.map(item =>
              String(item.id) === orderKey
                ? {
                    ...item,
                    status: result.status,
                    can_cancel: false
                  }
                : item
            )
          );
        }

        if (result.status === "received") {
          setNotice(
            "Your OTP arrived before expiry. No refund was made."
          );
        } else if (result.status === "expired") {
          setNotice(
            result.refund?.refunded === true
              ? "Your OTP session expired. The chat is closed and your wallet refund was processed."
              : "Your OTP session expired. The provider confirmed expiry. Check your wallet transaction history for the refund."
          );

          setChatClosed(true);
        } else {
          setNotice(
            result.message ||
              "The provider expiry status was updated."
          );
        }

        await loadOrders();
      })
      .catch(requestError => {
        if (!mountedRef.current) return;

        setError(
          requestError.message ||
            "Expiry could not be confirmed. You can retry manually."
        );

        expiryStarted.current.delete(orderKey);
      })
      .finally(() => {
        if (mountedRef.current) {
          setExpiryBusy(false);
        }
      });
  }, [
    active,
    expiry,
    latestCode,
    now,
    rental,
    loadOrders
  ]);

  // Cancellation is performed by the secure backend.
  // The backend must confirm provider cancellation before refunding.
  async function cancelOrder() {
    if (
      !active ||
      !canCancel ||
      cancelBusy ||
      cancelRequest.current
    ) {
      return;
    }

    cancelRequest.current = true;
    setCancelBusy(true);
    setError("");
    setNotice("");

    try {
      const result = await otpOrderAction("cancel", {
        order_id: active.id
      });

      if (!mountedRef.current) return;

      if (result.status === "received") {
        setNotice(
          "An OTP arrived before cancellation. Your order remains active and no refund was made."
        );

        setOrders(previous =>
          previous.map(item =>
            String(item.id) === String(active.id)
              ? {
                  ...item,
                  status: "received",
                  can_cancel: false
                }
              : item
          )
        );

        await loadMessages(active.id, true);
      } else if (result.status === "cancelled") {
        setOrders(previous =>
          previous.map(item =>
            String(item.id) === String(active.id)
              ? {
                  ...item,
                  status: "cancelled",
                  can_cancel: false
                }
              : item
          )
        );

        // Clear the chat messages and close the chat only
        // after the backend confirms the provider cancellation.
        setMessages([]);
        setChatClosed(true);

        if (result.refund?.refunded === true) {
          setNotice(
            "Order cancelled successfully. Your MOSCAT wallet refund has been processed."
          );
        } else if (result.refund?.refunded === false) {
          setNotice(
            "The provider cancelled the order, but the wallet refund was not confirmed. Please contact MOSCAT support with this order."
          );
        } else {
          setNotice(
            "Provider cancellation confirmed. Refresh your wallet and transaction history to verify the refund."
          );
        }
      } else {
        // Do not close the chat for an unconfirmed cancellation.
        setNotice(
          result.message ||
            "The provider has not confirmed cancellation yet. Your order remains available."
        );
      }

      await loadOrders();
    } catch (requestError) {
      if (!mountedRef.current) return;

      setError(
        requestError.message ||
          "Cancellation was not confirmed. No refund should be assumed."
      );

      await loadOrders();
    } finally {
      cancelRequest.current = false;

      if (mountedRef.current) {
        setCancelBusy(false);
      }
    }
  }

  async function copyValue(value, label) {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(String(value));

      setNotice(`${label} copied.`);
      setError("");
    } catch {
      setError(
        `Could not copy ${label.toLowerCase()}.`
      );
    }
  }

  async function refreshAll() {
    setLoading(true);
    setError("");

    const rows = await loadOrders();

    const current = rows.find(
      order => String(order.id) === String(selected)
    );

    if (current && !FINAL_STATES.includes(current.status)) {
      await refreshOrder(current);
    } else if (current) {
      await loadMessages(current.id, true);
    }
  }

  function openOrder(order) {
    setSelected(order.id);
    setChatClosed(false);
    setNotice("");
    setError("");
  }

  function closeChat() {
    setChatClosed(true);
    setMessages([]);
    setNotice("Chat closed. Your order remains in history.");
  }

  const sessionLabel = rental
    ? "Purchased rental duration"
    : active?.service_type === "email-otp"
      ? "Email session"
      : "SMS session";

  const durationLabel = rental
    ? active?.duration_months
      ? `${active.duration_months} month${Number(active.duration_months) === 1 ? "" : "s"}`
      : "Provider rental period"
    : minutes
      ? `${minutes} minutes`
      : "Provider session";

  return (
    <InnerPage
      title="OTP Chat"
      desc="Your SMS numbers, email inboxes and rental messages."
    >
      <div className="mc-chat-page">
        <div className="mc-chat-toolbar">
          <span>{orders.length} orders</span>

          <button
            type="button"
            className="mos-secondary-btn"
            disabled={loading}
            onClick={refreshAll}
          >
            {loading ? "Refreshing..." : "↻ Refresh orders"}
          </button>
        </div>

        {error && (
          <div
            className="mos-message mc-chat-alert"
            role="alert"
          >
            {error}
          </div>
        )}

        {notice && (
          <div
            className="mos-message mc-chat-notice"
            role="status"
          >
            {notice}
          </div>
        )}

        {loading && (
          <div className="mos-content-card">
            Loading your OTP orders...
          </div>
        )}

        {!loading && !orders.length && (
          <div className="mos-content-card mc-chat-empty">
            <div className="mc-chat-empty-icon">✉</div>

            <h2>No OTP orders yet</h2>

            <p>
              Your purchased numbers and email inboxes
              will appear here.
            </p>

            <Link
              className="mos-primary-btn"
              to="/services/sms-otp"
            >
              Get an SMS number
            </Link>
          </div>
        )}

        {!!orders.length && (
          <div className="mc-chat-layout">
            <aside className="mc-chat-list">
              <h3>Your orders</h3>

              {orders.map(order => (
                <button
                  type="button"
                  key={order.id}
                  className={
                    "mc-chat-order " +
                    (
                      active?.id === order.id
                        ? "selected"
                        : ""
                    )
                  }
                  onClick={() => openOrder(order)}
                >
                  <span className="mc-chat-avatar">
                    ✉
                  </span>

                  <span className="mc-chat-order-info">
                    <b>
                      {order.service_name ||
                        order.service_type}
                    </b>

                    <small>
                      {order.phone_number ||
                        order.email_address ||
                        "Waiting for address"}
                    </small>

                    <small>
                      {formatDate(order.created_at)}
                    </small>
                  </span>

                  <span
                    className={
                      `mc-chat-order-status ${order.status}`
                    }
                  >
                    <StatusLabel status={order.status} />
                  </span>
                </button>
              ))}
            </aside>

            {!active && (
              <section className="mc-chat-closed">
                <div className="mc-chat-empty-icon">
                  ✓
                </div>

                <h2>Chat closed</h2>

                <p>
                  Your order remains in your order history.
                  Select an order to view its details.
                </p>
              </section>
            )}

            {active && (
              <section className="mc-chat-window">
                <header className="mc-chat-header">
                  <div className="mc-chat-header-main">
                    <span className="mc-chat-header-icon">
                      M
                    </span>

                    <div>
                      <small>
                        PRIVATE MOSCAT LIVE CHAT
                      </small>

                      <h2>
                        {active.service_name ||
                          "Verification order"}
                      </h2>

                      <p>
                        {active.status === "received"
                          ? "Verification message received"
                          : active.status === "cancelled"
                            ? "Order cancelled"
                            : active.status === "expired"
                              ? "Session expired"
                              : rental
                                ? "Rental inbox"
                                : "Waiting for verification message"}
                      </p>
                    </div>
                  </div>

                  <span className="mc-chat-live">
                    <i />
                    <StatusLabel status={active.status} />
                  </span>
                </header>

                <div className="mc-chat-address">
                  <div>
                    <small>
                      {active.email_address
                        ? "EMAIL ADDRESS"
                        : "PHONE NUMBER"}
                    </small>

                    <strong>
                      {address ||
                        "Waiting for provider address"}
                    </strong>
                  </div>

                  {address && (
                    <button
                      type="button"
                      onClick={() =>
                        copyValue(
                          address,
                          active.email_address
                            ? "Email address"
                            : "Phone number"
                        )
                      }
                    >
                      Copy
                    </button>
                  )}
                </div>

                <div className="mc-chat-details">
                  <div>
                    <small>Wallet debit</small>
                    <b>{money(active.amount)}</b>
                  </div>

                  <div>
                    <small>{sessionLabel}</small>
                    <b>{durationLabel}</b>
                  </div>

                  <div>
                    <small>
                      {rental
                        ? "Rental expiry"
                        : "Countdown"}
                    </small>

                    <Countdown
                      expiry={expiry}
                      now={now}
                    />
                  </div>
                </div>

                {active.status ===
                  "confirmation_pending" && (
                  <div className="mc-chat-welcome">
                    <b>
                      Provider confirmation pending
                    </b>

                    <p>
                      Please wait while the provider order
                      is reconciled. Do not purchase the
                      same order again.
                    </p>
                  </div>
                )}

                <div className="mc-chat-code">
                  <div>
                    <small>VERIFICATION CODE</small>

                    <strong>
                      {latestCode || "------"}
                    </strong>
                  </div>

                  {latestCode && (
                    <button
                      type="button"
                      onClick={() =>
                        copyValue(
                          latestCode,
                          "Verification code"
                        )
                      }
                    >
                      Copy code
                    </button>
                  )}
                </div>

                <div className="mc-chat-messages">
                  {!messages.length && (
                    <div className="mc-chat-welcome">
                      <span className="mc-chat-welcome-icon">
                        ✉
                      </span>

                      <b>
                        {rental
                          ? "Your rental inbox is ready"
                          : active.status === "cancelled"
                            ? "This order has been cancelled"
                            : "Your temporary chat is ready"}
                      </b>

                      <p>
                        {rental
                          ? "Incoming messages for this rented number will appear here."
                          : active.status === "cancelled"
                            ? "The cancelled order is saved in your order history."
                            : "Keep this chat open. Your incoming verification message will appear here automatically."}
                      </p>
                    </div>
                  )}

                  {messages.map(message => {
                    const messageCode =
                      codeFrom(message.body);

                    return (
                      <article
                        key={message.id}
                        className={
                          "mc-chat-bubble " +
                          (
                            message.sender === "user"
                              ? "mine"
                              : ""
                          )
                        }
                      >
                        <small>
                          {message.sender === "user"
                            ? "You"
                            : "Incoming message"}
                        </small>

                        <p>{message.body}</p>

                        {messageCode && (
                          <button
                            type="button"
                            className="mc-chat-copy-inline"
                            onClick={() =>
                              copyValue(
                                messageCode,
                                "Verification code"
                              )
                            }
                          >
                            Copy code
                          </button>
                        )}

                        <time>
                          {formatDate(message.created_at)}
                        </time>
                      </article>
                    );
                  })}

                  {!latestCode &&
                    !FINAL_STATES.includes(active.status) && (
                      <TypingIndicator
                        rental={rental}
                      />
                    )}
                </div>

                <footer className="mc-chat-footer">
                  <button
                    type="button"
                    className="mos-secondary-btn"
                    disabled={
                      checking ||
                      final ||
                      expiryBusy ||
                      cancelBusy
                    }
                    onClick={() => refreshOrder(active)}
                  >
                    {checking
                      ? "Checking..."
                      : rental
                        ? "Refresh rental messages"
                        : "↻ Check now"}
                  </button>

                  {!rental && !final && (
                    <button
                      type="button"
                      className="mos-danger-btn"
                      disabled={
                        !canCancel ||
                        cancelBusy ||
                        expiryBusy
                      }
                      onClick={cancelOrder}
                    >
                      {cancelBusy
                        ? "Cancelling and refunding..."
                        : "Cancel and refund"}
                    </button>
                  )}

                  <button
                    type="button"
                    className="mos-secondary-btn"
                    disabled={cancelBusy || expiryBusy}
                    onClick={closeChat}
                  >
                    Close chat
                  </button>

                  <small>
                    {cancelBusy
                      ? "Waiting for provider cancellation confirmation..."
                      : expiryBusy
                        ? "Checking expiry and refund status..."
                        : lastUpdate
                          ? `Last checked ${lastUpdate.toLocaleTimeString()}`
                          : "Messages refresh automatically."}
                  </small>
                </footer>

                {rental && (
                  <p className="mc-chat-rental-note">
                    Rental purchases are final under the
                    current provider flow. Closing this chat
                    does not cancel the rental or refund the
                    rental payment.
                  </p>
                )}

                {latestCode && (
                  <p className="mc-chat-received-note">
                    <b>OTP received.</b> The order is complete
                    and cannot be refunded.
                  </p>
                )}

                {active.status === "cancelled" && (
                  <p className="mc-chat-received-note">
                    <b>Order cancelled.</b> This order remains
                    available in your order history.
                  </p>
                )}
              </section>
            )}
          </div>
        )}
      </div>
    </InnerPage>
  );
}
