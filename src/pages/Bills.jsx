
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import { useServiceAccess } from "../hooks/useServiceAccess";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRight,
  RefreshCw,
  Smartphone,
  Wifi,
  Tv,
  Lightbulb,
  Ticket,
  GraduationCap,
  Receipt,
  CheckCircle2,
  XCircle,
  Clock,
  Lock
} from "lucide-react";
import "./Bills.css";

const actions = [
  { name: "Airtime", desc: "Recharge any Nigerian network", icon: Smartphone, to: "/services/airtime", tone: "mtn", service: "airtime" },
  { name: "Data", desc: "Buy affordable data bundles", icon: Wifi, to: "/services/data-bundles", tone: "glo", service: "data-bundles" },
  { name: "Cable TV", desc: "Renew your TV subscription", icon: Tv, to: "/services/cable-tv", tone: "dstv", service: "cable-tv" },
  { name: "Electricity", desc: "Pay your electricity bill", icon: Lightbulb, to: "/services/electricity", tone: "power", service: "electricity" },
  { name: "Betting", desc: "Fund your betting account", icon: Ticket, to: "/services/betting-funding", tone: "bet", service: "betting-funding" },
  { name: "Education PINs", desc: "Examination and school PINs", icon: GraduationCap, to: "/services/education-pins", tone: "edu", service: "education-pins" }
];

const money = amount =>
  "₦" + Number(amount || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const formatDate = value => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString("en-NG");
};

const successful = status =>
  ["success", "successful", "completed", "paid", "confirmed", "received"]
    .includes(String(status || "").toLowerCase());

const failed = status =>
  ["failed", "cancelled", "expired", "rejected"]
    .includes(String(status || "").toLowerCase());

const isCredit = type =>
  ["credit", "refund", "deposit", "wallet_funding", "cashback", "bonus"]
    .includes(String(type || "").toLowerCase());

export default function Bills() {
  const [walletRows, setWalletRows] = useState([]);
  const [orderRows, setOrderRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const {
    isEnabled,
    loading: accessLoading,
    refresh: refreshServiceAccess
  } = useServiceAccess();

  async function loadActivity() {
    setLoading(true);
    setError("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const user = authData?.user;

      if (!user) {
        throw new Error("Please sign in to view your Bills activity.");
      }

      const [walletResult, ordersResult] = await Promise.all([
        supabase
          .from("wallet_transactions")
          .select("id,type,amount,description,status,created_at,reference")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(30),

        supabase
          .from("moscat_orders_summary")
          .select("id,service,price,currency,created_at,status,reference,source")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(30)
      ]);

      setWalletRows(walletResult.error ? [] : walletResult.data || []);
      setOrderRows(ordersResult.error ? [] : ordersResult.data || []);

      if (walletResult.error && ordersResult.error) {
        setError("Your recent activity is temporarily unavailable.");
      }
    } catch (err) {
      setError(err?.message || "Could not load recent activity.");
      setWalletRows([]);
      setOrderRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadActivity();
  }, []);

  const activity = useMemo(() => {
    const walletActivity = walletRows.map(row => ({
      ...row,
      kind: "wallet",
      value: Number(row.amount || 0)
    }));

    const orderActivity = orderRows.map(row => ({
      ...row,
      kind: "order",
      value: Number(row.price || 0)
    }));

    return [...walletActivity, ...orderActivity]
      .sort((a, b) =>
        new Date(b.created_at || 0) - new Date(a.created_at || 0)
      )
      .slice(0, 8);
  }, [walletRows, orderRows]);

  const today = activity.filter(row =>
    row.created_at &&
    new Date(row.created_at).toDateString() === new Date().toDateString()
  );

  const stats = {
    spend: today
      .filter(row => row.kind === "order" && !failed(row.status))
      .reduce((sum, row) => sum + row.value, 0),
    count: today.length,
    success: today.filter(row => successful(row.status)).length,
    failed: today.filter(row => failed(row.status)).length
  };

  async function refreshAll() {
    await Promise.all([
      loadActivity(),
      refreshServiceAccess()
    ]);
  }

  async function shareReceipt(row) {
    const receiptText = [
      "MOSCAT PAYMENT RECEIPT",
      "-------------------------",
      `Service: ${row.service || row.description || "Wallet transaction"}`,
      `Amount: ${money(row.value)}`,
      `Status: ${row.status || "Pending"}`,
      `Reference: ${row.reference || "—"}`,
      `Date: ${formatDate(row.created_at)}`,
      "Thank you for using MOSCAT."
    ].join("\n");

    try {
      if (navigator.share) {
        await navigator.share({
          title: "MOSCAT Payment Receipt",
          text: receiptText
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(receiptText);
        window.alert("Receipt copied. You can now share it.");
      } else {
        window.alert(receiptText);
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        window.alert("Could not share this receipt.");
      }
    }
  }

  function renderServiceCard(action) {
    const Icon = action.icon;
    const disabled = accessLoading || !isEnabled(action.service);

    const content = (
      <>
        <span><Icon size={21} /></span>
        <b>{action.name}</b>
        <small>{action.desc}</small>
        {disabled
          ? <Lock size={15} className="mb-action-arrow" />
          : <ArrowRight size={15} className="mb-action-arrow" />}
      </>
    );

    if (disabled) {
      return (
        <div
          key={action.service}
          className={`mb-action-card ${action.tone} mos-service-disabled`}
          aria-disabled="true"
          title="This service is unavailable"
        >
          {content}
          <small className="mb-service-locked-label">
            <Lock size={12} />
            {accessLoading ? "Checking access…" : "Service unavailable"}
          </small>
        </div>
      );
    }

    return (
      <Link
        key={action.service}
        to={action.to}
        className={`mb-action-card ${action.tone}`}
      >
        {content}
      </Link>
    );
  }

  return (
    <InnerPage
      title="Bills & Payments"
      desc="Your everyday payments, organised in one secure place."
    >
      <div className="mb-hub-hero">
        <div>
          <span>MOSCAT PAYMENT HUB</span>
          <h2>
            Everything paid.
            <br />
            <em>One simple place.</em>
          </h2>
          <p>
            Manage airtime, data and essential bills with your MOSCAT wallet.
          </p>
        </div>
        <div className="mb-hub-orb">₦</div>
      </div>

      <div className="mb-kpis">
        <article>
          <small>Today's spend</small>
          <b>{loading ? "—" : money(stats.spend)}</b>
          <span>Bill orders</span>
        </article>
        <article>
          <small>Transactions</small>
          <b>{loading ? "—" : stats.count}</b>
          <span>Today</span>
        </article>
        <article>
          <small>Successful</small>
          <b>{loading ? "—" : stats.success}</b>
          <span>Today</span>
        </article>
        <article>
          <small>Failed</small>
          <b>{loading ? "—" : stats.failed}</b>
          <span>Today</span>
        </article>
      </div>

      <div className="mb-hub-heading">
        <div>
          <h3>QUICK ACTIONS</h3>
          <p>Choose the service you want to pay for.</p>
        </div>
      </div>

      <div className="mb-action-grid">
        {actions.map(renderServiceCard)}
      </div>

      <div className="mb-hub-heading mb-recent-heading">
        <div>
          <h3>RECENT TRANSACTIONS</h3>
          <p>Your latest payments and wallet activity.</p>
        </div>

        <div className="mb-hub-links">
          <button
            type="button"
            onClick={refreshAll}
            disabled={loading}
            aria-label="Refresh transactions and service access"
          >
            <RefreshCw size={14} />
          </button>
          <Link to="/dashboard/transactions">
            View all <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-hub-empty" role="status">
          {error}
        </div>
      )}

      {loading && (
        <div className="mb-recent-list">
          {[1, 2, 3].map(i => (
            <div className="mb-activity-skeleton" key={i} />
          ))}
        </div>
      )}

      {!loading && !activity.length && (
        <div className="mb-hub-empty">
          <Receipt size={25} />
          <b>No transactions yet</b>
          <span>
            Your bill payments will appear here after your first purchase.
          </span>
        </div>
      )}

      {!loading && activity.length > 0 && (
        <div className="mb-recent-list">
          {activity.map(row => {
            const credit = row.kind === "wallet" && isCredit(row.type);
            const ok = successful(row.status);
            const bad = failed(row.status);

            const title = row.kind === "wallet"
              ? row.description || "Wallet transaction"
              : String(row.service || "Bill payment")
                  .replace(/-/g, " ")
                  .replace(/_/g, " ");

            const Icon = credit
              ? ArrowDownLeft
              : row.kind === "wallet"
                ? ArrowUpRight
                : Receipt;

            return (
              <article
                className="mb-activity-card"
                key={`${row.kind}-${row.id || row.reference || row.created_at}`}
              >
                <span className={`mb-activity-icon ${credit ? "credit" : ""}`}>
                  <Icon size={18} />
                </span>

                <div className="mb-activity-copy">
                  <b>{title}</b>
                  <small>
                    {formatDate(row.created_at)}
                    {" · "}
                    {row.kind === "wallet" ? "Wallet" : "Service order"}
                  </small>

                  <span className={`mb-activity-status ${ok ? "ok" : bad ? "bad" : "pending"}`}>
                    {ok
                      ? <CheckCircle2 size={12} />
                      : bad
                        ? <XCircle size={12} />
                        : <Clock size={12} />}
                    {row.status || "Pending"}
                  </span>
                </div>

                <strong className={credit ? "credit" : ""}>
                  {credit ? "+" : "−"}{money(row.value)}
                </strong>

                <button
                  type="button"
                  className="mb-receipt-share"
                  onClick={() => shareReceipt(row)}
                  aria-label="Share receipt"
                  title="Share receipt"
                >
                  <Receipt size={15} />
                </button>
              </article>
            );
          })}
        </div>
      )}
    </InnerPage>
  );
}
