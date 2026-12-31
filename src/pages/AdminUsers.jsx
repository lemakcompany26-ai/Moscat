
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { adminSupabase as supabase } from "../lib/adminSupabase";
import InnerPage from "../components/InnerPage";
import { moscatAvatar } from "../lib/avatar";
import "./AdminUsers.css";

const money = n => "₦" + Number(n || 0).toLocaleString("en-NG", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const stamp = d => d ? new Date(d).toLocaleString("en-NG") : "—";

const tabs = ["Overview", "Wallet", "Transactions", "Orders", "Services", "Settings"];

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState("Overview");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [services, setServices] = useState([]);
  const [access, setAccess] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [orders, setOrders] = useState([]);
  const [settings, setSettings] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const { data, error } = await supabase.from("profiles")
        .select("id,full_name,username,email,phone,created_at,referral_code,avatar_url,promo_code_id")
        .order("created_at", { ascending: false })
        .limit(500);

      if (error) throw error;

      const ids = (data || []).map(x => x.id);
      let walletRows = [];

      if (ids.length) {
        const result = await supabase.from("wallets")
          .select("user_id,balance,currency,updated_at")
          .in("user_id", ids);

        if (result.error) throw result.error;
        walletRows = result.data || [];
      }

      const walletMap = Object.fromEntries(walletRows.map(x => [x.user_id, x]));
      setUsers((data || []).map(x => ({
        ...x,
        wallet: walletMap[x.id] || null
      })));
    } catch (e) {
      setMessage("Unable to load customers: " + e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadServices = useCallback(async () => {
    const { data, error } = await supabase.from("service_catalog")
      .select("slug,name,category,description,is_active,display_order")
      .order("display_order");

    if (error) {
      setMessage("Could not load service catalogue: " + error.message);
      return;
    }

    setServices(data || []);
  }, []);

  useEffect(() => {
    load();
    loadServices();
  }, [load, loadServices]);

  const filtered = useMemo(() => users.filter(u =>
    [u.full_name, u.username, u.email, u.phone, u.id]
      .some(v => String(v || "").toLowerCase().includes(query.toLowerCase()))
  ), [users, query]);

  async function openCustomer(user) {
    setSelected(user);
    setTab("Overview");
    setMessage("");
    setDetailsLoading(true);
    setTransactions([]);
    setOrders([]);
    setAccess([]);
    setSettings(null);
    setWallet(null);

    try {
      const results = await Promise.all([
        supabase.from("wallets").select("*")
          .eq("user_id", user.id).maybeSingle(),

        supabase.from("wallet_transactions").select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }).limit(200),

        supabase.from("moscat_orders_summary").select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }).limit(200),

        supabase.from("user_service_access")
          .select("user_id,service_slug,is_enabled,admin_note,updated_at")
          .eq("user_id", user.id),

        supabase.from("user_settings").select("*")
          .eq("user_id", user.id).maybeSingle()
      ]);

      const failed = results.find(x => x.error);
      if (failed) throw failed.error;

      setWallet(results[0].data);
      setTransactions(results[1].data || []);
      setOrders(results[2].data || []);
      setAccess(results[3].data || []);
      setSettings(results[4].data || {
        user_id: user.id,
        push_notifications: true,
        email_notifications: true,
        transaction_alerts: true,
        country_code: "NG",
        currency: "NGN"
      });
    } catch (e) {
      setMessage("Some customer records could not load: " + e.message);
    } finally {
      setDetailsLoading(false);
    }
  }

  // A customer can use a service only when it is globally active
  // and has no personal disabled override.
  function serviceEnabled(slug) {
    const catalogue = services.find(x => x.slug === slug);
    if (!catalogue || catalogue.is_active !== true) return false;

    const rule = access.find(x => x.service_slug === slug);
    return rule ? rule.is_enabled === true : true;
  }

  async function refreshCustomerAccess() {
    if (!selected) return;

    setBusy("refresh-access");
    setMessage("");

    try {
      const [accessResult, servicesResult] = await Promise.all([
        supabase.from("user_service_access")
          .select("user_id,service_slug,is_enabled,admin_note,updated_at")
          .eq("user_id", selected.id),

        supabase.from("service_catalog")
          .select("slug,name,category,description,is_active,display_order")
          .order("display_order")
      ]);

      if (accessResult.error) throw accessResult.error;
      if (servicesResult.error) throw servicesResult.error;

      setAccess(accessResult.data || []);
      setServices(servicesResult.data || []);
      setMessage("Customer service permissions refreshed.");
    } catch (e) {
      setMessage("Could not refresh permissions: " + e.message);
    } finally {
      setBusy("");
    }
  }

  async function toggleService(service) {
    if (!selected || !service?.slug || busy) return;

    if (service.is_active !== true) {
      setMessage("This service is globally disabled. Enable it in Admin Services first.");
      return;
    }

    const next = !serviceEnabled(service.slug);
    const previous = access;

    setBusy("service:" + service.slug);
    setMessage("");

    // Optimistic display while the admin backend saves the change.
    setAccess(old => [
      ...old.filter(x => x.service_slug !== service.slug),
      {
        user_id: selected.id,
        service_slug: service.slug,
        is_enabled: next,
        admin_note: next
          ? "Enabled by MOSCAT administrator"
          : "Disabled by MOSCAT administrator",
        updated_at: new Date().toISOString()
      }
    ]);

    try {
      const { data, error } = await supabase.functions.invoke(
        "moscat-admin-user-control",
        {
          body: {
            action: "service_access",
            user_id: selected.id,
            service_slug: service.slug,
            is_enabled: next,
            admin_note: next
              ? "Enabled by MOSCAT administrator"
              : "Disabled by MOSCAT administrator"
          }
        }
      );

      if (error) throw error;
      if (!data?.success) {
        throw new Error(data?.message || "Permission update failed.");
      }

      const savedEnabled = data.details?.is_enabled;

      if (typeof savedEnabled !== "boolean" || savedEnabled !== next) {
        throw new Error("The backend did not confirm the requested permission. Refresh and check again.");
      }

      // Read the saved database row so the admin view reflects persisted data.
      const { data: savedRows, error: readError } = await supabase
        .from("user_service_access")
        .select("user_id,service_slug,is_enabled,admin_note,updated_at")
        .eq("user_id", selected.id)
        .eq("service_slug", service.slug)
        .limit(1);

      if (readError) throw readError;

      const savedRow = savedRows?.[0];

      if (savedRow && savedRow.is_enabled !== next) {
        throw new Error("The saved permission does not match the requested state.");
      }

      setAccess(old => [
        ...old.filter(x => x.service_slug !== service.slug),
        savedRow || {
          user_id: selected.id,
          service_slug: service.slug,
          is_enabled: savedEnabled,
          admin_note: next
            ? "Enabled by MOSCAT administrator"
            : "Disabled by MOSCAT administrator",
          updated_at: new Date().toISOString()
        }
      ]);

      setMessage(
        `${service.name} ${next ? "enabled" : "disabled"} for ` +
        `${selected.username || selected.email}.`
      );
    } catch (e) {
      setAccess(previous);
      setMessage("Service permission failed: " + (e.message || "Unknown error"));
    } finally {
      setBusy("");
    }
  }

  async function resetPassword(user) {
    if (!user.email) {
      setMessage("This customer has no email address.");
      return;
    }

    setBusy("reset");
    setMessage("");

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: window.location.origin + "/login?mode=recovery"
      });

      if (error) throw error;
      setMessage("Password recovery email requested for " + user.email);
    } catch (e) {
      setMessage(e.message || "Could not send recovery email.");
    } finally {
      setBusy("");
    }
  }

  async function updateProfile(field, value) {
    if (!selected || !["full_name", "username", "phone"].includes(field)) return;

    setBusy("profile");
    setMessage("");

    try {
      const { data, error } = await supabase.functions.invoke(
        "moscat-admin-user-control",
        {
          body: {
            action: "update_profile",
            user_id: selected.id,
            [field]: value
          }
        }
      );

      if (error) throw error;
      if (!data?.success) {
        throw new Error(data?.message || "Profile update failed.");
      }

      const updated = { ...selected, [field]: value };
      setSelected(updated);
      setUsers(old => old.map(x =>
        x.id === selected.id ? { ...x, [field]: value } : x
      ));
      setMessage("Customer profile updated.");
    } catch (e) {
      setMessage("Could not update profile: " + e.message);
    } finally {
      setBusy("");
    }
  }

  async function saveSettings() {
    if (!selected || !settings) return;

    setBusy("settings");
    setMessage("");

    try {
      const { data, error } = await supabase.functions.invoke(
        "moscat-admin-user-control",
        {
          body: {
            action: "update_settings",
            user_id: selected.id,
            push_notifications: !!settings.push_notifications,
            email_notifications: !!settings.email_notifications,
            transaction_alerts: !!settings.transaction_alerts,
            country_code: settings.country_code || "NG",
            currency: settings.currency || "NGN"
          }
        }
      );

      if (error) throw error;
      if (!data?.success) {
        throw new Error(data?.message || "Settings update failed.");
      }

      setMessage("Customer settings saved.");
    } catch (e) {
      setMessage("Could not save settings: " + e.message);
    } finally {
      setBusy("");
    }
  }

  const enabledCount = services.filter(s => serviceEnabled(s.slug)).length;

  const totalCredits = transactions.filter(t =>
    ["credit", "refund", "deposit", "wallet_funding"].includes(String(t.type || "").toLowerCase()) &&
    ["success", "successful", "completed"].includes(String(t.status || "").toLowerCase())
  ).reduce((sum, t) => sum + Number(t.amount || 0), 0);

  return (
    <InnerPage
      title="Customers"
      desc="Manage customer profiles, wallets, transactions and individual service access."
    >
      <div className="ma-customer-page">
        {message && <div className="ma-customer-notice" role="status">{message}</div>}

        {!selected ? (
          <section className="ma-customer-panel">
            <div className="ma-customer-heading">
              <div>
                <span>CUSTOMER MANAGEMENT</span>
                <h2>Customer directory</h2>
                <p>Search and open a customer account to manage it.</p>
              </div>

              <button className="ma-customer-button" onClick={load} disabled={loading}>
                {loading ? "Loading…" : "↻ Refresh"}
              </button>
            </div>

            <div className="ma-customer-summary">
              <div><small>REGISTERED CUSTOMERS</small><b>{users.length}</b></div>
              <div><small>SEARCH RESULTS</small><b>{filtered.length}</b></div>
              <div><small>WALLETS LOADED</small><b>{users.filter(x => x.wallet).length}</b></div>
            </div>

            <input
              className="ma-customer-search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search name, username, email, phone or ID…"
            />

            {loading ? (
              <p className="ma-customer-empty">Loading customers…</p>
            ) : !filtered.length ? (
              <p className="ma-customer-empty">No matching customers.</p>
            ) : (
              <div className="ma-customer-list">
                {filtered.map(user => (
                  <button
                    type="button"
                    className="ma-customer-list-row"
                    key={user.id}
                    onClick={() => openCustomer(user)}
                  >
                    <img
                      className="ma-customer-avatar"
                      src={moscatAvatar(user.username || user.full_name)}
                      alt=""
                    />

                    <span className="ma-customer-identity">
                      <b>{user.full_name || "MOSCAT customer"}</b>
                      <small>@{user.username || "no-username"} · {user.email || "No email"}</small>
                    </span>

                    <span className="ma-customer-balance">
                      <small>WALLET</small>
                      <b>{money(user.wallet?.balance)}</b>
                    </span>

                    <span className="ma-customer-open">Manage →</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            <div className="ma-customer-backline">
              <button
                className="ma-customer-button"
                onClick={() => { setSelected(null); setMessage(""); load(); }}
              >
                ← All customers
              </button>
              <span>CUSTOMER ID · {selected.id}</span>
            </div>

            <section className="ma-customer-profile">
              <div className="ma-customer-profile-main">
                <img
                  className="ma-customer-avatar large"
                  src={moscatAvatar(selected.username || selected.full_name)}
                  alt="Customer MOSCAT avatar"
                />

                <div>
                  <span className="ma-customer-kicker">INDIVIDUAL CUSTOMER ACCOUNT</span>
                  <h2>{selected.full_name || "MOSCAT customer"}</h2>
                  <p>@{selected.username || "no-username"} · {selected.email || "No email"}</p>
                  <small>Joined {stamp(selected.created_at)}</small>
                </div>
              </div>

              <button
                className="ma-customer-button"
                onClick={() => resetPassword(selected)}
                disabled={busy === "reset"}
              >
                {busy === "reset" ? "Sending…" : "Send password reset"}
              </button>
            </section>

            <div className="ma-customer-tabs">
              {tabs.map(name => (
                <button
                  key={name}
                  type="button"
                  className={tab === name ? "active" : ""}
                  onClick={() => setTab(name)}
                >
                  {name}
                </button>
              ))}
            </div>

            {detailsLoading ? (
              <section className="ma-customer-panel">
                <p className="ma-customer-empty">Loading customer records…</p>
              </section>
            ) : (
              <>
                {tab === "Overview" && <>
                  <div className="ma-customer-metrics">
                    <div><small>AVAILABLE WALLET</small><b>{money(wallet?.balance)}</b></div>
                    <div><small>SUCCESSFUL CREDITS</small><b>{money(totalCredits)}</b></div>
                    <div><small>TRANSACTIONS</small><b>{transactions.length}</b></div>
                    <div><small>SERVICE ORDERS</small><b>{orders.length}</b></div>
                  </div>

                  <section className="ma-customer-panel">
                    <div className="ma-customer-heading">
                      <div><span>ACCOUNT PROFILE</span><h3>Customer information</h3></div>
                    </div>

                    <div className="ma-customer-fields">
                      <label>
                        Full name
                        <input
                          value={selected.full_name || ""}
                          onChange={e => setSelected({ ...selected, full_name: e.target.value })}
                          onBlur={e => updateProfile("full_name", e.target.value)}
                        />
                      </label>

                      <label>
                        Username
                        <input
                          value={selected.username || ""}
                          onChange={e => setSelected({ ...selected, username: e.target.value })}
                          onBlur={e => updateProfile("username", e.target.value)}
                        />
                      </label>

                      <label>Email<input value={selected.email || ""} readOnly /></label>

                      <label>
                        Phone
                        <input
                          value={selected.phone || ""}
                          onChange={e => setSelected({ ...selected, phone: e.target.value })}
                          onBlur={e => updateProfile("phone", e.target.value)}
                        />
                      </label>

                      <label>Referral code<input value={selected.referral_code || ""} readOnly /></label>
                      <label>Created<input value={stamp(selected.created_at)} readOnly /></label>
                    </div>
                  </section>
                </>}

                {tab === "Wallet" && (
                  <section className="ma-customer-panel">
                    <div className="ma-customer-wallet">
                      <small>AVAILABLE BALANCE</small>
                      <b>{money(wallet?.balance)}</b>
                      <span>{wallet?.currency || "NGN"} · Updated {stamp(wallet?.updated_at)}</span>
                    </div>
                    <p className="ma-customer-hint">
                      Wallet changes must use the audited deposit, refund or adjustment workflow.
                    </p>
                    <RecordTable rows={transactions} kind="transactions" />
                  </section>
                )}

                {tab === "Transactions" && (
                  <section className="ma-customer-panel">
                    <div className="ma-customer-heading">
                      <div>
                        <span>FINANCIAL HISTORY</span>
                        <h3>Wallet transactions</h3>
                        <p>{transactions.length} records</p>
                      </div>
                    </div>
                    <RecordTable rows={transactions} kind="transactions" />
                  </section>
                )}

                {tab === "Orders" && (
                  <section className="ma-customer-panel">
                    <div className="ma-customer-heading">
                      <div>
                        <span>SERVICE ACTIVITY</span>
                        <h3>Customer orders</h3>
                        <p>{orders.length} records</p>
                      </div>
                    </div>
                    <RecordTable rows={orders} kind="orders" />
                  </section>
                )}

                {tab === "Services" && (
                  <section className="ma-customer-panel">
                    <div className="ma-customer-heading">
                      <div>
                        <span>INDIVIDUAL SERVICE PERMISSIONS</span>
                        <h3>Enable or disable services</h3>
                        <p>These changes apply only to this customer.</p>
                      </div>
                      <span className="ma-customer-count">
                        {enabledCount}/{services.length} enabled
                      </span>
                    </div>

                    <div className="ma-customer-service-list">
                      {services.map(service => {
                        const enabled = serviceEnabled(service.slug);
                        const pending = busy === "service:" + service.slug;
                        const globallyDisabled = service.is_active !== true;

                        return (
                          <div className="ma-customer-service" key={service.slug}>
                            <div>
                              <b>{service.name}</b>
                              <small>{service.category} · {service.slug}</small>
                              <small>{service.description}</small>
                              {globallyDisabled && (
                                <small className="ma-customer-global-warning">
                                  Globally disabled in service settings
                                </small>
                              )}
                            </div>

                            <span className={"ma-customer-pill " + (enabled ? "on" : "off")}>
                              {enabled ? "ENABLED" : "DISABLED"}
                            </span>

                            <button
                              type="button"
                              disabled={!!busy || globallyDisabled}
                              className={"ma-customer-toggle " + (enabled ? "off" : "on")}
                              onClick={() => toggleService(service)}
                            >
                              {pending ? "Saving…" : enabled ? "Disable" : "Enable"}
                            </button>
                          </div>
                        );
                      })}

                      {!services.length && (
                        <p className="ma-customer-empty">No services found.</p>
                      )}
                    </div>

                    <div className="ma-customer-service-help">
                      <b>Permission updates</b>
                      <p>
                        Changes are saved through the admin backend. Refresh permissions
                        to retrieve the latest saved settings from Supabase.
                      </p>
                      <button
                        type="button"
                        className="ma-customer-button"
                        onClick={refreshCustomerAccess}
                        disabled={!!busy}
                      >
                        {busy === "refresh-access" ? "Refreshing…" : "↻ Refresh saved permissions"}
                      </button>
                    </div>
                  </section>
                )}

                {tab === "Settings" && settings && (
                  <section className="ma-customer-panel">
                    <div className="ma-customer-heading">
                      <div><span>INDIVIDUAL PREFERENCES</span><h3>Customer settings</h3></div>
                    </div>

                    <div className="ma-customer-settings">
                      {[
                        ["push_notifications", "Push notifications", "Allow in-app push alerts"],
                        ["email_notifications", "Email notifications", "Allow transactional email"],
                        ["transaction_alerts", "Transaction alerts", "Receive wallet activity alerts"]
                      ].map(([key, label, description]) => (
                        <label className="ma-customer-setting" key={key}>
                          <span><b>{label}</b><small>{description}</small></span>
                          <input
                            type="checkbox"
                            checked={!!settings[key]}
                            onChange={e => setSettings({ ...settings, [key]: e.target.checked })}
                          />
                        </label>
                      ))}
                    </div>

                    <div className="ma-customer-fields">
                      <label>
                        Country
                        <input
                          value={settings.country_code || "NG"}
                          onChange={e => setSettings({ ...settings, country_code: e.target.value.toUpperCase() })}
                        />
                      </label>
                      <label>
                        Currency
                        <input
                          value={settings.currency || "NGN"}
                          onChange={e => setSettings({ ...settings, currency: e.target.value.toUpperCase() })}
                        />
                      </label>
                    </div>

                    <button
                      className="ma-customer-primary"
                      onClick={saveSettings}
                      disabled={busy === "settings"}
                    >
                      {busy === "settings" ? "Saving…" : "Save customer settings"}
                    </button>
                  </section>
                )}
              </>
            )}
          </>
        )}
      </div>
    </InnerPage>
  );
}

function RecordTable({ rows, kind }) {
  if (!rows?.length) {
    return <p className="ma-customer-empty">No {kind} found.</p>;
  }

  return (
    <div className="ma-customer-table-wrap">
      <table className="ma-customer-table">
        <thead>
          <tr>
            {(kind === "transactions"
              ? ["TYPE", "DESCRIPTION", "AMOUNT", "STATUS", "DATE"]
              : ["SERVICE", "REFERENCE", "AMOUNT", "STATUS", "DATE"]
            ).map(x => <th key={x}>{x}</th>)}
          </tr>
        </thead>

        <tbody>
          {rows.map((row, i) => (
            <tr key={row.id || row.reference || i}>
              <td>{kind === "transactions" ? row.type || "—" : row.service || "—"}</td>
              <td>{kind === "transactions" ? row.description || row.reference || "—" : row.reference || row.source || "—"}</td>
              <td>{money(row.amount ?? row.price)}</td>
              <td>
                <span className={"ma-customer-pill " + (
                  ["success", "successful", "completed"].includes(String(row.status || "").toLowerCase())
                    ? "on"
                    : "off"
                )}>
                  {row.status || "—"}
                </span>
              </td>
              <td>{stamp(row.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
