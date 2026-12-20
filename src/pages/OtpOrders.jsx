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

const FINAL_STATES = ["received", "cancelled", "expired", "failed"];

const money = value =>
  `₦${Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

const formatDate = value =>
  value ? new Date(value).toLocaleString("en-NG") : "—";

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
        new Date(order.created_at).getTime() + minutes * 60000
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
    return <span className="mc-time-pending">Provider timer pending</span>;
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

  const display = hours > 0
    ? `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  return (
    <span className={remaining === 0 ? "mc-time-expired" : "mc-time-active"}>
      <strong>{display}</strong>
      <small>{remaining === 0 ? "Expired" : "remaining"}</small>
    </span>
  );
}

function TypingIndicator({ rental = false }) {
  return (
    <div className="mc-chat-typing" aria-live="polite">
      <span className="mc-chat-typing-avatar">M</span>
      <div className="mc-chat-typing-content">
        <b>{rental ? "Checking rental inbox" : "Waiting for incoming message"}</b>
        <span className="mc-chat-dots">
          <i />
          <i />
          <i />
        </span>
      </div>
    </div>
  );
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

  const active = useMemo(() => {
    if (chatClosed) return null;

    return (
      orders.find(order => String(order.id) === String(selected)) ||
      (!selected ? orders[0] : null) ||
      null
    );
  }, [orders, selected, chatClosed]);

  const incoming = useMemo(
    () => messages.filter(message => message.sender !== "user"),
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
  const final = !active || FINAL_STATES.includes(active.status);

  const address = active?.phone_number ||
    active?.email_address ||
    "";

  const canCancel = Boolean(
    active &&
    !rental &&
    !latestCode &&
    active.can_cancel !== false &&
    ["waiting", "active", "pending"].includes(active.status) &&
    (active.provider_order_id || active.provider_request_id)
  );

  const loadOrders = useCallback(async () => {
    const { data: auth, error: authError } =
      await supabase.auth.getUser();

    if (authError || !auth?.user) {
      setError("Sign in to view your OTP orders.");
      setLoading(false);
      return;
    }

    const { data, error: queryError } = await supabase
      .from("otp_orders")
      .select("*")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false });

    if (queryError) {
      setError(queryError.message || "Could not load OTP orders.");
      setLoading(false);
      return;
    }

    const rows = data || [];
    setOrders(rows);

    const requested = location.state?.orderId;

    if (
      requested &&
      rows.some(order => String(order.id) === String(requested))
    ) {
      setSelected(requested);
      setChatClosed(false);
    } else if (
      !rows.some(order => String(order.id) === String(selected)) &&
      rows.length
    ) {
      setSelected(rows[0].id);
    }

    setLoading(false);
  }, [location.state?.orderId, selected]);

  const loadMessages = useCallback(async (orderId, quiet = false) => {
    if (!orderId) return;

    if (!quiet) setChecking(true);

    const { data, error: queryError } = await supabase
      .from("otp_order_messages")
      .select("*")
      .eq("order_id", orderId)
      .order("created_at", { ascending: true });

    if (!queryError) {
      setMessages(data || []);
      setLastUpdate(new Date());
    } else if (!quiet) {
      setError(queryError.message || "Could not load chat messages.");
    }

    if (!quiet) setChecking(false);
  }, []);

  const refreshOrder = useCallback(async (order, quiet = false) => {
    if (!order || FINAL_STATES.includes(order.status)) return;
    if (activeRequest.current) return;

    if (
      order.status === "confirmation_pending" &&
      !order.provider_order_id
    ) {
      return;
    }

    activeRequest.current = true;

    if (!quiet) {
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

      if (result.status) {
        setOrders(previous =>
          previous.map(item =>
            String(item.id) === String(order.id)
              ? {
                  ...item,
                  status: result.status,
                  ...(result.otp_expires_at
                    ? { otp_expires_at: result.otp_expires_at }
                    : {}),
                  ...(result.expires_at
                    ? { expires_at: result.expires_at }
                    : {}),
                  ...(result.phone_number
                    ? { phone_number: result.phone_number }
                    : {}),
                  ...(result.email_address
                    ? { email_address: result.email_address }
                    : {}),
                  ...(typeof result.can_cancel === "boolean"
                    ? { can_cancel: result.can_cancel }
                    : {})
                }
              : item
          )
        );
      }

      await loadMessages(order.id, true);
      await loadOrders();
    } catch (requestError) {
      if (!quiet) {
        setError(
          requestError.message ||
          "Could not check the provider inbox."
        );
      }
    } finally {
      activeRequest.current = false;
      if (!quiet) setChecking(false);
    }
  }, [loadMessages, loadOrders]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!active?.id) {
      setMessages([]);
      return undefined;
    }

    let mounted = true;

    loadMessages(active.id);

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
          if (mounted) loadMessages(active.id, true);
        }
      )
      .subscribe();

    const interval = window.setInterval(() => {
      if (mounted) refreshOrder(active, true);
    }, 12000);

    return () => {
      mounted = false;
      window.clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [active?.id, loadMessages, refreshOrder]);

  // Automatically expire eligible temporary OTP sessions.
  useEffect(() => {
    if (!active || rental || latestCode) return;
    if (FINAL_STATES.includes(active.status)) return;
    if (!expiry || new Date(expiry).getTime() > now) return;
    if (expiryStarted.current.has(String(active.id))) return;

    expiryStarted.current.add(String(active.id));
    setExpiryBusy(true);
    setError("");

    otpOrderAction("expire", {
      order_id: active.id
    })
      .then(async result => {
        setOrders(previous =>
          previous.map(item =>
            String(item.id) === String(active.id)
              ? {
                  ...item,
                  status: result.status || "expired",
                  can_cancel: false
                }
              : item
          )
        );

        setNotice(
          result.status === "received"
            ? "Your OTP arrived before expiry. No refund was made."
            : "OTP session expired. The chat has closed and the refund was processed."
        );

        if (result.status !== "received") {
          setChatClosed(true);
        }

        await loadOrders();
      })
      .catch(requestError => {
        setError(
          requestError.message ||
          "Expiry could not be confirmed. Use Cancel order to retry."
        );
        expiryStarted.current.delete(String(active.id));
      })
      .finally(() => setExpiryBusy(false));
  }, [active, expiry, latestCode, now, rental, loadOrders]);

  async function cancelOrder() {
    if (!active || !canCancel || cancelBusy) return;

    setCancelBusy(true);
    setError("");
    setNotice("");

    try {
      const result = await otpOrderAction("cancel", {
        order_id: active.id
      });

      if (result.status === "received") {
        setNotice(
          "An OTP arrived before cancellation. Your order remains active and no refund was made."
        );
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

        setNotice(
          result.refund?.refunded === false
            ? "Order cancelled. Please refresh your wallet balance."
            : "Order cancelled. Your wallet refund has been processed."
        );

        setChatClosed(true);
      } else {
        setNotice(result.message || "Cancellation status updated.");
      }

      await loadOrders();
    } catch (requestError) {
      setError(
        requestError.message ||
        "Cancellation was not confirmed. No refund was made."
      );
      await loadOrders();
    } finally {
      setCancelBusy(false);
    }
  }

  async function copyValue(value, label) {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(String(value));
      setNotice(`${label} copied.`);
      setError("");
    } catch {
      setError(`Could not copy ${label.toLowerCase()}.`);
    }
  }

  async function refreshAll() {
    setLoading(true);
    setError("");
    await loadOrders();

    if (active) {
      await refreshOrder(active);
    }
  }

  function openOrder(order) {
    setSelected(order.id);
    setChatClosed(false);
    setNotice("");
    setError("");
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
          <div className="mos-message mc-chat-alert" role="alert">
            {error}
          </div>
        )}

        {notice && (
          <div className="mos-message mc-chat-notice" role="status">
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
            <p>Your purchased numbers and email inboxes will appear here.</p>
            <Link className="mos-primary-btn" to="/services/sms-otp">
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
                  className={`mc-chat-order ${
                    active?.id === order.id ? "selected" : ""
                  }`}
                  onClick={() => openOrder(order)}
                >
                  <span className="mc-chat-avatar">✉</span>

                  <span className="mc-chat-order-info">
                    <b>{order.service_name || order.service_type}</b>
                    <small>
                      {order.phone_number ||
                        order.email_address ||
                        "Waiting for address"}
                    </small>
                    <small>{formatDate(order.created_at)}</small>
                  </span>

                  <span className={`mc-chat-order-status ${order.status}`}>
                    {order.status}
                  </span>
                </button>
              ))}
            </aside>

            {!active && (
              <section className="mc-chat-closed">
                <div className="mc-chat-empty-icon">✓</div>
                <h2>Chat closed</h2>
                <p>
                  Your order remains in your order history. Select an order
                  to view its details.
                </p>
              </section>
            )}

            {active && (
              <section className="mc-chat-window">
                <header className="mc-chat-header">
                  <div className="mc-chat-header-main">
                    <span className="mc-chat-header-icon">M</span>
                    <div>
                      <small>PRIVATE MOSCAT LIVE CHAT</small>
                      <h2>{active.service_name || "Verification order"}</h2>
                      <p>
                        {active.status === "received"
                          ? "Verification message received"
                          : rental
                            ? "Rental inbox"
                            : "Waiting for verification message"}
                      </p>
                    </div>
                  </div>

                  <span className="mc-chat-live">
                    <i />
                    {active.status}
                  </span>
                </header>

                <div className="mc-chat-address">
                  <div>
                    <small>
                      {active.email_address ? "EMAIL ADDRESS" : "PHONE NUMBER"}
                    </small>
                    <strong>{address || "Waiting for provider address"}</strong>
                  </div>

                  {address && (
                    <button
                      type="button"
                      onClick={() =>
                        copyValue(
                          address,
                          active.email_address ? "Email address" : "Phone number"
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
                    <small>{rental ? "Rental expiry" : "Countdown"}</small>
                    <Countdown expiry={expiry} now={now} />
                  </div>
                </div>

                {active.status === "confirmation_pending" && (
                  <div className="mc-chat-welcome">
                    <b>Provider confirmation pending</b>
                    <p>
                      Please wait while the provider order is reconciled.
                      Do not purchase the same order again.
                    </p>
                  </div>
                )}

                <div className="mc-chat-code">
                  <div>
                    <small>VERIFICATION CODE</small>
                    <strong>{latestCode || "------"}</strong>
                  </div>

                  {latestCode && (
                    <button
                      type="button"
                      onClick={() => copyValue(latestCode, "Verification code")}
                    >
                      Copy code
                    </button>
                  )}
                </div>

                <div className="mc-chat-messages">
                  {!messages.length && (
                    <div className="mc-chat-welcome">
                      <span className="mc-chat-welcome-icon">✉</span>
                      <b>
                        {rental
                          ? "Your rental inbox is ready"
                          : "Your temporary chat is ready"}
                      </b>
                      <p>
                        {rental
                          ? "Incoming messages for this rented number will appear here."
                          : "Keep this chat open. Your incoming verification message will appear here automatically."}
                      </p>
                    </div>
                  )}

                  {messages.map(message => {
                    const messageCode = codeFrom(message.body);

                    return (
                      <article
                        key={message.id}
                        className={`mc-chat-bubble ${
                          message.sender === "user" ? "mine" : ""
                        }`}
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
                              copyValue(messageCode, "Verification code")
                            }
                          >
                            Copy code
                          </button>
                        )}

                        <time>{formatDate(message.created_at)}</time>
                      </article>
                    );
                  })}

                  {!latestCode &&
                    !FINAL_STATES.includes(active.status) && (
                      <TypingIndicator rental={rental} />
                    )}
                </div>

                <footer className="mc-chat-footer">
                  <button
                    type="button"
                    className="mos-secondary-btn"
                    disabled={checking || final || expiryBusy}
                    onClick={() => refreshOrder(active)}
                  >
                    {checking
                      ? "Checking..."
                      : rental
                        ? "Refresh rental messages"
                        : "↻ Check now"}
                  </button>

                  {!rental && (
                    <button
                      type="button"
                      className="mos-danger-btn"
                      disabled={!canCancel || cancelBusy || expiryBusy}
                      onClick={cancelOrder}
                    >
                      {cancelBusy
                        ? "Cancelling and refunding..."
                        : "Cancel and refund"}
                    </button>
                  )}

                  <small>
                    {expiryBusy
                      ? "Expiry refund is being processed..."
                      : lastUpdate
                        ? `Last checked ${lastUpdate.toLocaleTimeString()}`
                        : "Messages refresh automatically."}
                  </small>
                </footer>

                {rental && (
                  <p className="mc-chat-rental-note">
                    Rental purchases are final. Closing this chat does not
                    cancel the rental or refund the rental payment.
                  </p>
                )}

                {latestCode && (
                  <p className="mc-chat-received-note">
                    <b>OTP received.</b> The order is complete and cannot be
                    refunded.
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
