import "./AdminUsers.css";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";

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
    setMessage("");
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id,full_name,username,email,phone,created_at,referral_code,avatar_url,promo_code_id")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;

      const ids = (data || []).map(x => x.id);
      let wallets = [];
      if (ids.length) {
        const result = await supabase
          .from("wallets")
          .select("user_id,balance,currency,updated_at")
          .in("user_id", ids);
        if (result.error) throw result.error;
        wallets = result.data || [];
      }

      const map = Object.fromEntries(wallets.map(x => [x.user_id, x]));
      setUsers((data || []).map(x => ({
        ...x,
        wallet: map[x.id] || null
      })));
    } catch (e) {
      setMessage(e.message || "Unable to load customers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    supabase.from("service_catalog")
      .select("slug,name,category,description,is_active")
      .order("display_order")
      .then(({ data }) => setServices(data || []));
  }, [load]);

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
      const [w, tx, orderRows, svc, prefs] = await Promise.all([
        supabase.from("wallets")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle(),

        supabase.from("wallet_transactions")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(200),

        supabase.from("moscat_orders_summary")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(200),

        supabase.from("user_service_access")
          .select("user_id,service_slug,is_enabled,admin_note,updated_at")
          .eq("user_id", user.id),

        supabase.from("user_settings")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle()
      ]);

      const failure = [w, tx, orderRows, svc, prefs].find(x => x.error);
      if (failure) throw failure.error;

      setWallet(w.data);
      setTransactions(tx.data || []);
      setOrders(orderRows.data || []);
      setAccess(svc.data || []);
      setSettings(prefs.data || {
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

  function serviceEnabled(slug) {
    const rule = access.find(x => x.service_slug === slug);
    return rule ? rule.is_enabled : true;
  }

  async function toggleService(service) {
    if (!selected) return;
    const next = !serviceEnabled(service.slug);
    const key = "service:" + service.slug;
    setBusy(key);
    setMessage("");

    try {
      const { error } = await supabase
        .from("user_service_access")
        .upsert({
          user_id: selected.id,
          service_slug: service.slug,
          is_enabled: next,
          updated_at: new Date().toISOString()
        }, {
          onConflict: "user_id,service_slug"
        });

      if (error) throw error;

      setAccess(old => {
        const exists = old.some(x => x.service_slug === service.slug);
        const row = {
          user_id: selected.id,
          service_slug: service.slug,
          is_enabled: next,
          updated_at: new Date().toISOString()
        };
        return exists
          ? old.map(x => x.service_slug === service.slug ? row : x)
          : [...old, row];
      });

      setMessage(
        service.name + " " + (next ? "enabled" : "disabled") +
        " for this customer."
      );
    } catch (e) {
      setMessage("Could not update service access: " + e.message);
    } finally {
      setBusy("");
    }
  }

  async function saveSettings() {
    if (!selected || !settings) return;
    setBusy("settings");
    setMessage("");
    try {
      const payload = {
        user_id: selected.id,
        push_notifications: !!settings.push_notifications,
        email_notifications: !!settings.email_notifications,
        transaction_alerts: !!settings.transaction_alerts,
        country_code: settings.country_code || "NG",
        currency: settings.currency || "NGN",
        updated_at: new Date().toISOString()
      };
      const { error } = await supabase
        .from("user_settings")
        .upsert(payload, { onConflict: "user_id" });
      if (error) throw error;
      setMessage("Customer settings saved.");
    } catch (e) {
      setMessage("Could not save settings: " + e.message);
    } finally {
      setBusy("");
    }
  }

  async function updateProfile(field, value) {
    if (!selected) return;
    setBusy("profile");
    setMessage("");
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ [field]: value })
        .eq("id", selected.id);
      if (error) throw error;

      const updated = { ...selected, [field]: value };
      setSelected(updated);
      setUsers(old => old.map(x => x.id === selected.id ? { ...x, [field]: value } : x));
      setMessage("Customer profile updated.");
    } catch (e) {
      setMessage("Could not update profile: " + e.message);
    } finally {
      setBusy("");
    }
  }

  const enabledCount = services.filter(s => serviceEnabled(s.slug)).length;
  const totalCredits = transactions
    .filter(t => t.type === "credit" && t.status === "successful")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  return (
    <InnerPage title="Customers" desc="Individual customer profiles, wallets, activity and service permissions.">
      <div className="ma-customer-page">
        {message && <div className="ma-customer-notice" role="status">{message}</div>}

        {!selected ? (
          <section className="ma-customer-panel">
            <div className="ma-customer-heading">
              <div>
                <span>CUSTOMER MANAGEMENT</span>
                <h2>Customer directory</h2>
                <p>Open a customer to inspect their account and manage individual permissions.</p>
              </div>
              <button className="ma-customer-button" onClick={load} disabled={loading}>
                {loading ? "Loading…" : "↻ Refresh"}
              </button>
            </div>

            <div className="ma-customer-summary">
              <div><small>REGISTERED CUSTOMERS</small><b>{users.length}</b></div>
              <div><small>SEARCH RESULTS</small><b>{filtered.length}</b></div>
              <div><small>WALLET BALANCES LOADED</small><b>{users.filter(x => x.wallet).length}</b></div>
            </div>

            <input
              className="ma-customer-search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search full name, username, email, phone or user ID…"
            />

            {loading ? <p className="ma-customer-empty">Loading customers…</p> :
              !filtered.length ? <p className="ma-customer-empty">No matching customers.</p> : (
                <div className="ma-customer-list">
                  {filtered.map(user => (
                    <button
                      type="button"
                      className="ma-customer-list-row"
                      key={user.id}
                      onClick={() => openCustomer(user)}
                    >
                      <span className="ma-customer-avatar">
                        {(user.full_name || user.username || "M").charAt(0).toUpperCase()}
                      </span>
                      <span className="ma-customer-identity">
                        <b>{user.full_name || "MOSCAT customer"}</b>
                        <small>@{user.username || "no-username"} · {user.email || "No email"}</small>
                      </span>
                      <span className="ma-customer-balance">
                        <small>WALLET BALANCE</small>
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
              <button className="ma-customer-button" onClick={() => {
                setSelected(null);
                setMessage("");
                load();
              }}>← All customers</button>
              <span>CUSTOMER ID · {selected.id}</span>
            </div>

            <section className="ma-customer-profile">
              <div className="ma-customer-profile-main">
                <span className="ma-customer-avatar large">
                  {(selected.full_name || selected.username || "M").charAt(0).toUpperCase()}
                </span>
                <div>
                  <span className="ma-customer-kicker">INDIVIDUAL CUSTOMER ACCOUNT</span>
                  <h2>{selected.full_name || "MOSCAT customer"}</h2>
                  <p>@{selected.username || "no-username"} · {selected.email || "No email address"}</p>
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
              <section className="ma-customer-panel"><p className="ma-customer-empty">Loading customer records…</p></section>
            ) : (
              <>
                {tab === "Overview" && (
                  <>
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
                        <label>Full name<input value={selected.full_name || ""} onChange={e => setSelected({ ...selected, full_name: e.target.value })} onBlur={e => updateProfile("full_name", e.target.value)} /></label>
                        <label>Username<input value={selected.username || ""} onChange={e => setSelected({ ...selected, username: e.target.value })} onBlur={e => updateProfile("username", e.target.value)} /></label>
                        <label>Email address<input value={selected.email || ""} readOnly /></label>
                        <label>Phone number<input value={selected.phone || ""} onChange={e => setSelected({ ...selected, phone: e.target.value })} onBlur={e => updateProfile("phone", e.target.value)} /></label>
                        <label>Referral code<input value={selected.referral_code || ""} readOnly /></label>
                        <label>Account created<input value={stamp(selected.created_at)} readOnly /></label>
                      </div>
                      <p className="ma-customer-hint">Changes to editable profile fields are saved when you leave the field.</p>
                    </section>
                    <section className="ma-customer-panel">
                      <div className="ma-customer-heading">
                        <div><span>ACCOUNT ACTIVITY</span><h3>Latest transactions</h3></div>
                        <button className="ma-customer-text-button" onClick={() => setTab("Transactions")}>See all →</button>
                      </div>
                      <RecordTable rows={transactions.slice(0, 6)} kind="transactions" />
                    </section>
                  </>
                )}

                {tab === "Wallet" && (
                  <section className="ma-customer-panel">
                    <div className="ma-customer-heading">
                      <div><span>WALLET ACCOUNT</span><h3>Customer wallet</h3></div>
                    </div>
                    <div className="ma-customer-wallet">
                      <small>AVAILABLE BALANCE</small>
                      <b>{money(wallet?.balance)}</b>
                      <span>{wallet?.currency || "NGN"} · Last updated {stamp(wallet?.updated_at)}</span>
                    </div>
                    <p className="ma-customer-hint">Wallet balance is read-only here. All balance changes should go through the audited deposit, refund or wallet-adjustment backend workflows.</p>
                    <h3>Wallet ledger</h3>
                    <RecordTable rows={transactions} kind="transactions" />
                  </section>
                )}

                {tab === "Transactions" && (
                  <section className="ma-customer-panel">
                    <div className="ma-customer-heading">
                      <div><span>FINANCIAL HISTORY</span><h3>All wallet transactions</h3><p>{transactions.length} records loaded</p></div>
                    </div>
                    <RecordTable rows={transactions} kind="transactions" />
                  </section>
                )}

                {tab === "Orders" && (
                  <section className="ma-customer-panel">
                    <div className="ma-customer-heading">
                      <div><span>SERVICE ACTIVITY</span><h3>Customer orders</h3><p>{orders.length} records loaded</p></div>
                    </div>
                    <RecordTable rows={orders} kind="orders" />
                  </section>
                )}

                {tab === "Services" && (
                  <section className="ma-customer-panel">
                    <div className="ma-customer-heading">
                      <div><span>INDIVIDUAL SERVICE PERMISSIONS</span><h3>Enable or disable service cards</h3><p>These controls apply only to this customer, not to other MOSCAT users.</p></div>
                      <span className="ma-customer-count">{enabledCount}/{services.length} enabled</span>
                    </div>
                    <div className="ma-customer-service-list">
                      {services.map(service => {
                        const enabled = serviceEnabled(service.slug);
                        const pending = busy === "service:" + service.slug;
                        return (
                          <div className="ma-customer-service" key={service.slug}>
                            <div>
                              <b>{service.name}</b>
                              <small>{service.category} · {service.slug}</small>
                              <small>{service.description}</small>
                            </div>
                            <span className={enabled ? "ma-customer-pill on" : "ma-customer-pill off"}>
                              {enabled ? "ENABLED" : "DISABLED"}
                            </span>
                            <button
                              type="button"
                              disabled={!!busy}
                              className={enabled ? "ma-customer-toggle off" : "ma-customer-toggle on"}
                              onClick={() => toggleService(service)}
                            >
                              {pending ? "Saving…" : enabled ? "Disable" : "Enable"}
                            </button>
                          </div>
                        );
                      })}
                      {!services.length && <p className="ma-customer-empty">No services found in service_catalog.</p>}
                    </div>
                    <p className="ma-customer-hint">
                      The permission settings are stored in Supabase. Purchase endpoints and service-card loading must also enforce these permissions before a restriction is fully effective.
                    </p>
                  </section>
                )}

                {tab === "Settings" && settings && (
                  <section className="ma-customer-panel">
                    <div className="ma-customer-heading">
                      <div><span>INDIVIDUAL PREFERENCES</span><h3>Customer settings</h3><p>Manage notification preferences and regional settings.</p></div>
                    </div>
                    <div className="ma-customer-settings">
                      {[
                        ["push_notifications", "Push notifications", "Allow push notifications"],
                        ["email_notifications", "Email notifications", "Allow email notifications"],
                        ["transaction_alerts", "Transaction alerts", "Receive transaction notifications"]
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
                      <label>Country code<input value={settings.country_code || ""} onChange={e => setSettings({ ...settings, country_code: e.target.value.toUpperCase() })} /></label>
                      <label>Currency<input value={settings.currency || ""} onChange={e => setSettings({ ...settings, currency: e.target.value.toUpperCase() })} /></label>
                    </div>
                    <button className="ma-customer-primary" onClick={saveSettings} disabled={busy === "settings"}>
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
    return <p className="ma-customer-empty">No {kind === "orders" ? "orders" : "transactions"} found for this customer.</p>;
  }

  return (
    <div className="ma-customer-table-wrap">
      <table className="ma-customer-table">
        <thead>
          {kind === "transactions" ? (
            <tr><th>TYPE</th><th>DESCRIPTION</th><th>AMOUNT</th><th>STATUS</th><th>DATE</th></tr>
          ) : (
            <tr><th>SERVICE</th><th>REFERENCE</th><th>AMOUNT</th><th>STATUS</th><th>DATE</th></tr>
          )}
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id || row.reference || index}>
              <td>{kind === "transactions" ? row.type || "—" : row.service || "—"}</td>
              <td>{kind === "transactions" ? row.description || row.reference || "—" : row.reference || row.source || "—"}</td>
              <td>{money(row.amount ?? row.price)}</td>
              <td><span className={"ma-customer-pill " + (String(row.status).toLowerCase() === "successful" ? "on" : "off")}>{row.status || "—"}</span></td>
              <td>{stamp(row.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
