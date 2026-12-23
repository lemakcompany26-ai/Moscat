
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  RefreshCw, Mail, MessageSquare, Phone, Clock, CheckCircle2,
  Copy, ChevronRight, ShieldCheck, XCircle, Inbox, Send,
  Megaphone, Plane, Receipt, ExternalLink
} from "lucide-react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import "./OrdersPage.css";

const SECTIONS = [
  { id: "email", label: "Email OTP", icon: Mail },
  { id: "sms1", label: "SMS OTP · Server 1", icon: MessageSquare },
  { id: "sms2", label: "SMS OTP · Server 2", icon: MessageSquare },
  { id: "rent1", label: "Rentals · Server 1", icon: Phone },
  { id: "rent2", label: "Rentals · Server 2", icon: Phone },
  { id: "bulk", label: "Bulk SMS", icon: Send },
  { id: "smm", label: "SMM Panel", icon: Megaphone },
  { id: "travel", label: "Travel & Tickets", icon: Plane }
];

const OTP_GROUPS = ["email", "sms1", "sms2", "rent1", "rent2"];

const money = value =>
  "₦" + Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const norm = value =>
  String(value || "").toLowerCase().replace(/_/g, "-").trim();

const serverNumber = value => {
  const key = norm(value).replace(/-/g, "");
  if (key === "server1" || key === "1") return "1";
  if (key === "server2" || key === "2") return "2";
  return "";
};

function groupOTP(order) {
  const service = norm(order.service_type);
  const server = serverNumber(order.server_key);

  if (service === "email" || service === "email-otp") return "email";

  if (service === "sms" || service === "sms-otp") {
    if (server === "1") return "sms1";
    if (server === "2") return "sms2";
  }

  if (
    service === "number-rentals" ||
    service === "number-rental" ||
    service === "rentals"
  ) {
    if (server === "1") return "rent1";
    if (server === "2") return "rent2";
  }

  return null;
}

const successful = order =>
  ["received", "successful", "success", "completed"].includes(norm(order.status)) ||
  Boolean(order.otp_code);

const ongoing = order =>
  ["waiting", "active", "pending", "processing", "confirmation-pending"]
    .includes(norm(order.status)) && !successful(order);

function statusText(order) {
  if (successful(order)) return "Successful";

  const status = norm(order.status);
  return ({
    waiting: "Ongoing",
    active: "Ongoing",
    pending: "Pending",
    processing: "Processing",
    "confirmation-pending": "Confirming",
    cancelled: "Cancelled",
    canceled: "Cancelled",
    expired: "Expired",
    failed: "Failed",
    completed: "Completed",
    partial: "Partially completed",
    refunded: "Refunded",
    queued: "Queued",
    "in-progress": "In progress"
  })[status] || order.status || "Unknown";
}

function dateText(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-NG");
}

async function invokeHistory(functionName, body) {
  const { data, error } = await supabase.functions.invoke(functionName, {
    body
  });

  if (error) {
    let message = error.message || "History request failed.";
    try {
      const response = error.context;
      if (response && typeof response.json === "function") {
        const details = await response.json();
        message = details.error || details.message || message;
      }
    } catch {}
    throw new Error(message);
  }

  if (data?.ok === false || data?.success === false || data?.error) {
    throw new Error(data.error || data.message || "History request failed.");
  }

  return Array.isArray(data?.orders) ? data.orders : [];
}

function OTPCard({ order, onOpen }) {
  const code = order.otp_code || "";
  const address =
    order.phone_number || order.email_address || "Address pending";
  const done = successful(order);
  const active = ongoing(order);
  const expiry =
    order.session_expires_at ||
    order.otp_expires_at ||
    order.expires_at;

  async function copyCode() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(String(code));
      }
    } catch {
      // Clipboard access may be blocked by the device.
    }
  }

  return (
    <article className="mos-order-card">
      <div className="mos-order-card-top">
        <div className="mos-order-card-icon">
          {order.email_address ? <Mail size={19} /> : <Phone size={19} />}
        </div>

        <div className="mos-order-card-title">
          <b>{order.service_name || order.service_type || "MOSCAT order"}</b>
          <small>{address}</small>
        </div>

        <span className={`mos-order-status ${active ? "live" : "final"}`}>
          {statusText(order)}
        </span>
      </div>

      <div className="mos-order-meta">
        <span>Amount paid</span>
        <b>{money(order.amount)}</b>
      </div>

      <div className="mos-order-meta">
        <span>Reference</span>
        <b>{order.id}</b>
      </div>

      <div className="mos-order-meta">
        <span>Created</span>
        <b>{dateText(order.created_at)}</b>
      </div>

      {active && expiry && (
        <div className="mos-order-meta">
          <span>Session expiry</span>
          <b>{dateText(expiry)}</b>
        </div>
      )}

      {done && code && (
        <div className="mos-order-code">
          <div>
            <small>RECEIVED CODE</small>
            <strong>{code}</strong>
          </div>
          <button type="button" onClick={copyCode}>
            <Copy size={15} /> Copy
          </button>
        </div>
      )}

      {done && !code && (
        <div className="mos-order-success-note">
          <CheckCircle2 size={17} />
          Verification received.
        </div>
      )}

      {active && (
        <button
          type="button"
          className="mos-order-open"
          onClick={() => onOpen(order)}
        >
          <span><MessageSquare size={15} /> Resume live chat</span>
          <ChevronRight size={17} />
        </button>
      )}

      {!active && !done && (
        <div className="mos-order-ended-note">
          <XCircle size={15} /> {statusText(order)}
        </div>
      )}
    </article>
  );
}

function ServiceCard({ order, kind, onCheckStatus, checking }) {
  const isSmm = kind === "smm";
  const isBulk = kind === "bulk";
  const isTravel = kind === "travel";
  const status = norm(order.status);

  const ok = ["successful", "success", "completed"].includes(status);
  const failed = [
    "failed", "cancelled", "canceled", "refunded"
  ].includes(status);

  const reference =
    order.reference || order.id || "Order reference";

  const amount =
    order.amount_ngn ??
    order.total_ngn ??
    order.selling_price_ngn ??
    order.amount ??
    0;

  const title = isSmm
    ? order.service_name || "Social service"
    : isBulk
      ? order.sender_name || "Bulk SMS campaign"
      : order.service_name || order.category || "Travel & Tickets";

  const detail = isSmm
    ? `${Number(order.quantity || 0).toLocaleString()} units · ${order.target_link || "Target link"}`
    : isBulk
      ? `${order.recipient_count ?? order.total_recipients ?? "—"} recipients`
      : order.recipient || order.description || "Travel booking";

  return (
    <article className="mos-order-card">
      <div className="mos-order-card-top">
        <div className="mos-order-card-icon">
          {isSmm
            ? <Megaphone size={19} />
            : isBulk
              ? <Send size={19} />
              : <Plane size={19} />}
        </div>

        <div className="mos-order-card-title">
          <b>{title}</b>
          <small>{detail}</small>
        </div>

        <span className={`mos-order-status ${ok || failed ? "final" : "live"}`}>
          {statusText(order)}
        </span>
      </div>

      <div className="mos-order-meta">
        <span>Amount paid</span>
        <b>{money(amount)}</b>
      </div>

      <div className="mos-order-meta">
        <span>Reference</span>
        <b>{reference}</b>
      </div>

      <div className="mos-order-meta">
        <span>Created</span>
        <b>{dateText(order.created_at)}</b>
      </div>

      {isSmm && order.remains != null && (
        <div className="mos-order-meta">
          <span>Remaining</span>
          <b>{Number(order.remains).toLocaleString()}</b>
        </div>
      )}

      {order.failure_reason && (
        <div className="mos-order-ended-note">
          <XCircle size={15} />
          {order.failure_reason}
        </div>
      )}

      {isSmm && (
        <button
          type="button"
          className="mos-order-open"
          disabled={checking === order.id}
          onClick={() => onCheckStatus(order)}
        >
          <span>
            <RefreshCw size={15} />
            {checking === order.id ? "Checking…" : "Check order status"}
          </span>
          <ChevronRight size={17} />
        </button>
      )}

      {isTravel && (
        <small style={{ color: "#a99abb", display: "block", marginTop: 10 }}>
          Booking details are shown from your order record.
        </small>
      )}

      {isBulk && order.receipt && (
        <a
          href={order.receipt}
          target="_blank"
          rel="noreferrer"
          className="mos-order-open"
        >
          <span><Receipt size={15} /> View receipt</span>
          <ExternalLink size={15} />
        </a>
      )}
    </article>
  );
}

export default function OrdersPage() {
  const navigate = useNavigate();

  const [groups, setGroups] = useState(() =>
    Object.fromEntries(SECTIONS.map(item => [item.id, []]))
  );

  const [section, setSection] = useState("email");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [checkingId, setCheckingId] = useState("");

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const { data: auth, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const user = auth?.user;
      if (!user) {
        throw new Error("Please sign in to view your orders.");
      }

      const results = await Promise.allSettled([
        supabase.from("otp_orders")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(150),

        invokeHistory("moscat-smm-africa", {
          action: "history",
          limit: 100
        }),

        invokeHistory("moscat-bulk-sms", {
          action: "history"
        }),

        invokeHistory("moscat-travel-tickets", {
          action: "history"
        })
      ]);

      const next = Object.fromEntries(
        SECTIONS.map(item => [item.id, []])
      );

      const errors = [];

      // OTP and number rental history
      const otpResult = results[0];

      if (otpResult.status === "fulfilled" && !otpResult.value.error) {
        (otpResult.value.data || []).forEach(order => {
          const group = groupOTP(order);
          if (group) next[group].push(order);
        });
      } else {
        const reason = otpResult.status === "rejected"
          ? otpResult.reason?.message
          : otpResult.value?.error?.message;

        throw new Error(reason || "Could not load OTP order history.");
      }

      // SMM history now comes from the authenticated Edge Function.
      const smmResult = results[1];

      if (smmResult.status === "fulfilled") {
        next.smm = smmResult.value;
      } else {
        errors.push("SMM history unavailable");
      }

      // Bulk SMS history
      const bulkResult = results[2];

      if (bulkResult.status === "fulfilled") {
        next.bulk = bulkResult.value;
      } else {
        errors.push("Bulk SMS history unavailable");
      }

      // Travel and tickets history
      const travelResult = results[3];

      if (travelResult.status === "fulfilled") {
        next.travel = travelResult.value;
      } else {
        errors.push("Travel history unavailable");
      }

      setGroups(next);

      if (errors.length) {
        setError(errors.join(" · "));
      }
    } catch (e) {
      setError(e?.message || "Could not load your orders.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();

    const channel = supabase.channel("moscat-orders-live")
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "otp_orders"
      }, () => load(true))
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "smm_orders"
      }, () => load(true))
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

  const current = groups[section] || [];
  const activeSection = SECTIONS.find(item => item.id === section);

  const total = Object.values(groups).reduce(
    (count, list) => count + list.length,
    0
  );

  const ongoingCount = OTP_GROUPS.reduce(
    (count, key) =>
      count + (groups[key] || []).filter(ongoing).length,
    0
  );

  const successCount = OTP_GROUPS.reduce(
    (count, key) =>
      count + (groups[key] || []).filter(successful).length,
    0
  );

  function openOrder(order) {
    if (ongoing(order)) {
      navigate(
        `/dashboard/otp-chat/${encodeURIComponent(order.id)}`
      );
    }
  }

  async function checkSmmStatus(order) {
    if (checkingId) return;

    setCheckingId(order.id);

    try {
      const { data, error: invokeError } =
        await supabase.functions.invoke("moscat-smm-africa", {
          body: {
            action: "status",
            order_id: order.id
          }
        });

      if (invokeError) throw invokeError;

      if (data?.ok === false || data?.error) {
        throw new Error(data.error || "Could not check order status.");
      }

      await load(true);
    } catch (e) {
      setError(e?.message || "Could not check SMM order status.");
    } finally {
      setCheckingId("");
    }
  }

  return (
    <InnerPage
      title="My Orders"
      desc="Track your MOSCAT service orders and verification inboxes."
    >
      <div className="mos-orders-page">
        <header className="mos-orders-heading">
          <div>
            <span className="mos-orders-eyebrow">
              MOSCAT ORDER CENTRE
            </span>
            <h2>My Orders</h2>
            <p>
              View purchases, track progress and reopen active
              verification chats.
            </p>
          </div>

          <button
            type="button"
            onClick={() => load(true)}
            disabled={loading || refreshing}
          >
            <RefreshCw
              size={16}
              className={loading || refreshing ? "mos-orders-spinning" : ""}
            />
            {loading || refreshing ? "Loading" : "Refresh"}
          </button>
        </header>

        <div className="mos-orders-summary">
          <div>
            <span>Total orders</span>
            <strong>{total}</strong>
            <small>Across all services</small>
          </div>

          <div>
            <span>Ongoing OTP</span>
            <strong>{ongoingCount}</strong>
            <small>Chats available to reopen</small>
          </div>

          <div>
            <span>Successful OTP</span>
            <strong>{successCount}</strong>
            <small>Codes received</small>
          </div>
        </div>

        <nav className="mos-orders-tabs">
          {SECTIONS.map(item => {
            const Icon = item.icon;

            return (
              <button
                type="button"
                key={item.id}
                className={section === item.id ? "active" : ""}
                onClick={() => setSection(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                <b>{groups[item.id]?.length || 0}</b>
              </button>
            );
          })}
        </nav>

        {error && (
          <div className="mos-orders-error">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mos-orders-empty">
            <Clock size={26} />
            <b>Loading your orders…</b>
            <p>Retrieving your latest order records.</p>
          </div>
        ) : current.length ? (
          <section className="mos-orders-list">
            <div className="mos-orders-list-heading">
              <h3>{activeSection?.label}</h3>
              <span>{current.length} order(s)</span>
            </div>

            {current.map((order, index) =>
              OTP_GROUPS.includes(section) ? (
                <OTPCard
                  key={order.id || index}
                  order={order}
                  onOpen={openOrder}
                />
              ) : (
                <ServiceCard
                  key={order.id || order.reference || index}
                  order={order}
                  kind={section}
                  onCheckStatus={checkSmmStatus}
                  checking={checkingId}
                />
              )
            )}
          </section>
        ) : (
          <div className="mos-orders-empty">
            <Inbox size={27} />
            <b>No orders in this section</b>
            <p>
              Purchases in this category will appear here automatically.
            </p>
          </div>
        )}

        <div className="mos-orders-security">
          <ShieldCheck size={18} />
          <span>
            Your order history is linked to your MOSCAT account.
          </span>
        </div>
      </div>
    </InnerPage>
  );
}
