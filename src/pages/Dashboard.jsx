
import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Sun, Moon, Headset, Wallet, Copy, Smartphone, Mail,
  Shield, CreditCard, Globe, History, ShoppingCart,
  Settings, LayoutGrid, ArrowDownLeft, ArrowUpRight,
  RefreshCw, Receipt, Clock, Bell, Lock, CheckCircle2,
  MessageSquareText, Megaphone, PlaneTakeoff
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { moscatAvatar } from "../lib/avatar";
import { useServiceAccess } from "../hooks/useServiceAccess";
import AdSlider from "../components/AdSlider";

const SERVICES = [
  {
    name: "SMS OTP",
    icon: Smartphone,
    path: "/services/sms-otp",
    color: "linear-gradient(135deg,#7c3aed,#c084fc)",
    soon: false
  },
  {
    name: "EMAIL OTP",
    icon: Mail,
    path: "/services/email-otp",
    color: "linear-gradient(135deg,#0284c7,#38bdf8)",
    soon: false
  },
  {
    name: "RENT NUMBER",
    icon: Smartphone,
    path: "/services/number-rentals",
    color: "linear-gradient(135deg,#059669,#34d399)",
    soon: false
  },
  {
    name: "PROXIES",
    icon: Shield,
    path: "/services/residential-proxies",
    color: "linear-gradient(135deg,#0f766e,#2dd4bf)",
    soon: false
  },
  {
    name: "BILLS",
    icon: Globe,
    path: "/services/bills",
    color: "linear-gradient(135deg,#ea580c,#fb923c)",
    direct: true
  },
  {
    name: "VIRTUAL CARDS",
    icon: CreditCard,
    path: "/services/virtual-usd-cards",
    color: "linear-gradient(135deg,#4f46e5,#818cf8)",
    soon: false
  },
  {
    name: "BULK SMS",
    icon: MessageSquareText,
    path: "/services/bulk-sms",
    color: "linear-gradient(135deg,#0369a1,#22d3ee)",
    soon: false
  },
  {
    name: "SMM PANEL",
    icon: Megaphone,
    path: "/services/smm",
    color: "linear-gradient(135deg,#be185d,#f472b6)",
    soon: false
  },
  {
    name: "TRAVEL & TICKETS",
    icon: PlaneTakeoff,
    path: "/services/travel-tickets",
    color: "linear-gradient(135deg,#047857,#2dd4bf)",
    soon: true
  }
];

const money = value =>
  "₦" + Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const formatDate = value => {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";

  return parsed.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
};

const isCredit = type =>
  ["credit", "refund", "deposit", "wallet_funding"].includes(
    String(type || "").toLowerCase()
  );

const getStatus = status => {
  const value = String(status || "").toLowerCase();

  if (["success", "successful", "completed", "received", "paid", "confirmed"].includes(value)) {
    return "success";
  }

  if (["failed", "cancelled", "expired", "rejected"].includes(value)) {
    return "failed";
  }

  return "pending";
};

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    isEnabled,
    loading: accessLoading
  } = useServiceAccess();

  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [balance, setBalance] = useState(null);
  const [activity, setActivity] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unread, setUnread] = useState(0);
  const [copied, setCopied] = useState(false);

  const [welcomeVisible, setWelcomeVisible] = useState(
    Boolean(location.state?.welcome)
  );

  const [lightMode, setLightMode] = useState(() => {
    try {
      return localStorage.getItem("moscat-theme") === "light";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      const theme = lightMode ? "light" : "dark";

      document.documentElement.dataset.moscatTheme = theme;
      document.documentElement.classList.toggle(
        "moscat-light-mode",
        lightMode
      );

      localStorage.setItem("moscat-theme", theme);
    } catch (error) {
      console.warn("MOSCAT theme could not be saved:", error);
    }
  }, [lightMode]);

  useEffect(() => {
    if (!welcomeVisible) return;

    const timer = window.setTimeout(() => {
      setWelcomeVisible(false);

      navigate(location.pathname, {
        replace: true,
        state: {}
      });
    }, 2500);

    return () => window.clearTimeout(timer);
  }, [welcomeVisible, navigate, location.pathname]);

  const loadDashboard = useCallback(async () => {
    setRefreshing(false);

    try {
      const {
        data: { user: currentUser },
        error: authError
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!currentUser) {
        setUser(null);
        setProfile(null);
        setBalance(null);
        setActivity([]);
        setUnread(0);
        setLoading(false);

        navigate("/login", { replace: true });
        return;
      }

      if (currentUser.app_metadata?.role === "admin") {
        navigate("/admin", { replace: true });
        return;
      }

      setUser(currentUser);

      const results = await Promise.allSettled([
        supabase
          .from("profiles")
          .select("username,full_name,avatar_url")
          .eq("id", currentUser.id)
          .maybeSingle(),

        supabase
          .from("wallets")
          .select("balance")
          .eq("user_id", currentUser.id)
          .maybeSingle(),

        supabase
          .from("wallet_transactions")
          .select("id,type,amount,description,status,created_at,reference")
          .eq("user_id", currentUser.id)
          .order("created_at", { ascending: false })
          .limit(15),

        supabase
          .from("moscat_orders_summary")
          .select("id,service,price,currency,created_at,status,reference,source")
          .eq("user_id", currentUser.id)
          .order("created_at", { ascending: false })
          .limit(15),

        supabase
          .from("moscat_notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", currentUser.id)
          .eq("is_read", false)
      ]);

      const getResult = index =>
        results[index].status === "fulfilled"
          ? results[index].value
          : null;

      const profileResult = getResult(0);
      const walletResult = getResult(1);
      const walletTxResult = getResult(2);
      const ordersResult = getResult(3);
      const noticeResult = getResult(4);

      if (profileResult && !profileResult.error) {
        setProfile(profileResult.data || null);
      }

      if (walletResult && !walletResult.error) {
        setBalance(Number(walletResult.data?.balance || 0));
      }

      if (noticeResult && !noticeResult.error) {
        setUnread(noticeResult.count || 0);
      }

      const walletRows =
        walletTxResult && !walletTxResult.error
          ? (walletTxResult.data || []).map(item => ({
              ...item,
              kind: "wallet",
              amount: Number(item.amount || 0)
            }))
          : [];

      const orderRows =
        ordersResult && !ordersResult.error
          ? (ordersResult.data || []).map(item => ({
              ...item,
              kind: "order",
              amount: Number(item.price || 0)
            }))
          : [];

      const combined = [...walletRows, ...orderRows]
        .sort((a, b) => {
          return new Date(b.created_at || 0) -
            new Date(a.created_at || 0);
        });

      setActivity(combined.slice(0, 6));

    } catch (error) {
      console.error("MOSCAT dashboard loading error:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [navigate]);

  useEffect(() => {
    let active = true;

    const start = async () => {
      if (active) {
        await loadDashboard();
      }
    };

    start();

    return () => {
      active = false;
    };
  }, [loadDashboard]);

  const loadUnread = useCallback(async userId => {
    if (!userId) return;

    try {
      const { count, error } = await supabase
        .from("moscat_notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("is_read", false);

      if (!error) setUnread(count || 0);
    } catch (error) {
      console.warn("Notification count unavailable:", error);
    }
  }, []);

  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel("moscat-dashboard-notifications-" + user.id)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "moscat_notifications",
          filter: "user_id=eq." + user.id
        },
        () => loadUnread(user.id)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, loadUnread]);

  useEffect(() => {
    if (!user?.id) return;

    loadUnread(user.id);

    const refresh = () => {
      if (document.visibilityState === "visible") {
        loadUnread(user.id);
      }
    };

    document.addEventListener("visibilitychange", refresh);

    return () => {
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [user?.id, loadUnread]);

  const name =
    profile?.username ||
    user?.user_metadata?.username ||
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "MOSCAT USER";

  const firstName =
    String(name).trim().split(/\s+/)[0] || "USER";

  async function copyAccount() {
    try {
      await navigator.clipboard.writeText("9030108446");
      setCopied(true);

      window.setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      console.error("Could not copy account number:", error);
    }
  }

  function refreshActivity() {
    setRefreshing(true);
    loadDashboard();
  }

  return (
    <div className={`mc-dashboard ${lightMode ? "is-light" : "is-dark"}`}>
      <style>{`
        .mc-dashboard {
          min-height:100vh;
          padding-bottom:95px;
          background:#080611;
          color:#fff;
        }

        .mc-dash-hero {
          padding:20px 17px 23px;
          background:
            radial-gradient(ellipse at 10% 0%,#50218c 0%,transparent 55%),
            linear-gradient(145deg,#17102e,#0c0a1b);
          border-bottom:1px solid #38245c;
        }

        .mc-dash-header {
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:12px;
        }

        .mc-user {
          display:flex;
          align-items:center;
          gap:10px;
          min-width:0;
        }

        .mc-avatar {
          width:48px;
          height:48px;
          flex:0 0 48px;
          object-fit:cover;
          border:2px solid #a34cff;
          border-radius:50%;
          background:#211034;
        }

        .mc-user small,.mc-user strong {
          display:block;
        }

        .mc-user small {
          font-size:9px;
          letter-spacing:1.5px;
          color:#bda7e4;
        }

        .mc-user strong {
          margin-top:4px;
          font-size:14px;
          color:#fff;
        }

        .mc-head-actions {
          display:flex;
          align-items:center;
          gap:9px;
        }

        .mc-head-actions a,
        .mc-theme-toggle {
          position:relative;
          width:42px;
          height:42px;
          display:grid;
          place-items:center;
          border:1px solid #ffffff25;
          border-radius:13px;
          background:#ffffff0c;
          color:#e8d7ff;
        }

        .mc-theme-toggle {
          cursor:pointer;
        }

        .mc-bell-count {
          position:absolute;
          top:-7px;
          right:-7px;
          min-width:19px;
          height:19px;
          padding:0 4px;
          display:grid;
          place-items:center;
          border:2px solid #17102e;
          border-radius:20px;
          background:#ef334d;
          color:#fff;
          font-size:10px;
          font-weight:950;
        }

        .mc-account-pill {
          width:100%;
          margin-top:19px;
          padding:12px;
          display:flex;
          align-items:center;
          gap:9px;
          border:1px solid #ffffff25;
          border-radius:13px;
          background:#ffffff0d;
          color:#fff;
          text-align:left;
          cursor:pointer;
        }

        .mc-account-pill span {
          font-size:10px;
          color:#bda7e4;
        }

        .mc-account-pill i {
          width:4px;
          height:4px;
          border-radius:50%;
          background:#7b52b9;
        }

        .mc-account-pill strong {
          flex:1;
          font-size:12px;
        }

        .mc-account-pill small {
          color:#5ee4a6;
        }

        .mc-balance-row {
          margin-top:22px;
          display:flex;
          align-items:end;
          justify-content:space-between;
          gap:12px;
        }

        .mc-balance-row span,
        .mc-balance-row small {
          display:block;
          color:#c5b8df;
          font-size:11px;
        }

        .mc-balance-row h1 {
          margin:6px 0;
          font-size:27px;
          letter-spacing:-.7px;
        }

        .mc-fund-btn {
          display:flex;
          align-items:center;
          gap:7px;
          padding:12px 14px;
          border-radius:11px;
          background:#8c42e9;
          color:#fff;
          text-decoration:none;
          font-size:11px;
          font-weight:850;
        }

        .mc-dash-content {
          max-width:850px;
          margin:auto;
          padding:15px;
        }

        .mc-dashboard-advert {
          margin-bottom:15px;
        }

        .mc-service-panel {
          display:grid;
          grid-template-columns:repeat(3,minmax(0,1fr));
          gap:10px;
          padding:13px;
          border:1px solid #30224e;
          border-radius:18px;
          background:linear-gradient(145deg,#17122b,#100d1e);
        }

        .mc-service-tile {
          min-width:0;
          min-height:112px;
          padding:13px 6px;
          display:flex;
          flex-direction:column;
          align-items:center;
          justify-content:center;
          gap:9px;
          border:1px solid #ffffff13;
          border-radius:14px;
          background:#ffffff08;
          color:#fff;
          text-align:center;
          text-decoration:none;
          transition:transform .18s ease,border-color .18s ease;
        }

        .mc-service-tile:active {
          transform:scale(.97);
        }

        .mc-service-icon {
          width:45px;
          height:45px;
          display:grid;
          place-items:center;
          border-radius:14px;
          color:#fff;
          box-shadow:0 5px 18px #0005;
        }

        .mc-service-icon svg {
          width:22px;
          height:22px;
          stroke-width:2.3;
        }

        .mc-service-tile strong {
          font-size:9px;
          line-height:1.35;
          letter-spacing:.35px;
        }

        .mc-service-disabled {
          opacity:.55;
          cursor:not-allowed;
        }

        .mc-service-disabled small {
          font-size:8px;
          color:#ffb2c0;
        }

        .mc-service-soon {
          border-style:dashed;
        }

        .mc-service-soon small {
          color:#b8e9ff;
          font-size:8px;
        }

        .mc-activity {
          margin-top:17px;
          padding:16px;
          background:linear-gradient(145deg,#171333,#100e25);
          border:1px solid #33265f;
          border-radius:19px;
          color:#fff;
        }

        .mc-activity-heading {
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:10px;
          margin-bottom:14px;
        }

        .mc-activity-heading h2 {
          font-size:13px;
          font-weight:900;
          letter-spacing:1px;
          margin:0;
        }

        .mc-activity-heading p {
          font-size:10px;
          color:#aaa2c6;
          margin:5px 0 0;
        }

        .mc-activity-heading a {
          font-size:10px;
          font-weight:850;
          color:#c4a3ff;
          text-decoration:none;
        }

        .mc-activity-tools {
          display:flex;
          align-items:center;
          gap:9px;
        }

        .mc-activity-refresh {
          width:30px;
          height:30px;
          display:grid;
          place-items:center;
          border:1px solid #ffffff20;
          border-radius:9px;
          background:#ffffff0b;
          color:#c9b4ff;
        }

        .mc-activity-list {
          display:grid;
          gap:9px;
        }

        .mc-activity-card {
          display:flex;
          align-items:center;
          gap:10px;
          padding:11px 9px;
          border:1px solid #ffffff12;
          border-radius:13px;
          background:#ffffff08;
        }

        .mc-activity-icon {
          width:37px;
          height:37px;
          display:grid;
          place-items:center;
          flex-shrink:0;
          border-radius:12px;
          background:#332653;
          color:#d4bdff;
        }

        .mc-activity-icon.credit {
          background:#123b32;
          color:#65e3b0;
        }

        .mc-activity-icon.debit {
          background:#3b2437;
          color:#ff9ab2;
        }

        .mc-activity-info {
          flex:1;
          min-width:0;
        }

        .mc-activity-card-title {
          display:block;
          font-size:11px;
          font-weight:800;
          overflow:hidden;
          text-overflow:ellipsis;
          white-space:nowrap;
        }

        .mc-activity-meta {
          display:flex;
          align-items:center;
          gap:5px;
          margin-top:5px;
          color:#aaa2c6;
          font-size:9px;
        }

        .mc-activity-amount {
          font-size:11px;
          font-weight:900;
          white-space:nowrap;
        }

        .mc-activity-amount.credit {
          color:#62e2ad;
        }

        .mc-activity-amount.debit {
          color:#ff9bb2;
        }

        .mc-activity-status {
          display:inline-block;
          margin-top:5px;
          padding:3px 6px;
          border-radius:5px;
          font-size:8px;
          font-weight:850;
          text-transform:uppercase;
        }

        .mc-activity-status.success {
          background:#123b32;
          color:#65e3b0;
        }

        .mc-activity-status.failed {
          background:#482532;
          color:#ff9bb2;
        }

        .mc-activity-status.pending {
          background:#3d3154;
          color:#d4bdff;
        }

        .mc-activity-empty {
          text-align:center;
          padding:24px 10px;
          color:#fff;
        }

        .mc-activity-empty p {
          font-size:10px;
          color:#aaa2c6;
        }

        .mc-bottom-nav {
          position:fixed;
          z-index:20;
          bottom:0;
          left:0;
          right:0;
          display:flex;
          justify-content:space-around;
          padding:9px 5px calc(9px + env(safe-area-inset-bottom));
          border-top:1px solid #ffffff18;
          background:#100c1d;
        }

        .mc-bottom-nav>a {
          min-width:50px;
          display:flex;
          flex-direction:column;
          align-items:center;
          gap:4px;
          color:#9e91b5;
          text-decoration:none;
        }

        .mc-bottom-nav>a.selected {
          color:#c69bff;
        }

        .mc-bottom-nav small {
          font-size:8px;
          font-weight:800;
          letter-spacing:.4px;
        }

        .mc-nav-center span {
          width:34px;
          height:34px;
          display:grid;
          place-items:center;
          border-radius:50%;
          background:#8c42e9;
          color:white;
          font-weight:950;
        }

        .mc-welcome-toast {
          position:fixed;
          z-index:1000;
          left:50%;
          top:18px;
          transform:translateX(-50%);
          width:min(92%,390px);
          padding:13px 15px;
          display:flex;
          align-items:center;
          gap:11px;
          border:1px solid #45e99b;
          border-radius:14px;
          background:#073222;
          color:#fff;
          box-shadow:0 0 24px #28d88966;
        }

        .mc-welcome-toast .check {
          width:35px;
          height:35px;
          display:grid;
          place-items:center;
          flex-shrink:0;
          border-radius:50%;
          background:#2cdb88;
          color:#06351f;
        }

        .mc-welcome-toast b {
          display:block;
          font-size:14px;
          font-weight:950;
        }

        .mc-welcome-toast small {
          display:block;
          margin-top:3px;
          color:#b8f4d4;
          font-size:10px;
        }

        .mc-dashboard.is-light {
          background:#f5f5fa;
          color:#171522;
        }

        .mc-dashboard.is-light .mc-dash-hero {
          background:linear-gradient(145deg,#eee8ff,#d9ccff 55%,#c7b4ff);
        }

        .mc-dashboard.is-light .mc-user strong {
          color:#211936;
        }

        .mc-dashboard.is-light .mc-service-panel,
        .mc-dashboard.is-light .mc-activity {
          background:#fff;
          border-color:#e5e1ed;
          color:#211d2c;
        }

        .mc-dashboard.is-light .mc-service-tile,
        .mc-dashboard.is-light .mc-activity-card {
          color:#262033;
          background:#faf9fd;
        }

        .mc-dashboard.is-light .mc-bottom-nav {
          background:#fff;
          border-color:#e1dce9;
        }

        .mc-dashboard.is-light .mc-bottom-nav>a {
          color:#777181;
        }

        @media(max-width:390px) {
          .mc-service-panel {
            gap:7px;
            padding:9px;
          }

          .mc-service-tile {
            min-height:100px;
          }

          .mc-balance-row h1 {
            font-size:23px;
          }

          .mc-activity {
            padding:12px;
          }
        }
      `}</style>

      {welcomeVisible && (
        <div className="mc-welcome-toast" role="status">
          <span className="check">
            <CheckCircle2 size={22} />
          </span>
          <div>
            <b>Welcome back!</b>
            <small>You are signed in to MOSCAT.</small>
          </div>
        </div>
      )}

      <section className="mc-dash-hero">
        <header className="mc-dash-header">
          <div className="mc-user">
            <img
              className="mc-avatar"
              src={moscatAvatar(name)}
              alt="MOSCAT avatar"
            />

            <div>
              <small>GOOD DAY</small>
              <strong>@{firstName}</strong>
            </div>
          </div>

          <div className="mc-head-actions">
            <button
              type="button"
              className="mc-theme-toggle"
              onClick={() => setLightMode(value => !value)}
              aria-label="Toggle theme"
            >
              {lightMode ? <Moon size={19} /> : <Sun size={19} />}
            </button>

            <Link to="/dashboard/notifications" aria-label="Notifications">
              <Bell size={20} />
              {unread > 0 && (
                <span className="mc-bell-count">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>

            <Link to="/dashboard/support" aria-label="Support">
              <Headset size={20} />
            </Link>
          </div>
        </header>

        <button
          type="button"
          className="mc-account-pill"
          onClick={copyAccount}
        >
          <span>OPay / PalmPay</span>
          <i />
          <strong>9030108446</strong>
          <Copy size={17} />
          {copied && <small>Copied!</small>}
        </button>

        <div className="mc-balance-row">
          <div>
            <span>Available Balance</span>
            <h1>{loading ? "Loading..." : money(balance)}</h1>
            <small>Verified wallet balance</small>
          </div>

          <Link to="/dashboard/wallet" className="mc-fund-btn">
            <Wallet size={18} />
            Fund Wallet
          </Link>
        </div>
      </section>

      <main className="mc-dash-content">
        <section className="mc-dashboard-advert">
          <AdSlider />
        </section>

        <section className="mc-service-panel">
          {SERVICES.map(({ name: title, icon: Icon, path, color, direct, soon }) => {
            const slug = path.split("/").pop();

            const enabled = direct
              ? true
              : !accessLoading && isEnabled(slug);

            const unavailable = !direct && !accessLoading && !enabled;

            return (
              <Link
                key={slug}
                to={enabled ? path : "#"}
                aria-disabled={!enabled}
                onClick={event => {
                  if (!enabled) event.preventDefault();
                }}
                className={
                  "mc-service-tile " +
                  (!enabled ? "mc-service-disabled " : "") +
                  (soon ? "mc-service-soon" : "")
                }
              >
                <span
                  className="mc-service-icon"
                  style={{ background: color }}
                >
                  {enabled ? <Icon /> : <Lock />}
                </span>

                <strong>{title}</strong>

                {accessLoading && !direct && (
                  <small>Checking access</small>
                )}

                {unavailable && (
                  <small>Unavailable</small>
                )}

                {soon && enabled && (
                  <small>Coming soon</small>
                )}
              </Link>
            );
          })}
        </section>

        <section className="mc-activity">
          <div className="mc-activity-heading">
            <div>
              <h2>RECENT ACTIVITY</h2>
              <p>Your latest wallet and service transactions</p>
            </div>

            <div className="mc-activity-tools">
              <button
                type="button"
                className="mc-activity-refresh"
                onClick={refreshActivity}
                disabled={refreshing}
                aria-label="Refresh activity"
              >
                <RefreshCw size={14} />
              </button>

              <Link to="/dashboard/transactions">
                VIEW ALL
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="mc-activity-empty">
              <p>Loading your activity...</p>
            </div>
          ) : activity.length === 0 ? (
            <div className="mc-activity-empty">
              <History size={25} />
              <b>No recent activity</b>
              <p>
                Your deposits, purchases, deductions and refunds
                will appear here.
              </p>
            </div>
          ) : (
            <div className="mc-activity-list">
              {activity.map(item => {
                const walletItem = item.kind === "wallet";
                const credit = walletItem && isCredit(item.type);

                const Icon = walletItem
                  ? credit
                    ? ArrowDownLeft
                    : ArrowUpRight
                  : Receipt;

                return (
                  <article
                    className="mc-activity-card"
                    key={`${item.kind}-${item.id}`}
                  >
                    <span
                      className={
                        "mc-activity-icon " +
                        (credit ? "credit" : walletItem ? "debit" : "")
                      }
                    >
                      <Icon size={18} />
                    </span>

                    <div className="mc-activity-info">
                      <b className="mc-activity-card-title">
                        {item.description ||
                          item.service ||
                          (credit ? "Wallet credit" : "Wallet transaction")}
                      </b>

                      <div className="mc-activity-meta">
                        <Clock size={10} />
                        {formatDate(item.created_at)}
                        {" · "}
                        {walletItem ? "Wallet" : "Service"}
                      </div>

                      <span
                        className={
                          "mc-activity-status " + getStatus(item.status)
                        }
                      >
                        {item.status || "Recorded"}
                      </span>
                    </div>

                    <strong
                      className={
                        "mc-activity-amount " +
                        (credit ? "credit" : walletItem ? "debit" : "")
                      }
                    >
                      {walletItem ? (credit ? "+" : "−") : ""}
                      {money(item.amount)}
                    </strong>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <nav className="mc-bottom-nav">
        <Link to="/dashboard" className="selected">
          <LayoutGrid size={19} />
          <small>HOME</small>
        </Link>

        <Link to="/dashboard/transactions">
          <History size={19} />
          <small>HISTORY</small>
        </Link>

        <Link to="/services" className="mc-nav-center">
          <span>M</span>
        </Link>

        <Link to="/dashboard/otp-orders">
          <ShoppingCart size={19} />
          <small>ORDERS</small>
        </Link>

        <Link to="/dashboard/profile">
          <Settings size={19} />
          <small>SETTINGS</small>
        </Link>
      </nav>
    </div>
  );
}
