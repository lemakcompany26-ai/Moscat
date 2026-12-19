import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { otpOrderAction } from "../lib/otpOrders";
import InnerPage from "../components/InnerPage";

const money = (value) =>
  `₦${Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const date = (value) =>
  value ? new Date(value).toLocaleString("en-NG") : "—";

const FINAL_STATES = ["received", "cancelled", "expired", "failed"];

const isRental = (order) => order?.service_type === "number-rentals";

const sessionMinutes = (order) => {
  if (!order || isRental(order)) return null;

  const configured = Number(order.session_minutes);
  if (configured === 3 || configured === 10) return configured;

  if (order.server_key === "server_1") return 3;
  if (order.server_key === "server_2") return 10;

  return null;
};

function getExpiry(order) {
  if (!order) return null;
  if (isRental(order)) return order.expires_at || null;
  if (order.otp_expires_at) return order.otp_expires_at;
  if (order.session_expires_at) return order.session_expires_at;

  const minutes = sessionMinutes(order);

  if (minutes && order.created_at) {
    return new Date(
      new Date(order.created_at).getTime() + minutes * 60000
    ).toISOString();
  }

  return null;
}

function Countdown({ expiry, label = "Time remaining" }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!expiry) return <span>Provider timer pending</span>;

  const timestamp = new Date(expiry).getTime();

  if (!Number.isFinite(timestamp)) {
    return <span>Timer unavailable</span>;
  }

  const remaining = Math.max(
    0,
    Math.floor((timestamp - now) / 1000)
  );

  const minutes = String(Math.floor(remaining / 60)).padStart(2, "0");
  const seconds = String(remaining % 60).padStart(2, "0");

  return (
    <span className={remaining === 0 ? "mc-time-expired" : ""}>
      <strong>
        {minutes}:{seconds}
      </strong>
      <small>
        {remaining === 0 ? " Expired" : ` ${label}`}
      </small>
    </span>
  );
}

function codeFrom(body) {
  const match = String(body || "").match(/(?:^|\D)(\d{4,8})(?:\D|$)/);
  return match?.[1] || "";
}

export default function OtpOrders() {
  const location = useLocation();

  const [orders, setOrders] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selected, setSelected] = useState(
    location.state?.orderId || ""
  );

  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdate, setLastUpdate] = useState(null);

  const active = useMemo(
    () =>
      orders.find((order) => String(order.id) === String(selected)) ||
      orders[0] ||
      null,
    [orders, selected]
  );

  const canCancelActive = Boolean(
    active &&
      !isRental(active) &&
      ["waiting", "active", "pending"].includes(active.status) &&
      (active.provider_order_id || active.provider_request_id)
  );

  const incoming = useMemo(
    () => messages.filter((message) => message.sender !== "user"),
    [messages]
  );

  const latestCode = useMemo(
    () =>
      [...incoming]
        .reverse()
        .map((message) => codeFrom(message.body))
        .find(Boolean) || "",
    [incoming]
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
      rows.some((order) => String(order.id) === String(requested))
    ) {
      setSelected(requested);
    } else if (
      !rows.some((order) => String(order.id) === String(selected)) &&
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
      setError(
        queryError.message || "Could not load order messages."
      );
    }

    if (!quiet) setChecking(false);
  }, []);

  const refreshOrder = useCallback(
    async (order, quiet = false) => {
      if (!order || FINAL_STATES.includes(order.status)) return;

      if (
        order.status === "confirmation_pending" &&
        !order.provider_order_id
      ) {
        return;
      }

      if (!quiet) {
        setChecking(true);
        setError("");
      }

      try {
        const action = isRental(order)
          ? "rental_messages"
          : "check";

        const result = await otpOrderAction(action, {
          order_id: order.id,
        });

        if (result?.status) {
          setOrders((previous) =>
            previous.map((item) =>
              item.id === order.id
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
                      : {}),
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
              "Could not check provider messages."
          );
        }
      } finally {
        if (!quiet) setChecking(false);
      }
    },
    [loadMessages, loadOrders]
  );

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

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
          filter: `order_id=eq.${active.id}`,
        },
        () => {
          if (mounted) loadMessages(active.id, true);
        }
      )
      .subscribe();

    const interval = window.setInterval(() => {
      if (mounted) refreshOrder(active, true);
    }, 15000);

    return () => {
      mounted = false;
      window.clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [active?.id]);

  async function cancelOrder() {
    if (!canCancelActive || cancelBusy) return;

    setCancelBusy(true);
    setError("");

    try {
      const result = await otpOrderAction("cancel", {
        order_id: active.id,
      });

      if (result.status === "cancelled") {
        setOrders((previous) =>
          previous.map((item) =>
            item.id === active.id
              ? {
                  ...item,
                  status: "cancelled",
                  can_cancel: false,
                }
              : item
          )
        );

        setError(
          result.refund?.refunded === false
            ? "Order cancelled. Please refresh your wallet balance."
            : "Order cancelled successfully. Your wallet refund has been processed."
        );
      } else {
        setError(
          result.message || "Cancellation request processed."
        );
      }

      await loadOrders();
      await loadMessages(active.id, true);
    } catch (requestError) {
      setError(
        requestError.message ||
          "Cancellation was not confirmed. Your wallet has not been refunded."
      );

      await loadOrders();
    } finally {
      setCancelBusy(false);
    }
  }

  async function copyCode() {
    if (!latestCode) return;

    try {
      await navigator.clipboard.writeText(latestCode);
      setError("Verification code copied.");
    } catch {
      setError("Could not copy code. Please copy it manually.");
    }
  }

  async function refreshAll() {
    setLoading(true);
    setError("");
    await loadOrders();
  }

  const expiry = getExpiry(active);
  const rental = isRental(active);
  const minutes = sessionMinutes(active);

  return (
    <InnerPage
      title="OTP Chat"
      desc="Your orders, rented numbers and incoming verification messages."
    >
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
        <div className="mos-message" role="status">
          {error}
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
            Your purchased numbers and email inboxes will appear here.
          </p>

          <Link className="mos-primary-btn" to="/services/sms-otp">
            Get an SMS number
          </Link>
        </div>
      )}

      {!!orders.length && (
        <div className="mc-chat-layout">
          <aside className="mc-chat-list">
            <h3>Your orders</h3>

            {orders.map((order) => (
              <button
                type="button"
                key={order.id}
                className={`mc-chat-order ${
                  active?.id === order.id ? "selected" : ""
                }`}
                onClick={() => setSelected(order.id)}
              >
                <span className="mc-chat-avatar">✉</span>

                <span className="mc-chat-order-info">
                  <b>{order.service_name || order.service_type}</b>
                  <small>
                    {order.phone_number ||
                      order.email_address ||
                      "Waiting for address"}
                  </small>
                  <small>{date(order.created_at)}</small>
                </span>

                <span className="mc-chat-order-status">
                  {order.status}
                </span>
              </button>
            ))}
          </aside>

          {active && (
            <section className="mc-chat-window">
              <header className="mc-chat-header">
                <div>
                  <small>PRIVATE MOSCAT OTP CHAT</small>
                  <h2>
                    {active.service_name || "Verification order"}
                  </h2>
                  <p>
                    {active.phone_number ||
                      active.email_address ||
                      "Waiting for provider address"}
                  </p>
                </div>

                <span className="mc-chat-live">
                  <i />
                  {active.status}
                </span>
              </header>

              <div className="mc-chat-details">
                <div>
                  <small>Wallet debit</small>
                  <b>{money(active.amount)}</b>
                </div>

                <div>
                  <small>
                    {rental ? "Rental time" : "OTP session"}
                  </small>
                  <b>
                    {rental
                      ? "Number rental"
                      : minutes
                        ? `${minutes} minutes`
                        : "Provider session"}
                  </b>
                </div>

                <div>
                  <small>
                    {rental ? "Rental expiry" : "Session countdown"}
                  </small>
                  <Countdown expiry={expiry} label="remaining" />
                </div>
              </div>

              {active.server_key && (
                <div className="mc-chat-welcome">
                  <b>
                    {active.server_key === "server_1"
                      ? "United States server"
                      : active.server_key === "server_2"
                        ? "International server"
                        : "OTP service"}
                  </b>

                  <p>
                    {rental
                      ? "Your rented number remains available according to its rental expiry."
                      : minutes === 3
                        ? "Your 3-minute SMS session."
                        : minutes === 10
                          ? "Your 10-minute SMS session."
                          : "Session expiry is supplied by the provider."}
                  </p>
                </div>
              )}

              {active.status === "confirmation_pending" && (
                <div className="mc-chat-welcome">
                  Provider confirmation is pending. Do not submit another
                  purchase.
                </div>
              )}

              <div className="mc-chat-code">
                <small>VERIFICATION CODE</small>
                <strong>{latestCode || "------"}</strong>

                {latestCode && (
                  <button type="button" onClick={copyCode}>
                    Copy code
                  </button>
                )}
              </div>

              <div className="mc-chat-messages">
                {!messages.length && (
                  <div className="mc-chat-welcome">
                    <span>✉</span>
                    <b>Waiting for your verification message</b>
                    <p>
                      New SMS or email messages will appear in this chat
                      automatically.
                    </p>
                  </div>
                )}

                {messages.map((message) => (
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
                    <time>{date(message.created_at)}</time>
                  </article>
                ))}

                {checking && (
                  <div className="mc-chat-typing">
                    <span>Checking provider inbox</span>
                    <i />
                    <i />
                    <i />
                  </div>
                )}
              </div>

              <footer className="mc-chat-footer">
                <button
                  type="button"
                  className="mos-secondary-btn"
                  disabled={checking || FINAL_STATES.includes(active.status)}
                  onClick={() => refreshOrder(active)}
                >
                  {checking
                    ? "Checking..."
                    : rental
                      ? "Refresh rental messages"
                      : "↻ Check now"}
                </button>

                <button
                  type="button"
                  className="mos-danger-btn"
                  disabled={
                    !canCancelActive ||
                    cancelBusy ||
                    FINAL_STATES.includes(active.status)
                  }
                  onClick={cancelOrder}
                >
                  {cancelBusy ? "Cancelling..." : "Cancel order"}
                </button>

                <small>
                  {lastUpdate
                    ? `Last checked ${lastUpdate.toLocaleTimeString()}`
                    : "Messages refresh automatically."}
                </small>
              </footer>
            </section>
          )}
        </div>
      )}
    </InnerPage>
  );
}
