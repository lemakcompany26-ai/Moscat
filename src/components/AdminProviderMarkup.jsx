
import React, { useCallback, useEffect, useState } from "react";
import { adminSupabase as supabase } from "../lib/adminSupabase";

const SERVICES = [
  ["fleexa", "server_1", "sms-otp", "SMS OTP · Server 1"],
  ["fleexa", "server_1", "email-otp", "Email OTP"],
  ["fleexa", "server_1", "number-rentals", "Number Rentals · Server 1"],
  ["fleexa", "server_1", "residential-proxies", "Residential Proxies"],
  ["smspool", "server_2", "sms-otp", "SMS OTP · Server 2"],
  ["bigisub", "server_1", "bulk-sms", "Bulk SMS"],
  ["bigisub", "server_1", "airtime", "Airtime"],
  ["bigisub", "server_1", "data-bundles", "Data Bundles"],
  ["bigisub", "server_1", "electricity", "Electricity"],
  ["bigisub", "server_1", "cable-tv", "Cable TV"],
  ["bigisub", "server_1", "betting-funding", "Betting Funding"],
  ["bigisub", "server_1", "education-pins", "Education PINs"],
  ["ufitpay", "server_1", "virtual-usd-cards", "Virtual USD Cards"]
];

const initial = {
  provider_name: "bigisub",
  server_key: "server_1",
  service_slug: "bulk-sms",
  item_key: "*",
  country_code: "NG",
  markup_type: "percent",
  markup_value: "0",
  is_active: true
};

const money = n =>
  "₦" + Number(n || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

function errorText(error, data) {
  return data?.error || data?.message ||
    error?.message || "Request failed.";
}

export default function AdminProviderMarkup() {
  const [rules, setRules] = useState([]);
  const [form, setForm] = useState(initial);
  const [editing, setEditing] = useState(null);
  const [rate, setRate] = useState("1600");
  const [rateUpdated, setRateUpdated] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [smm, setSmm] = useState({
    markup_type: "percent",
    markup_value: "0",
    usd_ngn_rate: "1600",
    enabled: true
  });
  const [smmLoading, setSmmLoading] = useState(true);
  const [smmBusy, setSmmBusy] = useState(false);
  const [smmError, setSmmError] = useState("");
  const [smmNotice, setSmmNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [a, b] = await Promise.all([
        supabase.from("provider_markup_rules")
          .select("*").order("created_at", { ascending: false }),
        supabase.from("provider_servers")
          .select("usd_ngn_rate,fx_rate_updated_at")
          .eq("server_key", "server_2").maybeSingle()
      ]);

      if (a.error) throw a.error;
      if (b.error) throw b.error;

      setRules(a.data || []);
      if (b.data?.usd_ngn_rate) setRate(String(b.data.usd_ngn_rate));
      setRateUpdated(b.data?.fx_rate_updated_at || "");
    } catch (e) {
      setError(e.message || "Could not load markup rules.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSmm = useCallback(async () => {
    setSmmLoading(true);
    setSmmError("");

    try {
      const { data, error } = await supabase.functions.invoke(
        "moscat-smm-africa",
        { body: { action: "admin-settings" } }
      );

      if (error) throw new Error(errorText(error, data));
      if (!data?.ok || !data?.settings) {
        throw new Error(errorText(null, data));
      }

      setSmm({
        markup_type: data.settings.markup_type || "percent",
        markup_value: String(data.settings.markup_value ?? 0),
        usd_ngn_rate: String(data.settings.usd_ngn_rate ?? 1600),
        enabled: data.settings.enabled !== false
      });
    } catch (e) {
      setSmmError(e.message || "Could not load SMM pricing settings.");
    } finally {
      setSmmLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    loadSmm();
  }, [load, loadSmm]);

  function updateService(value) {
    const [provider, server, slug] = value.split("|");
    setForm(p => ({
      ...p,
      provider_name: provider,
      server_key: server,
      service_slug: slug
    }));
  }

  async function saveRate(e) {
    e.preventDefault();
    const value = Number(rate);

    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a valid exchange rate.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    const { error } = await supabase.from("provider_servers")
      .update({
        usd_ngn_rate: value,
        fx_rate_updated_at: new Date().toISOString()
      })
      .eq("server_key", "server_2");

    setBusy(false);

    if (error) setError(error.message);
    else {
      setNotice("Server 2 exchange rate updated.");
      await load();
    }
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in again.");

      const value = Number(form.markup_value);
      if (!Number.isFinite(value) || value < 0) {
        throw new Error("Enter a valid markup.");
      }

      const payload = {
        ...form,
        item_key: form.item_key.trim() || "*",
        country_code: form.country_code.trim().toUpperCase() || "*",
        markup_value: value,
        currency: "NGN",
        updated_by: user.id
      };

      const result = editing
        ? await supabase.from("provider_markup_rules")
            .update(payload).eq("id", editing)
        : await supabase.from("provider_markup_rules").insert(payload);

      if (result.error) throw result.error;

      setNotice(editing ? "Markup updated." : "Markup rule created.");
      setForm(initial);
      setEditing(null);
      await load();
    } catch (e) {
      setError(e.message || "Could not save markup.");
    } finally {
      setBusy(false);
    }
  }

  function edit(rule) {
    setForm({
      provider_name: rule.provider_name,
      server_key: rule.server_key,
      service_slug: rule.service_slug,
      item_key: rule.item_key || "*",
      country_code: rule.country_code || "*",
      markup_type: rule.markup_type,
      markup_value: String(rule.markup_value),
      is_active: rule.is_active
    });
    setEditing(rule.id);
    setNotice("");
    setError("");
  }

  async function toggle(rule) {
    setBusy(true);
    setError("");
    setNotice("");

    const { error } = await supabase.from("provider_markup_rules")
      .update({ is_active: !rule.is_active }).eq("id", rule.id);

    setBusy(false);
    if (error) setError(error.message);
    else {
      setNotice("Pricing rule status updated.");
      await load();
    }
  }

  async function remove(rule) {
    if (!window.confirm("Delete this pricing rule?")) return;

    setBusy(true);
    const { error } = await supabase.from("provider_markup_rules")
      .delete().eq("id", rule.id);
    setBusy(false);

    if (error) setError(error.message);
    else {
      setNotice("Pricing rule deleted.");
      await load();
    }
  }

  async function saveSmm(e) {
    e.preventDefault();
    setSmmBusy(true);
    setSmmError("");
    setSmmNotice("");

    try {
      const markup = Number(smm.markup_value);
      const fx = Number(smm.usd_ngn_rate);

      if (!Number.isFinite(markup) || markup < 0) {
        throw new Error("Enter a valid SMM markup.");
      }
      if (!Number.isFinite(fx) || fx <= 0) {
        throw new Error("Enter a valid USD to NGN rate.");
      }

      const { data, error } = await supabase.functions.invoke(
        "moscat-smm-africa",
        {
          body: {
            action: "admin-settings",
            mode: "save",
            markup_type: smm.markup_type,
            markup_value: markup,
            usd_ngn_rate: fx,
            enabled: smm.enabled
          }
        }
      );

      if (error) throw new Error(errorText(error, data));
      if (!data?.ok) throw new Error(errorText(null, data));

      if (data.settings) {
        setSmm({
          markup_type: data.settings.markup_type || "percent",
          markup_value: String(data.settings.markup_value ?? markup),
          usd_ngn_rate: String(data.settings.usd_ngn_rate ?? fx),
          enabled: data.settings.enabled !== false
        });
      }

      setSmmNotice("SMM pricing settings saved successfully.");
    } catch (e) {
      setSmmError(e.message || "Could not save SMM pricing.");
    } finally {
      setSmmBusy(false);
    }
  }

  return (
    <section className="mos-content-card ma-provider-markup mcpm">
      <header className="mcpm-header">
        <div>
          <span className="mcpm-eyebrow">MOSCAT ADMIN CONTROL</span>
          <h2>Service markup manager</h2>
          <p>Manage customer pricing for connected services.</p>
        </div>
        <button type="button" onClick={() => { load(); loadSmm(); }}
          disabled={loading || smmLoading}>
          Refresh
        </button>
      </header>

      {error && <p className="mcpm-alert mcpm-error">{error}</p>}
      {notice && <p className="mcpm-alert mcpm-success">{notice}</p>}

      <section className="mcpm-rate">
        <div>
          <h3>Server 2 USD to NGN rate</h3>
          <p>Used when converting international service prices.</p>
          {rateUpdated && <small>
            Updated: {new Date(rateUpdated).toLocaleString()}
          </small>}
        </div>
        <form onSubmit={saveRate}>
          <label>NGN per USD
            <input type="number" min="1" step="0.01"
              value={rate} onChange={e => setRate(e.target.value)} required />
          </label>
          <button className="mos-primary-btn" disabled={busy}>
            Save rate
          </button>
        </form>
      </section>

      <div className="mcpm-divider" />

      <h3>SMM Panel pricing</h3>
      <p className="mcpm-muted">
        This pricing is saved in the SMM backend settings and is separate
        from the provider markup rules below.
      </p>

      {smmError && <p className="mcpm-alert mcpm-error">{smmError}</p>}
      {smmNotice && <p className="mcpm-alert mcpm-success">{smmNotice}</p>}

      {smmLoading ? <p>Loading SMM pricing…</p> : (
        <form className="mcpm-form" onSubmit={saveSmm}>
          <label>Markup method
            <select value={smm.markup_type}
              onChange={e => setSmm(p => ({ ...p, markup_type: e.target.value }))}>
              <option value="percent">Percentage</option>
              <option value="fixed">Fixed NGN</option>
            </select>
          </label>

          <label>Markup value
            <input type="number" min="0" step="0.01"
              value={smm.markup_value}
              onChange={e => setSmm(p => ({ ...p, markup_value: e.target.value }))}
              required />
          </label>

          <label>USD to NGN rate
            <input type="number" min="1" step="0.01"
              value={smm.usd_ngn_rate}
              onChange={e => setSmm(p => ({ ...p, usd_ngn_rate: e.target.value }))}
              required />
          </label>

          <label className="mcpm-active">
            <input type="checkbox" checked={smm.enabled}
              onChange={e => setSmm(p => ({ ...p, enabled: e.target.checked }))} />
            Allow SMM orders
          </label>

          <div className="mcpm-preview mcpm-wide">
            <span>Current markup</span>
            <strong>{smm.markup_type === "percent"
              ? `${smm.markup_value}%`
              : money(smm.markup_value)}</strong>
            <small>USD conversion rate: ₦{Number(smm.usd_ngn_rate || 0).toLocaleString("en-NG")}</small>
          </div>

          <div className="mcpm-actions mcpm-wide">
            <button className="mos-primary-btn" disabled={smmBusy}>
              {smmBusy ? "Saving…" : "Save SMM pricing"}
            </button>
          </div>
        </form>
      )}

      <div className="mcpm-divider" />

      <h3>{editing ? "Edit markup rule" : "Create provider markup rule"}</h3>

      <form className="mcpm-form" onSubmit={save}>
        <label className="mcpm-wide">Service
          <select
            value={`${form.provider_name}|${form.server_key}|${form.service_slug}`}
            onChange={e => updateService(e.target.value)}>
            {SERVICES.map(([provider, server, slug, label]) => (
              <option key={`${provider}-${server}-${slug}`}
                value={`${provider}|${server}|${slug}`}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label>Provider
          <input value={form.provider_name} readOnly />
        </label>

        <label>Server
          <input value={form.server_key} readOnly />
        </label>

        <label>Plan / item key
          <input value={form.item_key}
            onChange={e => setForm(p => ({ ...p, item_key: e.target.value }))} />
          <small>* applies to all items</small>
        </label>

        <label>Country code
          <input value={form.country_code}
            onChange={e => setForm(p => ({
              ...p, country_code: e.target.value.toUpperCase()
            }))} />
          <small>* applies to all countries</small>
        </label>

        <label>Markup method
          <select value={form.markup_type}
            onChange={e => setForm(p => ({ ...p, markup_type: e.target.value }))}>
            <option value="fixed">Fixed NGN</option>
            <option value="percent">Percentage</option>
          </select>
        </label>

        <label>Markup value
          <input type="number" min="0" step="0.01"
            value={form.markup_value}
            onChange={e => setForm(p => ({ ...p, markup_value: e.target.value }))}
            required />
        </label>

        <label className="mcpm-active">
          <input type="checkbox" checked={form.is_active}
            onChange={e => setForm(p => ({ ...p, is_active: e.target.checked }))} />
          Enable rule
        </label>

        <div className="mcpm-preview mcpm-wide">
          <span>Markup preview</span>
          <strong>{form.markup_type === "percent"
            ? `${form.markup_value}%`
            : money(form.markup_value)}</strong>
          <small>Applied by the service backend to the provider cost.</small>
        </div>

        <div className="mcpm-actions mcpm-wide">
          <button className="mos-primary-btn" disabled={busy}>
            {busy ? "Saving…" : editing ? "Update rule" : "Create rule"}
          </button>
          <button type="button" className="mos-secondary-btn"
            onClick={() => { setForm(initial); setEditing(null); }}>
            Clear
          </button>
        </div>
      </form>

      <div className="mcpm-divider" />

      <h3>Saved provider pricing rules ({rules.length})</h3>

      {loading ? <p>Loading pricing rules…</p> :
        !rules.length ? <p>No pricing rules found.</p> :
          <div className="mcpm-rules">
            {rules.map(rule => (
              <article className="mcpm-rule" key={rule.id}>
                <div className="mcpm-rule-main">
                  <strong>{rule.service_slug.replaceAll("-", " ")}</strong>
                  <p>{rule.provider_name} · {rule.server_key}</p>
                  <small>
                    Plan: {rule.item_key || "*"} · Country: {rule.country_code || "*"}
                  </small>
                  <div className="mcpm-rule-value">
                    {rule.markup_type === "percent"
                      ? `${rule.markup_value}%`
                      : money(rule.markup_value)}
                  </div>
                  <span className={rule.is_active ? "is-on" : "is-off"}>
                    {rule.is_active ? "ACTIVE" : "DISABLED"}
                  </span>
                </div>

                <div className="mcpm-rule-actions">
                  <button type="button" onClick={() => edit(rule)}>Edit</button>
                  <button type="button" disabled={busy} onClick={() => toggle(rule)}>
                    {rule.is_active ? "Disable" : "Enable"}
                  </button>
                  <button type="button" disabled={busy} onClick={() => remove(rule)}>
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
      }

      <footer className="mcpm-footer">
        <b>Pricing notes</b>
        <p>
          Use an asterisk for a general rule or an exact item and country
          for a specific rule. SMM uses its separate settings panel above.
          Travel & Tickets is not added here because its live booking pricing
          service has not yet been verified.
        </p>
      </footer>
    </section>
  );
}
