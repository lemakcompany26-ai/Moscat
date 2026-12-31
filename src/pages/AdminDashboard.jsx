
import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { adminSupabase as supabase } from "../lib/adminSupabase";

import "./AdminDashboardNew.css";

const ADMIN_EMAIL = "developer.mosco.dev@gmail.com";

const money = value =>
  "₦" +
  Number(value || 0).toLocaleString("en-NG", {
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
  ["Support Inbox", "/admin/support", "✉"],
  ["Reviews", "/admin/reviews", "★"],
  ["Affiliate Applications", "/admin/affiliates", "♧"],
  ["Settings", "/admin/settings", "⚙"]
];

function isAdministrator(user) {
  return (
    user?.email?.toLowerCase() === ADMIN_EMAIL &&
    user?.app_metadata?.role === "admin"
  );
}

function friendlyError(error) {
  const message = String(error?.message || "").toLowerCase();

  if (
    message.includes("permission denied") ||
    message.includes("row-level security")
  ) {
    return "Administrator access could not be verified for some dashboard information.";
  }

  if (
    message.includes("network") ||
    message.includes("fetch")
  ) {
    return "Unable to connect to MOSCAT. Check your internet connection and try again.";
  }

  return error?.message || "Unable to load the administrator dashboard.";
}

export default function AdminDashboard() {
  const location = useLocation();

  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [activity, setActivity] = useState([]);
  const [promos, setPromos] = useState([]);
  const [reviewCount, setReviewCount] = useState(0);
  const [supportCount, setSupportCount] = useState(0);
  const [affiliateCount, setAffiliateCount] = useState(0);

  const [stats, setStats] = useState({
    customers: 0,
    walletBalance: 0,
    successfulCredits: 0,
    transactions: 0,
    bills: 0,
    otpOrders: 0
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
      const auth = await adminSupabase.auth.getUser();

      if (auth.error) throw auth.error;

      const currentAdmin = auth.data?.user;

      if (!isAdministrator(currentAdmin)) {
        setAdmin(null);
        setMessage(
          "Administrator access is required. Please sign in again."
        );
        setLoading(false);
        return;
      }

      setAdmin(currentAdmin);

      const results = await Promise.all([
        adminSupabase
          .from("profiles")
          .select("id", { count: "exact", head: true }),

        adminSupabase
          .from("wallets")
          .select("balance"),

        adminSupabase
          .from("wallet_transactions")
          .select("id,user_id,type,amount,status,reference,created_at")
          .order("created_at", { ascending: false })
          .limit(100),

        adminSupabase
          .from("bill_orders")
          .select("id")
          .order("created_at", { ascending: false })
          .limit(100),

        adminSupabase
          .from("otp_orders")
          .select("id")
          .order("created_at", { ascending: false })
          .limit(100),

        adminSupabase
          .from("promo_codes")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(15),

        adminSupabase
          .from("reviews")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending"),

        adminSupabase
          .from("moscat_support_messages")
          .select("id", { count: "exact", head: true })
          .eq("sender_role", "user")
          .eq("status", "escalated_to_admin"),

        adminSupabase
          .from("affiliate_applications")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending")
      ]);

      const [
        customers,
        wallets,
        tx,
        bills,
        otp,
        promoRows,
        reviews,
        support,
        affiliates
      ] = results;

      const failed = results.find(result => result.error);

      if (failed) {
        throw failed.error;
      }

      const transactions = tx.data || [];
      const walletRows = wallets.data || [];
      const promoData = promoRows.data || [];

      setReviewCount(reviews.count || 0);
      setSupportCount(support.count || 0);
      setAffiliateCount(affiliates.count || 0);

      setStats({
        customers: customers.count || 0,

        walletBalance: walletRows.reduce(
          (total, item) =>
            total + Number(item.balance || 0),
          0
        ),

        successfulCredits: transactions
          .filter(item =>
            item.type === "credit" &&
            item.status === "successful"
          )
          .reduce(
            (total, item) =>
              total + Number(item.amount || 0),
            0
          ),

        transactions: transactions.length,
        bills: bills.data?.length || 0,
        otpOrders: otp.data?.length || 0
      });

      const ids = [
        ...new Set(
          transactions
            .map(item => item.user_id)
            .filter(Boolean)
        )
      ];

      let profiles = [];

      if (ids.length) {
        const profileResult = await adminSupabase
          .from("profiles")
          .select("id,full_name,username")
          .in("id", ids);

        if (!profileResult.error) {
          profiles = profileResult.data || [];
        }
      }

      const profileMap = Object.fromEntries(
        profiles.map(item => [item.id, item])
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

      setPromos(promoData);

    } catch (error) {
      console.error("[MOSCAT ADMIN DASHBOARD]", error);
      setMessage(friendlyError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const run = async () => {
      if (!active) return;
      await loadDashboard();
    };

    run();

    return () => {
      active = false;
    };
  }, [loadDashboard]);

  useEffect(() => {
    let active = true;

    const channel = adminSupabase
      .channel("moscat-admin-dashboard-support-count")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "moscat_support_messages"
        },
        () => {
          if (active) loadDashboard();
        }
      )
      .subscribe();

    return () => {
      active = false;
      adminSupabase.removeChannel(channel);
    };
  }, [loadDashboard]);

  async function createPromo(event) {
    event.preventDefault();

    if (!isAdministrator(admin)) {
      setMessage("Administrator access is required.");
      return;
    }

    const code = form.code.trim().toUpperCase();

    if (!code) {
      setMessage("Enter a promo code.");
      return;
    }

    if (
      form.limit &&
      (!Number.isInteger(Number(form.limit)) ||
        Number(form.limit) < 1)
    ) {
      setMessage("Enter a valid maximum user limit.");
      return;
    }

    if (
      Number(form.bonus) < 0 ||
      Number(form.minimum) < 0
    ) {
      setMessage("Promo amounts cannot be negative.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const { error } = await adminSupabase
        .from("promo_codes")
        .insert({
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
        });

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
      console.error("[MOSCAT PROMO CREATE]", error);
      setMessage(friendlyError(error));
    } finally {
      setSaving(false);
    }
  }

  async function togglePromo(promo) {
    if (!isAdministrator(admin)) {
      setMessage("Administrator access is required.");
      return;
    }

    try {
      const { error } = await adminSupabase
        .from("promo_codes")
        .update({
          is_active: !promo.is_active
        })
        .eq("id", promo.id);

      if (error) throw error;

      setMessage(
        promo.is_active
          ? "Promo campaign deactivated."
          : "Promo campaign activated."
      );

      await loadDashboard();

    } catch (error) {
      console.error("[MOSCAT PROMO UPDATE]", error);
      setMessage(friendlyError(error));
    }
  }

  async function signOutAdmin() {
    try {
      await adminSupabase.auth.signOut();
    } finally {
      window.location.replace("/admin/login");
    }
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

        <div className="ma-new-nav-label">
          WORKSPACE
        </div>

        <nav className="ma-new-nav">
          {navigation.map(([label, path, symbol]) => (
            <Link
              key={path}
              to={path}
              className={
                "ma-new-nav-link " +
                (
                  location.pathname === path
                    ? "active"
                    : ""
                )
              }
            >
              <span>{symbol}</span>
              {label}

              {path === "/admin/reviews" &&
                reviewCount > 0 && (
                  <em>{reviewCount}</em>
                )}

              {path === "/admin/support" &&
                supportCount > 0 && (
                  <em>{supportCount}</em>
                )}

              {path === "/admin/affiliates" &&
                affiliateCount > 0 && (
                  <em>{affiliateCount}</em>
                )}
            </Link>
          ))}
        </nav>

        <div className="ma-new-sidebar-bottom">
          <div className="ma-new-avatar">
            {(admin?.email || "A")
              .charAt(0)
              .toUpperCase()}
          </div>

          <div className="ma-new-admin-info">
            <b>Administrator</b>
            <small>
              {admin?.email || "Admin account"}
            </small>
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
            <p>
              Manage your MOSCAT financial operations.
            </p>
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

              {path === "/admin/support" &&
              supportCount > 0
                ? ` (${supportCount})`
                : ""}

              {path === "/admin/affiliates" &&
              affiliateCount > 0
                ? ` (${affiliateCount})`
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
              <Link to="/admin/transactions">
                View transactions →
              </Link>

              <Link to="/admin/reviews">
                Manage reviews →
              </Link>

              <Link to="/admin/support">
                Support Inbox
                {supportCount > 0
                  ? ` (${supportCount} waiting)`
                  : " →"}
              </Link>

              <Link to="/admin/affiliates">
                Affiliate Applications
                {affiliateCount > 0
                  ? ` (${affiliateCount} pending)`
                  : " →"}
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
          {[
            [
              "REGISTERED CUSTOMERS",
              loading
                ? "—"
                : stats.customers.toLocaleString(),
              "Customer profiles",
              "/admin/users",
              "Manage customers →"
            ],
            [
              "WALLET LIABILITY",
              loading ? "—" : money(stats.walletBalance),
              "Combined customer wallet balances",
              null,
              "NGN · Current balances"
            ],
            [
              "SUCCESSFUL CREDITS",
              loading ? "—" : money(stats.successfulCredits),
              "Successful credits in latest 100 records",
              "/admin/transactions",
              "Open ledger →"
            ],
            [
              "WALLET TRANSACTIONS",
              loading ? "—" : stats.transactions,
              "Latest 100 ledger records loaded",
              "/admin/transactions",
              "View activity →"
            ],
            [
              "BILL ORDERS",
              loading ? "—" : stats.bills,
              "Latest 100 bill orders loaded",
              "/admin/transactions",
              "View orders →"
            ],
            [
              "OTP ORDERS",
              loading ? "—" : stats.otpOrders,
              "Latest 100 OTP orders loaded",
              "/admin/transactions",
              "View orders →"
            ],
            [
              "PENDING REVIEWS",
              loading ? "—" : reviewCount,
              "Awaiting review approval",
              "/admin/reviews",
              "Moderate reviews →"
            ],
            [
              "PENDING AFFILIATES",
              loading ? "—" : affiliateCount,
              "Affiliate applications awaiting review",
              "/admin/affiliates",
              "Review applications →"
            ]
          ].map(([label, value, desc, path, action]) => (
            <article
              className="ma-new-stat"
              key={label}
            >
              <div>
                <span>{label}</span>
                <i>✦</i>
              </div>

              <strong>{value}</strong>
              <small>{desc}</small>

              {path ? (
                <Link to={path}>{action}</Link>
              ) : (
                <small className="ma-new-muted">
                  {action}
                </small>
              )}
            </article>
          ))}
        </section>

        <section className="ma-new-panel ma-new-support-panel">
          <div className="ma-new-panel-heading">
            <div>
              <span>CUSTOMER CARE</span>
              <h3>MOSCAT Support Inbox</h3>
            </div>

            <Link to="/admin/support">
              Open support inbox →
            </Link>
          </div>

          <div className="ma-new-support-summary">
            <div>
              <strong>
                {loading ? "—" : supportCount}
              </strong>
              <span>
                Messages waiting for human support
              </span>
            </div>

            <p>
              Review conversations escalated by MOSCAT AI,
              respond to customers and close resolved support requests.
            </p>

            <Link to="/admin/support">
              <span>✉</span>
              Manage customer support
              <b>→</b>
            </Link>
          </div>
        </section>

        <section className="ma-new-content-grid">
          <div className="ma-new-panel">
            <div className="ma-new-panel-heading">
              <div>
                <span>FINANCIAL ACTIVITY</span>
                <h3>Recent wallet transactions</h3>
              </div>

              <Link to="/admin/transactions">
                Full ledger →
              </Link>
            </div>

            {loading ? (
              <p className="ma-new-empty">
                Loading transactions…
              </p>
            ) : !activity.length ? (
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
                          <small>
                            {item.reference || "No reference"}
                          </small>
                        </td>

                        <td>{item.type || "—"}</td>

                        <td className="ma-new-amount">
                          {money(item.amount)}
                        </td>

                        <td>
                          <span
                            className={
                              "ma-new-status " +
                              String(
                                item.status || "pending"
                              ).toLowerCase()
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

            {[
              [
                "/admin/users",
                "♙",
                "Customer management",
                "Review registered accounts"
              ],
              [
                "/admin/transactions",
                "⇄",
                "Financial records",
                "Inspect credits and debits"
              ],
              [
                "/admin/services",
                "▦",
                "Services & pricing",
                "Manage service prices and margins"
              ],
              [
                "/admin/support",
                "✉",
                "Support Inbox",
                supportCount
                  ? `${supportCount} messages waiting for human support`
                  : "View customer conversations and replies"
              ],
              [
                "/admin/reviews",
                "★",
                "Customer reviews",
                "Create, approve, reject and verify reviews"
              ],
              [
                "/admin/affiliates",
                "♧",
                "Affiliate applications",
                affiliateCount
                  ? `${affiliateCount} applications waiting for review`
                  : "Review and approve affiliate applications"
              ],
              [
                "/admin/settings",
                "⚙",
                "Platform settings",
                "Configure platform operations"
              ]
            ].map(([path, icon, title, desc]) => (
              <Link
                to={path}
                className="ma-new-action"
                key={path}
              >
                <i>{icon}</i>

                <span>
                  <b>{title}</b>
                  <small>{desc}</small>
                </span>

                <strong>
                  {path === "/admin/support" &&
                  supportCount > 0
                    ? supportCount
                    : path === "/admin/affiliates" &&
                      affiliateCount > 0
                    ? affiliateCount
                    : "→"}
                </strong>
              </Link>
            ))}
          </div>
        </section>

        <section
          className="ma-new-panel ma-new-promo-panel"
          id="ma-new-promos"
        >
          <div className="ma-new-panel-heading">
            <div>
              <span>GROWTH & REWARDS</span>
              <h3>Referral and promo campaigns</h3>
            </div>

            <small className="ma-new-muted">
              Campaign settings
            </small>
          </div>

          <form
            className="ma-new-promo-form"
            onSubmit={createPromo}
          >
            <input
              required
              minLength="3"
              maxLength="32"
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
              {saving
                ? "Saving campaign…"
                : "＋ Create campaign"}
            </button>
          </form>

          <div className="ma-new-promo-list">
            {promos.map(promo => (
              <div
                className="ma-new-promo-row"
                key={promo.id}
              >
                <div>
                  <b>{promo.code}</b>
                  <small>
                    {promo.description || "MOSCAT promotion"}
                    {" · "}
                    {promo.redemption_count || 0}
                    {promo.max_redemptions
                      ? ` / ${promo.max_redemptions}`
                      : ""}
                    {" redemptions · "}
                    {money(promo.signup_bonus_amount)}
                    {" bonus"}
                  </small>
                </div>

                <span
                  className={
                    "ma-new-status " +
                    (promo.is_active
                      ? "successful"
                      : "failed")
                  }
                >
                  {promo.is_active ? "ACTIVE" : "INACTIVE"}
                </span>

                <button
                  type="button"
                  onClick={() => togglePromo(promo)}
                >
                  {promo.is_active
                    ? "Deactivate"
                    : "Activate"}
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
