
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
  Printer,
  GraduationCap,
  Receipt,
  CheckCircle2,
  XCircle,
  Clock,
  Users,
  Lock
} from "lucide-react";
import "./Bills.css";

const actions = [
  {
    name: "Airtime",
    desc: "Recharge any Nigerian network",
    icon: Smartphone,
    to: "/services/airtime",
    tone: "mtn",
    service: "airtime"
  },
  {
    name: "Data",
    desc: "Buy affordable data bundles",
    icon: Wifi,
    to: "/services/data-bundles",
    tone: "glo",
    service: "data-bundles"
  },
  {
    name: "Cable TV",
    desc: "Renew your TV subscription",
    icon: Tv,
    to: "/services/cable-tv",
    tone: "dstv",
    service: "cable-tv"
  },
  {
    name: "Electricity",
    desc: "Pay your electricity bill",
    icon: Lightbulb,
    to: "/services/electricity",
    tone: "power",
    service: "electricity"
  },
  {
    name: "Betting",
    desc: "Fund your betting account",
    icon: Ticket,
    to: "/services/betting-funding",
    tone: "bet",
    service: "betting-funding"
  },
  {
    name: "Education PINs",
    desc: "Examination and school PINs",
    icon: GraduationCap,
    to: "/services/education-pins",
    tone: "edu",
    service: "education-pins"
  },
  {
    name: "Print Airtime",
    desc: "Airtime voucher service",
    icon: Printer,
    to: "/services/airtime",
    tone: "print",
    service: "airtime"
  },
  {
    name: "Social Boost",
    desc: "Explore social services",
    icon: Users,
    to: "/services",
    tone: "social",
    service: null
  }
];

const money = n =>
  "₦" +
  Number(n || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const date = d =>
  d
    ? new Date(d).toLocaleString("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      })
    : "—";

const successful = s =>
  [
    "success",
    "successful",
    "completed",
    "paid",
    "confirmed",
    "received"
  ].includes(String(s || "").toLowerCase());

const failed = s =>
  ["failed", "cancelled", "expired", "rejected"].includes(
    String(s || "").toLowerCase()
  );

const isCredit = type =>
  [
    "credit",
    "refund",
    "deposit",
    "wallet_funding",
    "cashback",
    "bonus"
  ].includes(String(type || "").toLowerCase());

export default function Bills() {
  const [wallet, setWallet] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const {
    isEnabled,
    loading: accessLoading,
    refresh: refreshServiceAccess
  } = useServiceAccess();

  async function load() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Sign in to view your bills activity.");
      }

      const [walletResult, orderResult] = await Promise.all([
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

      setWallet(walletResult.error ? [] : walletResult.data || []);
      setOrders(orderResult.error ? [] : orderResult.data || []);

      if (walletResult.error && orderResult.error) {
        setError("Recent activity is temporarily unavailable.");
      }
    } catch (e) {
      setError(e.message || "Could not load your transactions.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const activity = useMemo(() => {
    return [
      ...wallet.map(x => ({
        ...x,
        kind: "wallet",
        value: Number(x.amount || 0)
      })),
      ...orders.map(x => ({
        ...x,
        kind: "order",
        value: Number(x.price || 0)
      }))
    ]
      .sort(
        (a, b) =>
          new Date(b.created_at || 0) -
          new Date(a.created_at || 0)
      )
      .slice(0, 8);
  }, [wallet, orders]);

  const today = activity.filter(
    x =>
      x.created_at &&
      new Date(x.created_at).toDateString() ===
        new Date().toDateString()
  );

  const stats = {
    spend: today
      .filter(x => x.kind === "order" && !failed(x.status))
      .reduce((sum, x) => sum + x.value, 0),

    count: today.length,

    success: today.filter(x => successful(x.status)).length,

    failed: today.filter(x => failed(x.status)).length
  };

  async function shareReceipt(x) {
    const receipt = [
      "MOSCAT PAYMENT RECEIPT",
      "-------------------------",
      `Service: ${x.service || x.description || "Wallet transaction"}`,
      `Amount: ${money(x.value)}`,
      `Status: ${x.status || "Pending"}`,
      `Reference: ${x.reference || "—"}`,
      `Date: ${date(x.created_at)}`,
      "Thank you for using MOSCAT."
    ].join("\n");

    try {
      if (navigator.share) {
        await navigator.share({
          title: "MOSCAT Payment Receipt",
          text: receipt
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(receipt);
        window.alert("Receipt copied. You can now share it.");
      } else {
        window.alert(receipt);
      }
    } catch (e) {
      if (e.name !== "AbortError") {
        window.alert("Could not share this receipt.");
      }
    }
  }

  function renderAction(action) {
    const Icon = action.icon;

    // Cards with a service slug are locked whenever access cannot
    // be verified or the service is disabled globally/personally.
    const disabled = action.service
      ? accessLoading || !isEnabled(action.service)
      : false;

    const content = (
      <>
        <span>
          <Icon size={21} />
        </span>

        <b>{action.name}</b>
        <small>{action.desc}</small>

        {disabled ? (
          <Lock size={15} className="mb-action-arrow" />
        ) : (
          <ArrowRight size={15} className="mb-action-arrow" />
        )}
      </>
    );

    if (disabled) {
      return (
        <div
          key={action.name}
          className={`mb-action-card ${action.tone} mos-service-disabled`}
          aria-disabled="true"
          title="This service is currently unavailable"
        >
          {content}
          <small className="mb-service-locked-label">
            <Lock size={12} /> {accessLoading ? "Checking access…" : "Service unavailable"}
          </small>
        </div>
      );
    }

    return (
      <Link
        to={action.to}
        key={action.name}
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
            Manage airtime, data and essential bills with your
            MOSCAT wallet.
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
        {actions.map(renderAction)}
      </div>

      <div className="mb-hub-heading mb-recent-heading">
        <div>
          <h3>RECENT TRANSACTIONS</h3>
          <p>Your latest payments and wallet activity.</p>
        </div>

        <div className="mb-hub-links">
          <button
            type="button"
            onClick={() => {
              load();
              refreshServiceAccess();
            }}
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

      {error && <div className="mb-hub-empty">{error}</div>}

      {loading && (
        <div className="mb-recent-list">
          {[1, 2, 3].map(i => (
            <div className="mb-activity-skeleton" key={i} />
          ))}
        </div>
      )}

      {!loading && !error && !activity.length && (
        <div className="mb-hub-empty">
          <Receipt size={25} />
          <b>No transactions yet</b>
          <span>
            Your bill payments will appear here after your
            first purchase.
          </span>
        </div>
      )}

      {!loading && activity.length > 0 && (
        <div className="mb-recent-list">
          {activity.map(x => {
            const credit =
              x.kind === "wallet" && isCredit(x.type);

            const ok = successful(x.status);
            const bad = failed(x.status);

            const title =
              x.kind === "wallet"
                ? x.description || "Wallet transaction"
                : String(x.service || "Bill payment")
                    .replaceAll("-", " ")
                    .replaceAll("_", " ");

            const Icon = credit
              ? ArrowDownLeft
              : x.kind === "wallet"
                ? ArrowUpRight
                : Receipt;

            return (
              <article
                className="mb-activity-card"
                key={`${x.kind}-${x.id}`}
              >
                <span
                  className={`mb-activity-icon ${credit ? "credit" : ""}`}
                >
                  <Icon size={18} />
                </span>

                <div className="mb-activity-copy">
                  <b>{title}</b>

                  <small>
                    {date(x.created_at)}
                    {" · "}
                    {x.kind === "wallet" ? "Wallet" : "Service order"}
                  </small>

                  <span
                    className={`mb-activity-status ${
                      ok ? "ok" : bad ? "bad" : "pending"
                    }`}
                  >
                    {ok ? (
                      <CheckCircle2 size={12} />
                    ) : bad ? (
                      <XCircle size={12} />
                    ) : (
                      <Clock size={12} />
                    )}

                    {x.status || "Pending"}
                  </span>
                </div>

                <strong className={credit ? "credit" : ""}>
                  {credit ? "+" : "−"}
                  {money(x.value)}
                </strong>

                <button
                  type="button"
                  className="mb-receipt-share"
                  onClick={() => shareReceipt(x)}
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
