import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabase";
import "./AdminDashboardNew.css";

const money = value =>
  "₦" + Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const date = value =>
  value
    ? new Date(value).toLocaleString("en-NG", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      })
    : "—";

const navigation = [
  ["Overview", "/admin", "◫"],
  ["Customers", "/admin/users", "♙"],
  ["Transactions", "/admin/transactions", "⇄"],
  ["Services & Pricing", "/admin/services", "▦"],
  ["Manual Deposits", "/admin/manual-deposits", "₦"],
  ["Settings", "/admin/settings", "⚙"]
];

export default function AdminDashboard() {
  const location = useLocation();

  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [activity, setActivity] = useState([]);
  const [promos, setPromos] = useState([]);

  const [stats, setStats] = useState({
    customers: 0,
    walletBalance: 0,
    successfulCredits: 0,
    transactions: 0,
    bills: 0,
    otpOrders: 0,
    pendingDeposits: 0
  });

  const [form, setForm] = useState({
    code: "",
    description: "",
    limit: "",
    expiry: "",
    bonus: "0",
    minimum: "0"
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setMessage("");

    try {
      const results = await Promise.all([
        supabase.auth.getUser(),

        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true }),

        supabase
          .from("wallets")
          .select("balance"),

        supabase
          .from("wallet_transactions")
          .select(
            "id,user_id,type,amount,status,reference,created_at"
          )
          .order("created_at", { ascending: false })
          .limit(100),

        supabase
          .from("bill_orders")
          .select("id")
          .order("created_at", { ascending: false })
          .limit(100),

        supabase
          .from("otp_orders")
          .select("id")
          .order("created_at", { ascending: false })
          .limit(100),

        supabase
          .from("manual_wallet_deposits")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending"),

        supabase
          .from("promo_codes")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(15)
      ]);

      const [
        authResult,
        customerResult,
        walletResult,
        transactionResult,
        billResult,
        otpResult,
        depositResult,
        promoResult
      ] = results;

      if (authResult.error) throw authResult.error;

      const currentAdmin = authResult.data?.user;
      setAdmin(currentAdmin || null);

      const failedQuery = results.slice(1).find(item => item.error);

      if (failedQuery) {
        setMessage(
          "Some dashboard information could not load: " +
          failedQuery.error.message
        );
      }

      const transactions = transactionResult.data || [];
      const wallets = walletResult.data || [];
      const bills = billResult.data || [];
      const otpOrders = otpResult.data || [];
      const promoRows = promoResult.data || [];

      const credits = transactions
        .filter(
          item =>
            item.type === "credit" &&
            item.status === "successful"
        )
        .reduce(
          (total, item) => total + Number(item.amount || 0),
          0
        );

      setStats({
        customers: customerResult.count || 0,

        walletBalance: wallets.reduce(
          (total, item) =>
            total + Number(item.balance || 0),
          0
        ),

        successfulCredits: credits,
        transactions: transactions.length,
        bills: bills.length,
        otpOrders: otpOrders.length,
        pendingDeposits: depositResult.count || 0
      });

      const customerIds = [
        ...new Set(
          transactions
            .map(item => item.user_id)
            .filter(Boolean)
        )
      ];

      let customerProfiles = [];

      if (customerIds.length) {
        const profileResult = await supabase
          .from("profiles")
          .select("id,full_name,username")
          .in("id", customerIds);

        if (profileResult.error) {
          console.warn(
            "Could not load transaction customer names:",
            profileResult.error.message
          );
        } else {
          customerProfiles = profileResult.data || [];
        }
      }

      const profileMap = Object.fromEntries(
        customerProfiles.map(profile => [
          profile.id,
          profile
        ])
      );

      setActivity(
        transactions.slice(0, 10).map(item => ({
          ...item,
          customer:
            profileMap[item.user_id]?.full_name ||
            profileMap[item.user_id]?.username ||
            "MOSCAT customer"
        }))
      );

      setPromos(promoRows);
    } catch (error) {
      setMessage(
        error.message || "Unable to load the admin dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function createPromo(event) {
    event.preventDefault();

    if (!admin?.id) {
      setMessage("Your administrator session could not be verified.");
      return;
    }

    const code = form.code.trim().toUpperCase();

    if (!code) {
      setMessage("Enter a promo code.");
      return;
    }

    if (form.limit && Number(form.limit) < 1) {
      setMessage("Maximum redemptions must be at least 1.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const payload = {
        code,
        description: form.description.trim() || null,
        is_active: true,
        max_redemptions: form.limit
          ? Number(form.limit)
          : null,
        expires_at: form.expiry
          ? new Date(form.expiry).toISOString()
          : null,
        signup_bonus_amount: Number(form.bonus || 0),
        minimum_funding_amount: Number(form.minimum || 0),
        created_by: admin.id
      };

      const { error } = await supabase
        .from("promo_codes")
        .insert(payload);

      if (error) throw error;

      setForm({
        code: "",
        description: "",
        limit: "",
        expiry: "",
        bonus: "0",
        minimum: "0"
      });

      setMessage("Promo campaign created successfully.");
      await loadDashboard();
    } catch (error) {
      setMessage(
        error.message || "Could not create the promo campaign."
      );
    } finally {
      setSaving(false);
    }
  }

  async function togglePromo(promo) {
    const { error } = await supabase
      .from("promo_codes")
      .update({ is_active: !promo.is_active })
      .eq("id", promo.id);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage(
      promo.is_active
        ? "Promo campaign deactivated."
        : "Promo campaign activated."
    );

    await loadDashboard();
  }

  async function signOutAdmin() {
    await supabase.auth.signOut();
    window.location.href = "/admin/login";
  }

  return (
    <div className="ma-new-shell">
      <aside className="ma-new-sidebar">
        <Link to="/admin" className="ma-new-brand">
          <span className="ma-new-logo">M</span>
          <span>
            MOSCAT
            <small>FINANCIAL CONTROL</small>
          </span>
        </Link>

        <div className="ma-new-nav-label">WORKSPACE</div>

        <nav className="ma-new-nav">
          {navigation.map(([label, path, symbol]) => (
            <Link
              key={path}
              to={path}
              className={
                "ma-new-nav-link " +
                (location.pathname === path ? "active" : "")
              }
            >
              <span>{symbol}</span>
              {label}

              {path === "/admin/manual-deposits" &&
                stats.pendingDeposits > 0 && (
                  <em>{stats.pendingDeposits}</em>
                )}
            </Link>
          ))}
        </nav>

        <div className="ma-new-sidebar-bottom">
          <div className="ma-new-avatar">
            {(admin?.email || "A").charAt(0).toUpperCase()}
          </div>

          <div className="ma-new-admin-info">
            <b>Administrator</b>
            <small>{admin?.email || "Admin account"}</small>
          </div>

          <button
            type="button"
            title="Sign out"
            onClick={signOutAdmin}
          >
            ↗
          </button>
        </div>
      </aside>

      <main className="ma-new-main">
        <header className="ma-new-header">
          <div>
            <span>CONTROL CENTRE / OVERVIEW</span>
            <h1>Dashboard</h1>
            <p>Manage your MOSCAT financial operations.</p>
          </div>

          <div className="ma-new-header-actions">
            <span className="ma-new-live">
              <i /> ADMIN WORKSPACE
            </span>

            <button
              type="button"
              onClick={loadDashboard}
              disabled={loading}
            >
              {loading ? "Refreshing…" : "↻ Refresh"}
            </button>
          </div>
        </header>

        <nav className="ma-new-mobile-nav">
          {navigation.map(([label, path]) => (
            <Link key={path} to={path}>
              {label}
              {path === "/admin/manual-deposits" &&
                stats.pendingDeposits > 0
                ? ` (${stats.pendingDeposits})`
                : ""}
            </Link>
          ))}
        </nav>

        <section className="ma-new-welcome">
          <div>
            <span>BUSINESS OVERVIEW</span>
            <h2>Welcome back, Admin.</h2>
            <p>
              Monitor customer activity, payments, services and
              platform performance from one secure workspace.
            </p>

            <div className="ma-new-welcome-buttons">
              <Link to="/admin/manual-deposits">
                Review deposits
                {stats.pendingDeposits > 0
                  ? ` (${stats.pendingDeposits})`
                  : " →"}
              </Link>

              <Link to="/admin/transactions">
                View transactions →
              </Link>
            </div>
          </div>

          <div className="ma-new-date">
            <b>
              {new Date().toLocaleDateString("en-NG", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
              })}
            </b>
            <small>Administrator workspace</small>
          </div>
        </section>

        {message && (
          <div className="ma-new-notice" role="status">
            {message}
          </div>
        )}

        <section className="ma-new-stats">
          <article className="ma-new-stat">
            <div><span>REGISTERED CUSTOMERS</span><i>♙</i></div>
            <strong>
              {loading ? "—" : stats.customers.toLocaleString()}
            </strong>
            <small>Customer profiles</small>
            <Link to="/admin/users">Manage customers →</Link>
          </article>

          <article className="ma-new-stat">
            <div><span>WALLET LIABILITY</span><i>₦</i></div>
            <strong>
              {loading ? "—" : money(stats.walletBalance)}
            </strong>
            <small>Combined customer wallet balances</small>
            <small className="ma-new-muted">NGN · Current balances</small>
          </article>

          <article className="ma-new-stat">
            <div><span>SUCCESSFUL CREDITS</span><i>↗</i></div>
            <strong>
              {loading ? "—" : money(stats.successfulCredits)}
            </strong>
            <small>Successful credits in latest 100 records</small>
            <Link to="/admin/transactions">Open ledger →</Link>
          </article>

          <article className="ma-new-stat ma-new-warning">
            <div><span>PENDING MANUAL DEPOSITS</span><i>◷</i></div>
            <strong>
              {loading ? "—" : stats.pendingDeposits}
            </strong>
            <small>Awaiting administrator review</small>
            <Link to="/admin/manual-deposits">Review deposits →</Link>
          </article>

          <article className="ma-new-stat">
            <div><span>WALLET TRANSACTIONS</span><i>⇄</i></div>
            <strong>
              {loading ? "—" : stats.transactions}
            </strong>
            <small>Latest 100 ledger records loaded</small>
            <Link to="/admin/transactions">View activity →</Link>
          </article>

          <article className="ma-new-stat">
            <div><span>BILL ORDERS</span><i>▤</i></div>
            <strong>{loading ? "—" : stats.bills}</strong>
            <small>Latest 100 bill orders loaded</small>
            <Link to="/admin/transactions">View orders →</Link>
          </article>

          <article className="ma-new-stat">
            <div><span>OTP ORDERS</span><i>⌁</i></div>
            <strong>{loading ? "—" : stats.otpOrders}</strong>
            <small>Latest 100 OTP orders loaded</small>
            <Link to="/admin/transactions">View orders →</Link>
          </article>

          <article className="ma-new-stat">
            <div><span>ACTIVE PROMO CAMPAIGNS</span><i>✦</i></div>
            <strong>
              {loading
                ? "—"
                : promos.filter(item => item.is_active).length}
            </strong>
            <small>Currently active promo codes</small>
            <a href="#ma-new-promos">Manage campaigns ↓</a>
          </article>
        </section>

        <section className="ma-new-content-grid">
          <div className="ma-new-panel">
            <div className="ma-new-panel-heading">
              <div>
                <span>FINANCIAL ACTIVITY</span>
                <h3>Recent wallet transactions</h3>
              </div>
              <Link to="/admin/transactions">Full ledger →</Link>
            </div>

            {loading ? (
              <p className="ma-new-empty">Loading transactions…</p>
            ) : activity.length === 0 ? (
              <p className="ma-new-empty">
                No wallet transactions recorded yet.
              </p>
            ) : (
              <div className="ma-new-table-wrap">
                <table className="ma-new-table">
                  <thead>
                    <tr>
                      <th>CUSTOMER</th>
                      <th>TYPE</th>
                      <th>AMOUNT</th>
                      <th>STATUS</th>
                      <th>DATE</th>
                    </tr>
                  </thead>

                  <tbody>
                    {activity.map(item => (
                      <tr key={item.id}>
                        <td>
                          <b>{item.customer}</b>
                          <small>{item.reference || "No reference"}</small>
                        </td>
                        <td>{item.type || "—"}</td>
                        <td className="ma-new-amount">
                          {money(item.amount)}
                        </td>
                        <td>
                          <span
                            className={
                              "ma-new-status " +
                              String(item.status || "pending").toLowerCase()
                            }
                          >
                            {item.status || "Pending"}
                          </span>
                        </td>
                        <td>{date(item.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="ma-new-panel">
            <div className="ma-new-panel-heading">
              <div>
                <span>OPERATIONS</span>
                <h3>Quick management</h3>
              </div>
            </div>

            <Link to="/admin/manual-deposits" className="ma-new-action">
              <i>₦</i>
              <span>
                <b>Manual deposits</b>
                <small>Review receipts and approve funding</small>
              </span>
              <strong>→</strong>
            </Link>

            <Link to="/admin/users" className="ma-new-action">
              <i>♙</i>
              <span>
                <b>Customer management</b>
                <small>Review registered accounts</small>
              </span>
              <strong>→</strong>
            </Link>

            <Link to="/admin/transactions" className="ma-new-action">
              <i>⇄</i>
              <span>
                <b>Financial records</b>
                <small>Inspect credits and debits</small>
              </span>
              <strong>→</strong>
            </Link>

            <Link to="/admin/services" className="ma-new-action">
              <i>▦</i>
              <span>
                <b>Services & pricing</b>
                <small>Manage provider prices and margins</small>
              </span>
              <strong>→</strong>
            </Link>

            <Link to="/admin/settings" className="ma-new-action">
              <i>⚙</i>
              <span>
                <b>Platform settings</b>
                <small>Configure platform operations</small>
              </span>
              <strong>→</strong>
            </Link>
          </div>
        </section>

        <section className="ma-new-panel ma-new-promo-panel" id="ma-new-promos">
          <div className="ma-new-panel-heading">
            <div>
              <span>GROWTH & REWARDS</span>
              <h3>Referral and promo campaigns</h3>
            </div>
            <small className="ma-new-muted">
              Campaign settings
            </small>
          </div>

          <form className="ma-new-promo-form" onSubmit={createPromo}>
            <input
              required
              minLength={3}
              maxLength={32}
              placeholder="PROMO CODE"
              value={form.code}
              onChange={event =>
                setForm({
                  ...form,
                  code: event.target.value.toUpperCase()
                })
              }
            />

            <input
              placeholder="Campaign description"
              value={form.description}
              onChange={event =>
                setForm({
                  ...form,
                  description: event.target.value
                })
              }
            />

            <input
              type="number"
              min="1"
              placeholder="Maximum users"
              value={form.limit}
              onChange={event =>
                setForm({
                  ...form,
                  limit: event.target.value
                })
              }
            />

            <input
              type="datetime-local"
              aria-label="Campaign expiry"
              value={form.expiry}
              onChange={event =>
                setForm({
                  ...form,
                  expiry: event.target.value
                })
              }
            />

            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Signup bonus ₦"
              value={form.bonus}
              onChange={event =>
                setForm({
                  ...form,
                  bonus: event.target.value
                })
              }
            />

            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Minimum funding ₦"
              value={form.minimum}
              onChange={event =>
                setForm({
                  ...form,
                  minimum: event.target.value
                })
              }
            />

            <button type="submit" disabled={saving}>
              {saving ? "Saving campaign…" : "＋ Create campaign"}
            </button>
          </form>

          <div className="ma-new-promo-list">
            {promos.map(promo => (
              <div className="ma-new-promo-row" key={promo.id}>
                <div>
                  <b>{promo.code}</b>
                  <small>
                    {promo.description || "MOSCAT promotion"} ·{" "}
                    {promo.redemption_count || 0}
                    {promo.max_redemptions
                      ? ` / ${promo.max_redemptions}`
                      : ""}{" "}
                    redemptions · {money(promo.signup_bonus_amount)} bonus
                  </small>
                </div>

                <span
                  className={
                    "ma-new-status " +
                    (promo.is_active ? "successful" : "failed")
                  }
                >
                  {promo.is_active ? "ACTIVE" : "INACTIVE"}
                </span>

                <button
                  type="button"
                  onClick={() => togglePromo(promo)}
                >
                  {promo.is_active ? "Deactivate" : "Activate"}
                </button>
              </div>
            ))}

            {!promos.length && !loading && (
              <p className="ma-new-empty">
                No promo campaigns found.
              </p>
            )}
          </div>
        </section>

        <footer className="ma-new-footer">
          <span>MOSCAT FINANCIAL TECHNOLOGY</span>
          <span>ADMIN CONSOLE · SECURE ACCESS</span>
        </footer>
      </main>
    </div>
  );
}
