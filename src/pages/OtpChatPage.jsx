import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Copy,
  Inbox,
  LoaderCircle,
  Mail,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  X
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { otpOrderAction } from "../lib/otpOrders";
import "./OtpChatPage.css";

const money = value =>
  "₦" + Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const formatTime = milliseconds => {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
};

const isFinished = status =>
  ["received", "cancelled", "expired", "failed"].includes(
    String(status || "").toLowerCase()
  );

export default function OtpChatPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [now, setNow] = useState(Date.now());

  const pollingRef = useRef(false);
  const expiryRef = useRef(false);
  const redirectRef = useRef(null);

  const expiryValue =
    order?.session_expires_at ||
    order?.otp_expires_at ||
    order?.expires_at ||
    null;

  const expiryMs = expiryValue ? new Date(expiryValue).getTime() : NaN;
  const remaining = Number.isFinite(expiryMs)
    ? Math.max(0, expiryMs - now)
    : null;

  const received = order?.status === "received" || Boolean(order?.otp_code);
  const finished = isFinished(order?.status);

  const address =
    order?.email_address ||
    order?.phone_number ||
    order?.service_name ||
    "Your verification inbox";

  const loadOrder = useCallback(async () => {
    const { data, error: queryError } = await supabase
      .from("otp_orders")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();

    if (queryError) throw queryError;
    if (!data) throw new Error("This order could not be found.");

    setOrder(data);

    const { data: rows, error: messageError } = await supabase
      .from("otp_order_messages")
      .select("*")
      .eq("order_id", orderId)
      .order("created_at", { ascending: true });

    if (messageError) throw messageError;
    setMessages(rows || []);

    return data;
  }, [orderId]);

  const goToOrders = useCallback(() => {
    navigate("/dashboard/otp-orders", { replace: true });
  }, [navigate]);

  const pollOrder = useCallback(async () => {
    if (pollingRef.current || !orderId) return;

    pollingRef.current = true;
    setChecking(true);

    try {
      await otpOrderAction("check", { order_id: orderId });
      const latest = await loadOrder();

      if (latest.status === "received" || latest.otp_code) {
        setNotice("Your verification code has arrived. It is saved in My Orders.");
        if (!redirectRef.current) {
          redirectRef.current = setTimeout(goToOrders, 1400);
        }
      } else if (["expired", "cancelled", "failed"].includes(latest.status)) {
        setNotice(
          latest.status === "expired"
            ? "This session expired. Your refund has been processed."
            : "This order is no longer active."
        );
        if (!redirectRef.current) {
          redirectRef.current = setTimeout(goToOrders, 1400);
        }
      } else {
        setError("");
      }
    } catch (e) {
      setError(e?.message || "Could not refresh this inbox. Please try again.");
    } finally {
      pollingRef.current = false;
      setChecking(false);
      setLoading(false);
    }
  }, [goToOrders, loadOrder, orderId]);

  useEffect(() => {
    let mounted = true;

    async function initialise() {
      try {
        const latest = await loadOrder();
        if (!mounted) return;

        setLoading(false);

        if (latest.status === "received" || latest.otp_code) {
          setNotice("This order is successful. Your code is saved in My Orders.");
          redirectRef.current = setTimeout(goToOrders, 1200);
        } else if (["expired", "cancelled", "failed"].includes(latest.status)) {
          setNotice("This order has already ended.");
          redirectRef.current = setTimeout(goToOrders, 1200);
        }
      } catch (e) {
        if (mounted) {
          setError(e?.message || "Could not open this OTP order.");
          setLoading(false);
        }
      }
    }

    initialise();

    return () => {
      mounted = false;
      if (redirectRef.current) clearTimeout(redirectRef.current);
    };
  }, [goToOrders, loadOrder]);

  useEffect(() => {
    if (!order || finished || received) return undefined;

    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [finished, order, received]);

  useEffect(() => {
    if (!order || finished || received) return undefined;

    const timer = setInterval(() => {
      pollOrder();
    }, 3500);

    return () => clearInterval(timer);
  }, [finished, order, pollOrder, received]);

  const expireOrder = useCallback(async () => {
    if (expiryRef.current || !orderId) return;

    expiryRef.current = true;
    setNotice("Checking for a final incoming code before closing this session…");

    try {
      const result = await otpOrderAction("expire", { order_id: orderId });

      if (result.status === "received") {
        setNotice("A code arrived just before expiry. Your order is successful.");
      } else {
        setNotice("The 10-minute session has expired. Refund processing completed.");
      }

      await loadOrder();

      if (!redirectRef.current) {
        redirectRef.current = setTimeout(goToOrders, 1500);
      }
    } catch (e) {
      expiryRef.current = false;
      setError(e?.message || "Could not complete the expiry check. Please refresh.");
    }
  }, [goToOrders, loadOrder, orderId]);

  useEffect(() => {
    if (
      !order ||
      finished ||
      received ||
      remaining === null ||
      remaining > 0
    ) return;

    expireOrder();
  }, [expireOrder, finished, order, received, remaining]);

  async function cancelOrder() {
    if (cancelling || finished) return;

    if (received) {
      setNotice("Your code has arrived. This order is successful and cannot be refunded.");
      goToOrders();
      return;
    }

    const confirmed = window.confirm(
      "Cancel this OTP order? If no code has arrived, the order will be cancelled and the wallet refund will be processed."
    );

    if (!confirmed) return;

    setCancelling(true);
    setError("");

    try {
      const result = await otpOrderAction("cancel", { order_id: orderId });

      if (result.status === "received") {
        setNotice("A code arrived before cancellation. Your order is successful. No refund was made.");
      } else {
        setNotice("Order cancelled. Your wallet refund has been processed.");
      }

      await loadOrder();
      setTimeout(goToOrders, 1300);
    } catch (e) {
      setError(e?.message || "Cancellation could not be confirmed. Your order remains available.");
    } finally {
      setCancelling(false);
    }
  }

  async function copyText(value, label) {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(String(value));
      setNotice(`${label} copied.`);
    } catch {
      setError("Copy was blocked by your browser. Please select and copy the text.");
    }
  }

  const sortedMessages = useMemo(
    () => [...messages].sort(
      (a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0)
    ),
    [messages]
  );

  if (loading) {
    return (
      <main className="mos-otp-chat-screen">
        <div className="mos-otp-chat-loading">
          <LoaderCircle size={34} className="mos-otp-spin" />
          <b>Opening your secure inbox…</b>
          <span>Checking your order and remaining session time.</span>
        </div>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="mos-otp-chat-screen">
        <div className="mos-otp-chat-loading">
          <Inbox size={34} />
          <b>Order unavailable</b>
          <span>{error || "This order could not be opened."}</span>
          <button type="button" onClick={goToOrders}>Return to My Orders</button>
        </div>
      </main>
    );
  }

  return (
    <main className="mos-otp-chat-screen">
      <header className="mos-otp-chat-header">
        <button
          type="button"
          className="mos-otp-icon-button"
          onClick={goToOrders}
          aria-label="Close chat and return to orders"
          title="Close chat"
        >
          <X size={21} />
        </button>

        <div className="mos-otp-chat-header-title">
          <span className="mos-otp-live-dot" />
          <div>
            <b>Live OTP Inbox</b>
            <small>{order.service_name || "Email verification"}</small>
          </div>
        </div>

        <button
          type="button"
          className="mos-otp-icon-button"
          onClick={pollOrder}
          disabled={checking}
          aria-label="Refresh inbox"
          title="Refresh inbox"
        >
          <RefreshCw size={18} className={checking ? "mos-otp-spin" : ""} />
        </button>
      </header>

      <section className="mos-otp-chat-body">
        <div className="mos-otp-chat-intro">
          <div className="mos-otp-chat-shield">
            <ShieldCheck size={25} />
          </div>
          <h1>Your temporary inbox</h1>
          <p>
            Keep this session open or close it and reopen it from Ongoing Orders.
            Closing the screen does not cancel your order.
          </p>
        </div>

        <section className="mos-otp-address-card">
          <div className="mos-otp-address-icon">
            {order.email_address ? <Mail size={21} /> : <MessageCircle size={21} />}
          </div>
          <div className="mos-otp-address-content">
            <small>{order.email_address ? "PURCHASED EMAIL ADDRESS" : "PURCHASED NUMBER"}</small>
            <strong>{address}</strong>
          </div>
          <button
            type="button"
            onClick={() => copyText(address, "Inbox address")}
            aria-label="Copy inbox address"
          >
            <Copy size={17} />
          </button>
        </section>

        <section className="mos-otp-countdown-card">
          <div>
            <span className="mos-otp-countdown-label">
              <Clock3 size={15} /> SESSION TIME REMAINING
            </span>
            <strong className={remaining !== null && remaining < 60000 ? "urgent" : ""}>
              {remaining === null ? "--:--" : formatTime(remaining)}
            </strong>
            <small>The original countdown continues when you close this screen.</small>
          </div>
          <div className="mos-otp-countdown-ring">
            <Clock3 size={25} />
          </div>
        </section>

        {notice && <div className="mos-otp-chat-notice">{notice}</div>}
        {error && <div className="mos-otp-chat-error">{error}</div>}

        {received && (
          <section className="mos-otp-success-card">
            <CheckCircle2 size={25} />
            <div>
              <b>Verification code received</b>
              <p>Your order is successful. No refund is due.</p>
              {order.otp_code && (
                <strong className="mos-otp-received-code">{order.otp_code}</strong>
              )}
              {order.otp_code && (
                <button
                  type="button"
                  onClick={() => copyText(order.otp_code, "Verification code")}
                >
                  <Copy size={15} /> Copy code
                </button>
              )}
            </div>
          </section>
        )}

        <section className="mos-otp-messages-panel">
          <div className="mos-otp-messages-heading">
            <div>
              <b>Incoming messages</b>
              <small>Messages received for this order</small>
            </div>
            <span className={checking ? "checking" : ""}>
              <span className="mos-otp-live-dot" />
              {checking ? "Checking" : "Live"}
            </span>
          </div>

          {sortedMessages.length ? (
            <div className="mos-otp-message-list">
              {sortedMessages.map(message => (
                <article className="mos-otp-message" key={message.id}>
                  <span className="mos-otp-message-avatar">
                    <Mail size={15} />
                  </span>
                  <div>
                    <div className="mos-otp-message-top">
                      <b>Incoming message</b>
                      <small>
                        {message.created_at
                          ? new Date(message.created_at).toLocaleTimeString("en-NG")
                          : "Just received"}
                      </small>
                    </div>
                    <p>{message.body || message.message || "New message received."}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mos-otp-waiting">
              <div className="mos-otp-waiting-icon">
                <Mail size={25} />
              </div>
              <b>Waiting for your code</b>
              <p>Your inbox is active. New messages will appear here automatically.</p>
              <div className="mos-otp-typing">
                <i />
                <i />
                <i />
                <span>Checking for incoming messages</span>
              </div>
            </div>
          )}
        </section>

        <div className="mos-otp-chat-help">
          <ShieldCheck size={17} />
          <span>
            Your order is charged once. Closing this screen does not create another purchase.
          </span>
        </div>
      </section>

      <footer className="mos-otp-chat-footer">
        <button
          type="button"
          className="mos-otp-close-button"
          onClick={goToOrders}
        >
          <X size={17} />
          Close chat
        </button>

        <button
          type="button"
          className="mos-otp-cancel-button"
          onClick={cancelOrder}
          disabled={cancelling || finished || received}
        >
          {cancelling ? (
            <><LoaderCircle size={17} className="mos-otp-spin" /> Cancelling…</>
          ) : received ? (
            <><CheckCircle2 size={17} /> Successful</>
          ) : (
            "Cancel order"
          )}
        </button>
      </footer>
    </main>
  );
}
