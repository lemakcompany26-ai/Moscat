
import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Sun, Headset, Wallet, Copy, Smartphone, Mail, Shield,
  CreditCard, Globe, History, ShoppingCart, Settings, LayoutGrid
} from "lucide-react";
import { supabase } from "../lib/supabase";
import AdSlider from "../components/AdSlider";

const services = [
  { name: "SMS OTP", icon: Smartphone, to: "/services/sms-otp" },
  { name: "EMAIL OTP", icon: Mail, to: "/services/email-otp" },
  { name: "RENT NUMBER", icon: Smartphone, to: "/services/number-rentals" },
  { name: "PROXIES", icon: Shield, to: "/services/residential-proxies" },
  { name: "BILLS", icon: Globe, to: "/services/bills" },
  { name: "VIRTUAL CARDS", icon: CreditCard, to: "/services/virtual-usd-cards" }
];

const money = n =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN"
  }).format(Number(n || 0));

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [balance, setBalance] = useState(null);
  const [activity, setActivity] = useState([]);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data: { user: currentUser }, error: authError } =
      await supabase.auth.getUser();

    if (authError || !currentUser) {
      setUser(null);
      setBalance(null);
      setActivity([]);
      setLoading(false);
      return;
    }

    setUser(currentUser);

    const [walletResult, transactionResult] = await Promise.all([
      supabase
        .from("wallets")
        .select("balance")
        .eq("user_id", currentUser.id)
        .maybeSingle(),

      supabase
        .from("wallet_transactions")
        .select("id,type,amount,description,status,created_at")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(4)
    ]);

    if (!walletResult.error) {
      setBalance(Number(walletResult.data?.balance || 0));
    }

    if (!transactionResult.error) {
      setActivity(transactionResult.data || []);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    load();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(() => {
      load();
    });

    return () => subscription.unsubscribe();
  }, [load]);

  const name =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split("@")[0] ||
    "MOSCAT USER";

  const first = name.trim().split(/\s+/)[0] || "USER";

  async function copyAccount() {
    try {
      await navigator.clipboard.writeText("9022143559");
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  const isCredit = type => type === "credit" || type === "refund";

  return (
    <div className="mc-dashboard">

      {/* USER AND WALLET HEADER */}
      <section className="mc-dash-hero">

        <header className="mc-dash-header">
          <div className="mc-user">
            <div className="mc-avatar">
              {first.charAt(0).toUpperCase()}
            </div>

            <div>
              <small>GOOD DAY</small>
              <strong>@{first}</strong>
            </div>
          </div>

          <div className="mc-head-actions">
            <Link to="/dashboard/profile" aria-label="Profile">
              <Sun />
            </Link>

            <Link to="/dashboard/support" aria-label="Support">
              <Headset />
            </Link>
          </div>
        </header>

        {/* OPay / PALMPAY ACCOUNT */}
        <button
          type="button"
          className="mc-account-pill"
          onClick={copyAccount}
        >
          <span>OPay / PalmPay</span>
          <i />
          <strong>9022143559</strong>
          <Copy size={19} />

          {copied && <small>Copied!</small>}
        </button>

        {/* WALLET BALANCE */}
        <div className="mc-balance-row">
          <div>
            <span>Available Balance</span>

            <h1>
              {loading
                ? "Loading..."
                : balance === null
                  ? money(0)
                  : money(balance)}
            </h1>

            <small>Verified wallet balance</small>
          </div>

          <Link
            to="/dashboard/wallet"
            className="mc-fund-btn"
          >
            <Wallet size={19} />
            Fund Wallet
          </Link>
        </div>
      </section>

      {/* MAIN DASHBOARD CONTENT */}
      <main className="mc-dash-content">

        {/* ADVERTISEMENT SLIDER - TOP POSITION */}
        <section className="mc-dashboard-advert">
          <AdSlider />
        </section>

        {/* SIX MAIN SERVICES */}
        <section className="mc-service-panel">
          {services.map(({ name, icon: Icon, to }) => (
            <Link
              key={name}
              to={to}
              className="mc-service-tile"
            >
              <span className="mc-service-icon">
                <Icon />
              </span>

              <strong>{name}</strong>
            </Link>
          ))}
        </section>

        {/* RECENT WALLET ACTIVITY */}
        <section className="mc-activity">

          <div className="mc-activity-heading">
            <h2>RECENT ACTIVITY</h2>

            <Link to="/dashboard/transactions">
              VIEW ALL
            </Link>
          </div>

          {loading ? (
            <div className="mc-activity-empty">
              <p>Loading wallet activity...</p>
            </div>
          ) : activity.length === 0 ? (
            <div className="mc-activity-empty">
              <span>
                <History />
              </span>

              <strong>No wallet activity yet</strong>

              <p>
                Your confirmed wallet transactions will appear here.
              </p>
            </div>
          ) : (
            activity.map(t => (
              <article
                className="mc-wallet-activity"
                key={t.id}
              >
                <span className={isCredit(t.type) ? "positive" : ""}>
                  <History />
                </span>

                <div>
                  <b>{t.description || "Wallet transaction"}</b>

                  <small>
                    {new Date(t.created_at).toLocaleString()}
                  </small>
                </div>

                <strong className={isCredit(t.type) ? "positive" : ""}>
                  {isCredit(t.type) ? "+" : "-"}
                  {money(t.amount)}
                </strong>
              </article>
            ))
          )}
        </section>
      </main>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="mc-bottom-nav">

        <Link to="/dashboard" className="selected">
          <LayoutGrid />
          <small>HOME</small>
        </Link>

        <Link to="/dashboard/transactions">
          <History />
          <small>HISTORY</small>
        </Link>

        <Link to="/services" className="mc-nav-center">
          <span>M</span>
        </Link>

        <Link to="/dashboard/otp-orders">
          <ShoppingCart />
          <small>ORDERS</small>
        </Link>

        <Link to="/dashboard/profile">
          <Settings />
          <small>SETTINGS</small>
        </Link>

      </nav>
    </div>
  );
}
