
import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { otpOrderAction } from "../lib/otpOrders";
import InnerPage from "../components/InnerPage";

const money = n => "₦" + Number(n || 0).toLocaleString("en-NG");
const date = d => d ? new Date(d).toLocaleString("en-NG") : "—";
const finalStates = ["received", "cancelled", "expired", "failed"];

function Countdown({ expiry }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (!expiry) return <span>Provider timer pending</span>;
  const left = Math.max(0, Math.floor((new Date(expiry).getTime() - now) / 1000));
  return (
    <strong className={left === 0 ? "mc-time-expired" : ""}>
      {String(Math.floor(left / 60)).padStart(2, "0")}:
      {String(left % 60).padStart(2, "0")}
    </strong>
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
  const [selected, setSelected] = useState(location.state?.orderId || "");
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdate, setLastUpdate] = useState(null);

  const active = useMemo(
    () => orders.find(o => o.id === selected) || orders[0] || null,
    [orders, selected]
  );

  const incoming = messages.filter(m => m.sender !== "user");
  const latestCode = [...incoming].reverse().map(m => codeFrom(m.body)).find(Boolean);

  async function loadOrders() {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth?.user) {
      setError("Sign in to view your OTP orders.");
      setLoading(false);
      return;
    }
    const { data, error: e } = await supabase.from("otp_orders")
      .select("*")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false });

    if (e) {
      setError(e.message || "Could not load OTP orders.");
    } else {
      setOrders(data || []);
      if (location.state?.orderId) setSelected(location.state.orderId);
      else if (!selected && data?.length) setSelected(data[0].id);
    }
    setLoading(false);
  }

  async function loadMessages(orderId, quiet = false) {
    if (!orderId) return;
    if (!quiet) setChecking(true);
    const { data, error: e } = await supabase.from("otp_order_messages")
      .select("*")
      .eq("order_id", orderId)
      .order("created_at", { ascending: true });
    if (!e) {
      setMessages(data || []);
      setLastUpdate(new Date());
    } else if (!quiet) {
      setError(e.message || "Could not load order messages.");
    }
    if (!quiet) setChecking(false);
  }

  async function refreshOrder(order, quiet = false) {
    if (!order || finalStates.includes(order.status)) return;
    if (order.status === "confirmation_pending" && !order.provider_order_id) return;

    if (!quiet) setChecking(true);
    try {
      const action = order.service_type === "number-rentals"
        ? "rental_messages" : "check";
      const result = await otpOrderAction(action, { order_id: order.id });
      if (result.status && result.status !== order.status) {
        setOrders(old => old.map(x =>
          x.id === order.id ? { ...x, status: result.status } : x
        ));
      }
      await loadMessages(order.id, true);
      await loadOrders();
    } catch (e) {
      if (!quiet) setError(e.message || "Could not check provider messages.");
    } finally {
      if (!quiet) setChecking(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  useEffect(() => {
    if (!active) return;
    loadMessages(active.id);
    const channel = supabase.channel("moscat-otp-chat-" + active.id)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "otp_order_messages",
        filter: "order_id=eq." + active.id
      }, () => loadMessages(active.id, true))
      .subscribe();

    const interval = setInterval(() => refreshOrder(active, true), 20000);
    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [active?.id]);

  async function cancelOrder() {
    if (!active?.can_cancel || cancelBusy) return;
    setCancelBusy(true);
    setError("");
    try {
      const result = await otpOrderAction("cancel", { order_id: active.id });
      setOrders(old => old.map(x =>
        x.id === active.id ? { ...x, status: result.status, can_cancel: false } : x
      ));
      await loadOrders();
      await loadMessages(active.id, true);
      setError(result.message || "Order cancelled and refund processed.");
    } catch (e) {
      setError(e.message || "Cancellation was not confirmed.");
    } finally {
      setCancelBusy(false);
    }
  }

  async function copyCode() {
    if (latestCode) await navigator.clipboard?.writeText(latestCode);
  }

  const expiry = active?.otp_expires_at || active?.expires_at ||
    (active?.server_key === "server_1" && active?.service_type === "sms-otp"
      ? new Date(new Date(active.created_at).getTime() + 180000).toISOString()
      : null);

  return (
    <InnerPage title="OTP Chat" desc="Your orders, rented numbers and incoming verification messages.">
      <div className="mc-chat-toolbar">
        <span>{orders.length} orders</span>
        <button className="mos-secondary-btn" onClick={() => { setLoading(true); loadOrders(); }}>
          ↻ Refresh orders
        </button>
      </div>

      {error && <div className="mos-message" role="status">{error}</div>}
      {loading && <div className="mos-content-card">Loading your OTP orders...</div>}

      {!loading && !orders.length && (
        <div className="mos-content-card mc-chat-empty">
          <div className="mc-chat-empty-icon">✉</div>
          <h2>No OTP orders yet</h2>
          <p>Your purchased numbers and email inboxes will appear here.</p>
          <Link className="mos-primary-btn" to="/services/sms-otp">Get an SMS number</Link>
        </div>
      )}

      {!!orders.length && (
        <div className="mc-chat-layout">
          <aside className="mc-chat-list">
            <h3>Your orders</h3>
            {orders.map(o => (
              <button
                type="button"
                key={o.id}
                className={`mc-chat-order ${active?.id === o.id ? "selected" : ""}`}
                onClick={() => setSelected(o.id)}
              >
                <span className="mc-chat-avatar">✉</span>
                <span className="mc-chat-order-info">
                  <b>{o.service_name || o.service_type}</b>
                  <small>{o.phone_number || o.email_address || "Waiting for address"}</small>
                  <small>{date(o.created_at)}</small>
                </span>
                <span className="mc-chat-order-status">{o.status}</span>
              </button>
            ))}
          </aside>

          {active && (
            <section className="mc-chat-window">
              <header className="mc-chat-header">
                <div>
                  <small>PRIVATE MOSCAT OTP CHAT</small>
                  <h2>{active.service_name || "Verification order"}</h2>
                  <p>{active.phone_number || active.email_address || "Waiting for provider address"}</p>
                </div>
                <span className="mc-chat-live"><i />{active.status}</span>
              </header>

              <div className="mc-chat-details">
                <div><small>Wallet debit</small><b>{money(active.amount)}</b></div>
                <div><small>OTP timer</small><Countdown expiry={expiry} /></div>
                <div><small>Rental expiry</small><b>{date(active.expires_at)}</b></div>
              </div>

              {active.status === "confirmation_pending" && (
                <div className="mc-chat-welcome">
                  Provider confirmation is pending. Do not submit another purchase.
                </div>
              )}

              <div className="mc-chat-code">
                <small>VERIFICATION CODE</small>
                <strong>{latestCode || "------"}</strong>
                {latestCode && <button type="button" onClick={copyCode}>Copy code</button>}
              </div>

              <div className="mc-chat-messages">
                {!messages.length && (
                  <div className="mc-chat-welcome">
                    <span>✉</span>
                    <b>Waiting for your verification message</b>
                    <p>New SMS or email messages will appear in this chat automatically.</p>
                  </div>
                )}
                {messages.map(m => (
                  <article
                    key={m.id}
                    className={`mc-chat-bubble ${m.sender === "user" ? "mine" : ""}`}
                  >
                    <small>{m.sender === "user" ? "You" : "Incoming message"}</small>
                    <p>{m.body}</p>
                    <time>{date(m.created_at)}</time>
                  </article>
                ))}
                {checking && (
                  <div className="mc-chat-typing">
                    <span>Checking provider inbox</span><i /><i /><i />
                  </div>
                )}
              </div>

              <footer className="mc-chat-footer">
                <button
                  type="button"
                  className="mos-secondary-btn"
                  disabled={checking}
                  onClick={() => refreshOrder(active)}
                >
                  {checking ? "Checking..." : "↻ Check now"}
                </button>
                <button
                  type="button"
                  className="mos-danger-btn"
                  disabled={!active.can_cancel || cancelBusy}
                  onClick={cancelOrder}
                >
                  {cancelBusy ? "Cancelling..." : "Cancel order"}
                </button>
                <small>
                  {lastUpdate ? `Last checked ${lastUpdate.toLocaleTimeString()}` : "Messages refresh automatically."}
                </small>
              </footer>
            </section>
          )}
        </div>
      )}
    </InnerPage>
  );
}
