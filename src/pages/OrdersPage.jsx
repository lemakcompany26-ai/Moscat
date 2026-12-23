
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  RefreshCw, Mail, MessageSquare, Phone, Clock,
  CheckCircle2, AlertCircle, Copy, ChevronRight
} from "lucide-react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import "./OrdersPage.css";

const SECTIONS = [
  { id: "email", label: "Email OTP", icon: Mail },
  { id: "sms1", label: "SMS OTP · Server 1", icon: MessageSquare },
  { id: "sms2", label: "SMS OTP · Server 2", icon: MessageSquare },
  { id: "rent1", label: "Rentals · Server 1", icon: Phone },
  { id: "rent2", label: "Rentals · Server 2", icon: Phone }
];

const money = value =>
  "₦" + Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const statusLabel = value => ({
  waiting: "Waiting",
  active: "Active",
  pending: "Pending",
  confirmation_pending: "Confirming",
  received: "Code received",
  cancelled: "Cancelled",
  expired: "Expired",
  failed: "Failed",
  processing: "Processing"
}[String(value || "").toLowerCase()] || value || "Unknown");

function groupOrder(order) {
  if (order.service_type === "email-otp") return "email";

  if (order.service_type === "sms-otp") {
    return order.server_key === "server_1" ? "sms1" : "sms2";
  }

  if (order.service_type === "number-rentals") {
    return order.server_key === "server_1" ? "rent1" : "rent2";
  }

  return null;
}

function OrderCard({ order, onOpen }) {
  const address = order.phone_number || order.email_address || "Address pending";
  const receivedCode = order.otp_code || "";
  const final = ["received", "cancelled", "expired", "failed"].includes(order.status);

  async function copyCode(event) {
    event.stopPropagation();
    if (!receivedCode) return;
    try {
      await navigator.clipboard.writeText(String(receivedCode));
    } catch {
      // The order remains available to open if clipboard access is blocked.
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

        <span className={`mos-order-status ${final ? "final" : "live"}`}>
          {statusLabel(order.status)}
        </span>
      </div>

      <div className="mos-order-meta">
        <span>Amount paid</span>
        <b>{money(order.amount)}</b>
      </div>

      <div className="mos-order-meta">
        <span>Created</span>
        <b>{order.created_at ? new Date(order.created_at).toLocaleString("en-NG") : "—"}</b>
      </div>

      {receivedCode && (
        <div className="mos-order-code">
          <div>
            <small>RECEIVED CODE</small>
            <strong>{receivedCode}</strong>
          </div>
          <button type="button" onClick={copyCode} aria-label="Copy received code">
            <Copy size={16} />
            Copy
          </button>
        </div>
      )}

      <button
        type="button"
        className="mos-order-open"
        onClick={() => onOpen(order)}
      >
        {order.service_type === "number-rentals"
          ? "Open rental inbox"
          : receivedCode
            ? "View received code"
            : "Open live chat"}
        <ChevronRight size={17} />
      </button>
    </article>
  );
}

export default function OrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [section, setSection] = useState("email");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!auth?.user) throw new Error("Please sign in to view your orders.");

      const { data, error: queryError } = await supabase
        .from("otp_orders")
        .select("*")
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: false });

      if (queryError) throw queryError;
      setOrders(data || []);
    } catch (e) {
      setError(e?.message || "Could not load your orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const grouped = useMemo(() => {
    const result = Object.fromEntries(SECTIONS.map(x => [x.id, []]));
    orders.forEach(order => {
      const key = groupOrder(order);
      if (key && result[key]) result[key].push(order);
    });
    return result;
  }, [orders]);

  const current = grouped[section] || [];
  const activeSection = SECTIONS.find(x => x.id === section);

  function openOrder(order) {
    navigate(`/dashboard/otp-chat/${encodeURIComponent(order.id)}`);
  }

  return (
    <InnerPage
      title="My Orders"
      desc="View your email, SMS and number rental orders."
    >
      <div className="mos-orders-page">
        <header className="mos-orders-heading">
          <div>
            <span className="mos-orders-eyebrow">MOSCAT ORDER CENTRE</span>
            <h2>My numbers & inboxes</h2>
            <p>Open an order to view its messages and status.</p>
          </div>

          <button type="button" onClick={load} disabled={loading}>
            <RefreshCw size={16} />
            {loading ? "Loading" : "Refresh"}
          </button>
        </header>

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
                <b>{grouped[item.id]?.length || 0}</b>
              </button>
            );
          })}
        </nav>

        {error && <div className="mos-orders-error">{error}</div>}

        {loading ? (
          <div className="mos-orders-empty">
            <Clock size={26} />
            <b>Loading your orders…</b>
          </div>
        ) : current.length ? (
          <section className="mos-orders-list">
            <div className="mos-orders-list-heading">
              <h3>{activeSection?.label}</h3>
              <span>{current.length} order(s)</span>
            </div>

            {current.map(order => (
              <OrderCard
                key={order.id}
                order={order}
                onOpen={openOrder}
              />
            ))}
          </section>
        ) : (
          <div className="mos-orders-empty">
            <CheckCircle2 size={27} />
            <b>No orders in this section</b>
            <p>Orders you purchase in this category will appear here.</p>
          </div>
        )}
      </div>
    </InnerPage>
  );
}
