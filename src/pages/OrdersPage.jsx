import React, {
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";
import { useNavigate } from "react-router-dom";
import {
  RefreshCw,
  Mail,
  MessageSquare,
  Phone,
  Clock,
  CheckCircle2,
  Copy,
  ChevronRight,
  ShieldCheck,
  XCircle,
  Inbox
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

const isSuccessful = order =>
  order.status === "received" || Boolean(order.otp_code);

const isOngoing = order =>
  ["waiting", "active", "pending", "processing", "confirmation_pending"].includes(
    String(order.status || "").toLowerCase()
  ) && !isSuccessful(order);

const statusLabel = order => {
  if (isSuccessful(order)) return "Successful";

  return ({
    waiting: "Ongoing",
    active: "Ongoing",
    pending: "Pending",
    confirmation_pending: "Confirming",
    processing: "Processing",
    cancelled: "Cancelled",
    expired: "Expired",
    failed: "Failed"
  }[String(order.status || "").toLowerCase()] || order.status || "Unknown");
};

function groupOrder(order) {
  const service = String(order.service_type || "")
    .trim()
    .toLowerCase()
    .replace(/_/g, "-");

  const server = String(order.server_key || "")
    .trim()
    .toLowerCase()
    .replace(/[-\s]/g, "_");

  if (service === "email-otp" || service === "email") {
    return "email";
  }

  if (service === "sms-otp" || service === "sms") {
    if (["server_1", "server1", "1"].includes(server)) return "sms1";
    if (["server_2", "server2", "2"].includes(server)) return "sms2";
    return null;
  }

  if (
    service === "number-rentals" ||
    service === "number-rental" ||
    service === "rentals"
  ) {
    if (["server_1", "server1", "1"].includes(server)) return "rent1";
    if (["server_2", "server2", "2"].includes(server)) return "rent2";
  }

  return null;
}

function OrderCard({ order, onOpen }) {
  const address =
    order.phone_number ||
    order.email_address ||
    "Address pending";

  const successful = isSuccessful(order);
  const ongoing = isOngoing(order);
  const receivedCode = order.otp_code || "";

  async function copyCode(event) {
    event.stopPropagation();
    if (!receivedCode) return;

    try {
      await navigator.clipboard.writeText(String(receivedCode));
    } catch {
      // The user can still view the saved code in this order.
    }
  }

  const expiry =
    order.session_expires_at ||
    order.otp_expires_at ||
    order.expires_at;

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

        <span className={`mos-order-status ${ongoing ? "live" : "final"}`}>
          {statusLabel(order)}
        </span>
      </div>

      <div className="mos-order-meta">
        <span>Amount paid</span>
        <b>{money(order.amount)}</b>
      </div>

      <div className="mos-order-meta">
        <span>Created</span>
        <b>
          {order.created_at
            ? new Date(order.created_at).toLocaleString("en-NG")
            : "—"}
        </b>
      </div>

      {ongoing && expiry && (
        <div className="mos-order-meta">
          <span>Session expiry</span>
          <b>{new Date(expiry).toLocaleTimeString("en-NG")}</b>
        </div>
      )}

      {successful && receivedCode && (
        <div className="mos-order-code">
          <div>
            <small>SUCCESSFUL · RECEIVED CODE</small>
            <strong>{receivedCode}</strong>
          </div>

          <button
            type="button"
            onClick={copyCode}
            aria-label="Copy received code"
          >
            <Copy size={16} />
            Copy
          </button>
        </div>
      )}

      {successful && !receivedCode && (
        <div className="mos-order-success-note">
          <CheckCircle2 size={17} />
          Verification message received. This order is successful.
        </div>
      )}

      {ongoing && (
        <button
          type="button"
          className="mos-order-open"
          onClick={() => onOpen(order)}
        >
          <span>
            <MessageSquare size={15} />
            {order.status === "confirmation_pending"
              ? "Check order"
              : "Resume live chat"}
          </span>
          <ChevronRight size={17} />
        </button>
      )}

      {!ongoing && !successful && (
        <div className="mos-order-ended-note">
          {order.status === "expired" ? (
            <><Clock size={15} /> Session expired</>
          ) : order.status === "cancelled" ? (
            <><XCircle size={15} /> Order cancelled</>
          ) : (
            <><XCircle size={15} /> Order ended</>
          )}
        </div>
      )}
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
      if (!auth?.user) {
        throw new Error("Please sign in to view your orders.");
      }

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

  useEffect(() => {
    const channel = supabase
      .channel("moscat-otp-orders-live")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "otp_orders"
        },
        () => load()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

  const grouped = useMemo(() => {
    const result = Object.fromEntries(SECTIONS.map(item => [item.id, []]));

    orders.forEach(order => {
      const key = groupOrder(order);
      if (key && result[key]) result[key].push(order);
    });

    return result;
  }, [orders]);

  const current = grouped[section] || [];
  const activeSection = SECTIONS.find(item => item.id === section);

  const ongoingCount = orders.filter(isOngoing).length;
  const successfulCount = orders.filter(isSuccessful).length;

  function openOrder(order) {
    if (!isOngoing(order)) return;

    navigate(`/dashboard/otp-chat/${encodeURIComponent(order.id)}`);
  }

  return (
    <InnerPage
      title="My Orders"
      desc="Track ongoing inboxes and view your received verification codes."
    >
      <div className="mos-orders-page">
        <header className="mos-orders-heading">
          <div>
            <span className="mos-orders-eyebrow">MOSCAT ORDER CENTRE</span>
            <h2>My numbers & inboxes</h2>
            <p>Resume ongoing chats or view codes from successful orders.</p>
          </div>

          <button type="button" onClick={load} disabled={loading}>
            <RefreshCw size={16} className={loading ? "mos-orders-spinning" : ""} />
            {loading ? "Loading" : "Refresh"}
          </button>
        </header>

        <div className="mos-orders-summary">
          <div>
            <span>Ongoing</span>
            <strong>{ongoingCount}</strong>
            <small>Chats available to reopen</small>
          </div>

          <div>
            <span>Successful</span>
            <strong>{successfulCount}</strong>
            <small>Codes saved in orders</small>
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
            <p>Please wait while your latest order records are retrieved.</p>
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
            <Inbox size={27} />
            <b>No orders in this section</b>
            <p>Orders you purchase in this category will appear here.</p>
          </div>
        )}

        <div className="mos-orders-security">
          <ShieldCheck size={18} />
          <span>
            Your received codes remain saved in My Orders after the live chat closes.
          </span>
        </div>
      </div>
    </InnerPage>
  );
}
