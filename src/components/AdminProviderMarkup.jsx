
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";

const INITIAL = {
  provider_name: "fleexa",
  server_key: "server_1",
  service_slug: "proxies",
  item_key: "*",
  country_code: "*",
  markup_type: "fixed",
  markup_value: "0",
  currency: "NGN",
  is_active: true
};

const SERVICES = [
  { value: "proxies", label: "Residential Proxies", provider: "fleexa", server: "server_1" },
  { value: "sms-otp", label: "SMS OTP", provider: "fleexa", server: "server_1" },
  { value: "email-otp", label: "Email OTP", provider: "fleexa", server: "server_1" },
  { value: "number-rentals", label: "Number Rentals", provider: "fleexa", server: "server_1" },
  { value: "sms-otp", label: "SMS OTP", provider: "smspool", server: "server_2" }
];

const money = (value, currency = "NGN") =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 2
  }).format(Number(value || 0));

export default function AdminProviderMarkup() {
  const [rules, setRules] = useState([]);
  const [form, setForm] = useState(INITIAL);
  const [rate, setRate] = useState("");
  const [rateUpdated, setRateUpdated] = useState("");
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const selectedService = SERVICES.find(
    item =>
      item.value === form.service_slug &&
      item.provider === form.provider_name &&
      item.server === form.server_key
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    const [rulesResult, rateResult] = await Promise.all([
      supabase
        .from("provider_markup_rules")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("provider_servers")
        .select("usd_ngn_rate,fx_rate_updated_at")
        .eq("server_key", "server_2")
        .maybeSingle()
    ]);

    if (rulesResult.error) {
      setError(rulesResult.error.message);
    } else {
      setRules(rulesResult.data || []);
    }

    if (rateResult.error) {
      setError(rateResult.error.message);
    } else {
      setRate(rateResult.data?.usd_ngn_rate
        ? String(rateResult.data.usd_ngn_rate)
        : "");
      setRateUpdated(rateResult.data?.fx_rate_updated_at || "");
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => ({
    total: rules.length,
    active: rules.filter(rule => rule.is_active).length,
    disabled: rules.filter(rule => !rule.is_active).length,
    proxies: rules.filter(rule =>
      rule.service_slug === "proxies" && rule.is_active
    ).length
  }), [rules]);

  const visibleRules = useMemo(() => rules.filter(rule => {
    const matchesFilter =
      filter === "all" ||
      (filter === "active" && rule.is_active) ||
      (filter === "disabled" && !rule.is_active);

    const text = [
      rule.provider_name,
      rule.server_key,
      rule.service_slug,
      rule.item_key,
      rule.country_code
    ].join(" ").toLowerCase();

    return matchesFilter && text.includes(search.toLowerCase());
  }), [rules, filter, search]);

  function updateService(service) {
    const found = SERVICES.find(item => item.value === service);
    if (!found) return;

    setForm(old => ({
      ...old,
      service_slug: found.value,
      provider_name: found.provider,
      server_key: found.server,
      currency: "NGN"
    }));
  }

  function resetForm() {
    setForm(INITIAL);
    setEditing(null);
  }

  async function saveRate(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");

    const value = Number(rate);

    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a valid USD to NGN exchange rate.");
      setBusy(false);
      return;
    }

    const { error: updateError } = await supabase
      .from("provider_servers")
      .update({
        usd_ngn_rate: value,
        fx_rate_updated_at: new Date().toISOString()
      })
      .eq("server_key", "server_2");

    setBusy(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setNotice("Server 2 USD to NGN exchange rate saved.");
    await load();
  }

  async function saveRule(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData?.user) {
      setError("Please sign in again as an administrator.");
      setBusy(false);
      return;
    }

    const value = Number(form.markup_value);

    if (!Number.isFinite(value) || value < 0) {
      setError("Enter a valid markup amount.");
      setBusy(false);
      return;
    }

    if (!selectedService) {
      setError("Choose a valid provider and service combination.");
      setBusy(false);
      return;
    }

    const payload = {
      provider_name: form.provider_name,
      server_key: form.server_key,
      service_slug: form.service_slug,
      item_key: form.item_key.trim() || "*",
      country_code: form.country_code.trim().toUpperCase() || "*",
      markup_type: form.markup_type,
      markup_value: value,
      currency: "NGN",
      is_active: Boolean(form.is_active),
      updated_by: authData.user.id
    };

    const result = editing
      ? await supabase
          .from("provider_markup_rules")
          .update(payload)
          .eq("id", editing)
      : await supabase
          .from("provider_markup_rules")
          .insert(payload);

    setBusy(false);

    if (result.error) {
      setError(result.error.message);
      return;
    }

    setNotice(editing
      ? "Markup rule updated successfully."
      : "New markup rule created successfully.");

    resetForm();
    await load();
  }

  function editRule(rule) {
    setForm({
      provider_name: rule.provider_name,
      server_key: rule.server_key,
      service_slug: rule.service_slug,
      item_key: rule.item_key || "*",
      country_code: rule.country_code || "*",
      markup_type: rule.markup_type,
      markup_value: String(rule.markup_value),
      currency: "NGN",
      is_active: rule.is_active
    });

    setEditing(rule.id);
    setNotice("");
    setError("");
  }

  async function toggleRule(rule) {
    setBusy(true);
    setError("");
    setNotice("");

    const { error: updateError } = await supabase
      .from("provider_markup_rules")
      .update({ is_active: !rule.is_active })
      .eq("id", rule.id);

    setBusy(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setNotice(rule.is_active
      ? "Markup rule disabled."
      : "Markup rule enabled.");

    await load();
  }

  async function deleteRule(rule) {
    if (!window.confirm(
      `Delete the ${rule.service_slug} markup rule permanently?`
    )) return;

    setBusy(true);
    setError("");
    setNotice("");

    const { error: deleteError } = await supabase
      .from("provider_markup_rules")
      .delete()
      .eq("id", rule.id);

    setBusy(false);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setNotice("Markup rule deleted.");
    if (editing === rule.id) resetForm();
    await load();
  }

  return (
    <section className="mos-content-card ma-provider-markup mcpm">
      <header className="mcpm-header">
        <div>
          <span className="mcpm-eyebrow">MOSCAT ADMIN CONTROL</span>
          <h2>Provider pricing manager</h2>
          <p>
            Control provider exchange rates, service markups and
            customer selling prices from one place.
          </p>
        </div>
        <button type="button" onClick={load} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </button>
      </header>

      {error && <div className="mcpm-alert mcpm-error">{error}</div>}
      {notice && <div className="mcpm-alert mcpm-success">{notice}</div>}

      <div className="mcpm-stats">
        <article>
          <small>Total rules</small>
          <strong>{stats.total}</strong>
        </article>
        <article>
          <small>Active rules</small>
          <strong>{stats.active}</strong>
        </article>
        <article>
          <small>Disabled rules</small>
          <strong>{stats.disabled}</strong>
        </article>
        <article>
          <small>Proxy rules</small>
          <strong>{stats.proxies}</strong>
        </article>
      </div>

      <section className="mcpm-rate">
        <div>
          <span className="mcpm-eyebrow">SERVER 2 · SMSPOOL</span>
          <h3>USD to NGN exchange rate</h3>
          <p>
            Used to convert SMSPool provider prices into Nigerian naira
            before the customer markup is applied.
          </p>
          {rateUpdated && (
            <small>
              Last updated: {new Date(rateUpdated).toLocaleString()}
            </small>
          )}
        </div>

        <form onSubmit={saveRate}>
          <label>
            Exchange rate
            <div className="mcpm-rate-input">
              <span>₦</span>
              <input
                type="number"
                min="1"
                step="0.01"
                value={rate}
                onChange={e => setRate(e.target.value)}
                placeholder="1600"
                required
              />
            </div>
          </label>
          <button className="mos-primary-btn" disabled={busy}>
            Save exchange rate
          </button>
        </form>
      </section>

      <div className="mcpm-divider" />

      <div className="mcpm-form-heading">
        <div>
          <span className="mcpm-eyebrow">
            {editing ? "EDIT EXISTING RULE" : "CREATE NEW RULE"}
          </span>
          <h3>{editing ? "Update markup" : "Add provider markup"}</h3>
        </div>
        {editing && (
          <button type="button" onClick={resetForm}>
            Cancel editing
          </button>
        )}
      </div>

      <form className="mcpm-form" onSubmit={saveRule}>
        <label className="mcpm-wide">
          Service
          <select
            value={`${form.provider_name}|${form.server_key}|${form.service_slug}`}
            onChange={e => {
              const [provider, server, service] = e.target.value.split("|");
              setForm(old => ({
                ...old,
                provider_name: provider,
                server_key: server,
                service_slug: service,
                currency: "NGN"
              }));
            }}
          >
            {SERVICES.map((service, index) => (
              <option
                key={`${service.provider}-${service.server}-${service.value}-${index}`}
                value={`${service.provider}|${service.server}|${service.value}`}
              >
                {service.label} · {service.provider === "fleexa"
                  ? "Fleexa"
                  : "SMSPool"} · {service.server === "server_1"
                  ? "Server 1"
                  : "Server 2"}
              </option>
            ))}
          </select>
        </label>

        <label>
          Provider
          <input value={form.provider_name} readOnly />
        </label>

        <label>
          Server
          <input
            value={form.server_key === "server_1" ? "Server 1" : "Server 2"}
            readOnly
          />
        </label>

        <label>
          Plan ID / Platform key
          <input
            value={form.item_key}
            onChange={e => setForm(old => ({
              ...old,
              item_key: e.target.value
            }))}
            placeholder="* for all plans"
          />
          <small>
            Use * for every plan or enter an exact provider item ID.
          </small>
        </label>

        <label>
          Country code
          <input
            value={form.country_code}
            onChange={e => setForm(old => ({
              ...old,
              country_code: e.target.value.toUpperCase()
            }))}
            placeholder="* for all countries, e.g. US"
          />
        </label>

        <label>
          Markup method
          <select
            value={form.markup_type}
            onChange={e => setForm(old => ({
              ...old,
              markup_type: e.target.value
            }))}
          >
            <option value="fixed">Fixed NGN amount</option>
            <option value="percent">Percentage of provider cost</option>
          </select>
        </label>

        <label>
          Markup value
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.markup_value}
            onChange={e => setForm(old => ({
              ...old,
              markup_value: e.target.value
            }))}
            placeholder="e.g. 500 or 10"
            required
          />
        </label>

        <label>
          Markup currency
          <input value="NGN" readOnly />
        </label>

        <label className="mcpm-active">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={e => setForm(old => ({
              ...old,
              is_active: e.target.checked
            }))}
          />
          Enable this rule immediately
        </label>

        <div className="mcpm-preview mcpm-wide">
          <span>Markup preview</span>
          <strong>
            {form.markup_type === "percent"
              ? `${Number(form.markup_value || 0)}%`
              : money(form.markup_value)}
          </strong>
          <small>
            This markup is added to the provider price. The customer
            sees the final selling price, not this rule.
          </small>
        </div>

        <div className="mcpm-actions mcpm-wide">
          <button className="mos-primary-btn" disabled={busy}>
            {busy
              ? "Saving..."
              : editing
                ? "Update markup rule"
                : "Create markup rule"}
          </button>
          <button
            type="button"
            className="mos-secondary-btn"
            onClick={resetForm}
            disabled={busy}
          >
            Clear form
          </button>
        </div>
      </form>

      <div className="mcpm-divider" />

      <div className="mcpm-list-heading">
        <div>
          <span className="mcpm-eyebrow">PRICING CONFIGURATION</span>
          <h3>Saved markup rules</h3>
        </div>
        <strong>{visibleRules.length} rules</strong>
      </div>

      <div className="mcpm-toolbar">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search provider, service, plan or country..."
        />
        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">All rules</option>
          <option value="active">Active only</option>
          <option value="disabled">Disabled only</option>
        </select>
      </div>

      {loading ? (
        <div className="mcpm-empty">Loading pricing rules...</div>
      ) : visibleRules.length === 0 ? (
        <div className="mcpm-empty">
          No matching markup rules. Create a rule above.
        </div>
      ) : (
        <div className="mcpm-rules">
          {visibleRules.map(rule => (
            <article className="mcpm-rule" key={rule.id}>
              <div className="mcpm-rule-main">
                <div className="mcpm-rule-title">
                  <strong>{rule.service_slug.replaceAll("-", " ")}</strong>
                  <span className={rule.is_active ? "is-on" : "is-off"}>
                    {rule.is_active ? "ACTIVE" : "DISABLED"}
                  </span>
                </div>

                <p>
                  {rule.provider_name} ·{" "}
                  {rule.server_key === "server_1" ? "Server 1" : "Server 2"}
                </p>

                <small>
                  Plan: {rule.item_key || "*"} · Country:{" "}
                  {rule.country_code || "*"}
                </small>

                <div className="mcpm-rule-value">
                  {rule.markup_type === "percent"
                    ? `${rule.markup_value}% markup`
                    : `${money(rule.markup_value)} fixed markup`}
                </div>
              </div>

              <div className="mcpm-rule-actions">
                <button type="button" onClick={() => editRule(rule)}>
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => toggleRule(rule)}
                  disabled={busy}
                >
                  {rule.is_active ? "Disable" : "Enable"}
                </button>
                <button
                  type="button"
                  className="mcpm-delete"
                  onClick={() => deleteRule(rule)}
                  disabled={busy}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <footer className="mcpm-footer">
        <strong>Pricing rule guidance</strong>
        <p>
          Use * for a general rule. Use an exact plan ID and country
          code for a more specific rule. Avoid creating overlapping
          rules with the same specificity.
        </p>
        <p>
          Fleexa proxy prices are NGN. SMSPool prices are converted
          using the Server 2 exchange rate. Always check the live
          customer catalogue after changing a markup rule.
        </p>
      </footer>
    </section>
  );
}
