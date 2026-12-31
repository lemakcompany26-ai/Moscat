
import React, { useEffect, useState, useCallback } from "react";
import InnerPage from "../components/InnerPage";
import { adminSupabase as supabase } from "../lib/adminSupabase";
import { services as localServices } from "../data/services";
import AdminProviderMarkup from "../components/AdminProviderMarkup";

const NEW_SERVICES = [
  { slug: "bulk-sms", name: "Bulk SMS", category: "communications", display_order: 41 },
  { slug: "smm", name: "SMM Panel", category: "digital-services", display_order: 8 },
  { slug: "travel-tickets", name: "Travel & Tickets", category: "travel", display_order: 42 }
];

const blankPrice = {
  service_slug: "bulk-sms",
  item_key: "default",
  title: "",
  country_code: "",
  currency: "NGN",
  selling_price: "",
  is_active: true
};

const blankRule = {
  server_id: "",
  service_slug: "sms-otp",
  country_code: "US",
  platform_key: "WhatsApp",
  reservation_minutes: 3,
  default_selling_price: "",
  currency: "NGN",
  is_active: true
};

const money = n => "₦" + Number(n || 0).toLocaleString("en-NG");

export default function AdminServices() {
  const [services, setServices] = useState([]);
  const [prices, setPrices] = useState([]);
  const [servers, setServers] = useState([]);
  const [rules, setRules] = useState([]);
  const [price, setPrice] = useState(blankPrice);
  const [rule, setRule] = useState(blankRule);
  const [editPrice, setEditPrice] = useState(null);
  const [editRule, setEditRule] = useState(null);
  const [tab, setTab] = useState("prices");
  const [busy, setBusy] = useState(false);
  const [busyService, setBusyService] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setBusy(true);
    setNotice("");
    try {
      const [s, p, v, r] = await Promise.all([
        supabase.from("service_catalog").select("*").order("display_order"),
        supabase.from("service_prices").select("*").order("service_slug").order("title"),
        supabase.from("provider_servers").select("*").order("server_key"),
        supabase.from("provider_service_rules").select("*").order("service_slug")
      ]);

      const error = s.error || p.error || v.error || r.error;
      if (error) throw error;

      const source = s.data?.length
        ? s.data
        : localServices.map(x => ({ ...x, is_active: true }));

      const merged = [...source];
      NEW_SERVICES.forEach(item => {
        if (!merged.some(x => x.slug === item.slug)) {
          merged.push({ ...item, is_active: true });
        }
      });

      setServices(merged.sort((a, b) =>
        Number(a.display_order || 999) - Number(b.display_order || 999)
      ));
      setPrices(p.data || []);
      setServers(v.data || []);
      setRules(r.data || []);
    } catch (error) {
      setNotice(error.message || "Could not load service settings.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function savePrice(e) {
    e.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw Error("Please sign in again.");

      const payload = {
        ...price,
        item_key: price.item_key.trim(),
        title: price.title.trim(),
        country_code: price.country_code.trim().toUpperCase() || null,
        selling_price: Number(price.selling_price),
        updated_by: user.id
      };

      const query = editPrice
        ? supabase.from("service_prices").update(payload).eq("id", editPrice)
        : supabase.from("service_prices").insert(payload);

      const { error } = await query;
      if (error) throw error;

      setNotice("Service price saved.");
      setPrice(blankPrice);
      setEditPrice(null);
      await load();
    } catch (error) {
      setNotice(error.message || "Could not save service price.");
    } finally {
      setBusy(false);
    }
  }

  async function saveRule(e) {
    e.preventDefault();
    if (!rule.server_id) {
      setNotice("Select a server first.");
      return;
    }

    setBusy(true);
    setNotice("");
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw Error("Please sign in again.");

      const payload = {
        ...rule,
        country_code: rule.country_code.trim().toUpperCase() || null,
        platform_key: rule.platform_key.trim() || null,
        reservation_minutes: Number(rule.reservation_minutes),
        default_selling_price: Number(rule.default_selling_price),
        updated_by: user.id
      };

      const query = editRule
        ? supabase.from("provider_service_rules").update(payload).eq("id", editRule)
        : supabase.from("provider_service_rules").insert(payload);

      const { error } = await query;
      if (error) throw error;

      setNotice("OTP pricing rule saved.");
      setRule(blankRule);
      setEditRule(null);
      await load();
    } catch (error) {
      setNotice(error.message || "Could not save OTP rule.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleService(item) {
    if (!item?.slug || busyService) return;
    const next = !item.is_active;
    setBusyService(item.slug);
    setNotice("");

    try {
      const { data, error } = await supabase.functions.invoke(
        "moscat-admin-user-control",
        {
          body: {
            action: "global_service_access",
            service_slug: item.slug,
            is_active: next
          }
        }
      );

      if (error) throw error;
      if (!data?.success) throw Error(data?.message || "Service update failed.");

      const saved = data.details?.is_active;
      if (saved !== next) {
        throw Error("The backend did not confirm the requested service status.");
      }

      setServices(old => old.map(service =>
        service.slug === item.slug
          ? { ...service, is_active: saved }
          : service
      ));
      setNotice(`${item.name} is now ${saved ? "enabled" : "disabled"} globally.`);
      await load();
    } catch (error) {
      setNotice("Could not update service: " + (error.message || "Unknown error"));
    } finally {
      setBusyService("");
    }
  }

  async function togglePrice(item) {
    setBusy(true);
    const { error } = await supabase.from("service_prices")
      .update({ is_active: !item.is_active }).eq("id", item.id);
    setNotice(error ? error.message : "Price status updated.");
    setBusy(false);
    if (!error) await load();
  }

  async function removePrice(id) {
    if (!window.confirm("Delete this price record?")) return;
    const { error } = await supabase.from("service_prices").delete().eq("id", id);
    setNotice(error ? error.message : "Price record deleted.");
    if (!error) await load();
  }

  function editExistingPrice(item) {
    setPrice({
      ...item,
      selling_price: String(item.selling_price),
      country_code: item.country_code || ""
    });
    setEditPrice(item.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function editExistingRule(item) {
    setRule({
      ...item,
      default_selling_price: String(item.default_selling_price),
      country_code: item.country_code || "",
      platform_key: item.platform_key || ""
    });
    setEditRule(item.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const serviceName = slug =>
    services.find(s => s.slug === slug)?.name || slug;

  return (
    <InnerPage
      title="Service Pricing & Controls"
      desc="Manage service prices, OTP rules, service visibility and provider markup."
    >
      <div className="ma-pricing">
        <div className="ma-pricing-tabs">
          <button type="button" className={tab === "prices" ? "active" : ""}
            onClick={() => setTab("prices")}>All service prices</button>
          <button type="button" className={tab === "otp" ? "active" : ""}
            onClick={() => setTab("otp")}>OTP country pricing</button>
          <button type="button" className={tab === "catalog" ? "active" : ""}
            onClick={() => setTab("catalog")}>Service controls</button>
        </div>

        <div className="ma-pricing-toolbar">
          <button type="button" onClick={load} disabled={busy || !!busyService}>
            {busy ? "Refreshing…" : "Refresh service settings"}
          </button>
        </div>

        {notice && <p className="mos-message" role="status">{notice}</p>}

        {tab === "prices" && <>
          <section className="mos-content-card">
            <h2>{editPrice ? "Edit selling price" : "Add service price"}</h2>
            <form className="ma-price-form" onSubmit={savePrice}>
              <label>Service
                <select value={price.service_slug}
                  onChange={e => setPrice({ ...price, service_slug: e.target.value })}>
                  {services.map(s => <option key={s.slug} value={s.slug}>{s.name}</option>)}
                </select>
              </label>

              <label>Item key
                <input required value={price.item_key}
                  onChange={e => setPrice({ ...price, item_key: e.target.value })}
                  placeholder="e.g. default or whatsapp-us" />
              </label>

              <label>Display name
                <input required value={price.title}
                  onChange={e => setPrice({ ...price, title: e.target.value })}
                  placeholder="Customer-facing price label" />
              </label>

              <label>Country code
                <input maxLength="2" value={price.country_code}
                  onChange={e => setPrice({ ...price, country_code: e.target.value.toUpperCase() })}
                  placeholder="US, NG or blank" />
              </label>

              <label>Currency
                <select value={price.currency}
                  onChange={e => setPrice({ ...price, currency: e.target.value })}>
                  <option>NGN</option><option>USD</option>
                </select>
              </label>

              <label>Selling price
                <input required type="number" min="0" step="0.01"
                  value={price.selling_price}
                  onChange={e => setPrice({ ...price, selling_price: e.target.value })} />
              </label>

              <label className="ma-check">
                <input type="checkbox" checked={price.is_active}
                  onChange={e => setPrice({ ...price, is_active: e.target.checked })} />
                Visible to customers
              </label>

              <div className="ma-form-actions">
                <button className="mos-primary-btn" disabled={busy}>
                  {editPrice ? "Update price" : "Save price"}
                </button>
                {editPrice && <button type="button" className="mos-secondary-btn"
                  onClick={() => { setEditPrice(null); setPrice(blankPrice); }}>
                  Cancel edit
                </button>}
              </div>
            </form>
          </section>

          <section className="mos-content-card">
            <h2>Configured prices <span className="ma-count">{prices.length}</span></h2>
            {!prices.length ? <p>No custom service prices have been added yet.</p> :
              prices.map(item => (
                <article className="ma-price-row" key={item.id}>
                  <div>
                    <b>{item.title}</b>
                    <small>{serviceName(item.service_slug)} · {item.item_key} · {item.country_code || "All countries"}</small>
                  </div>
                  <strong>{item.currency === "NGN"
                    ? money(item.selling_price)
                    : `${item.currency} ${Number(item.selling_price).toLocaleString()}`}</strong>
                  <div className="ma-row-actions">
                    <button type="button" onClick={() => editExistingPrice(item)}>Edit</button>
                    <button type="button" onClick={() => togglePrice(item)}>
                      {item.is_active ? "Disable" : "Enable"}
                    </button>
                    <button type="button" onClick={() => removePrice(item.id)}>Delete</button>
                  </div>
                </article>
              ))
            }
          </section>
        </>}

        {tab === "otp" && <>
          <section className="mos-content-card">
            <h2>{editRule ? "Edit OTP pricing rule" : "Add OTP server price rule"}</h2>
            <p className="mc-muted">Set customer prices for a server, country and platform.</p>
            <form className="ma-price-form" onSubmit={saveRule}>
              <label>Server
                <select required value={rule.server_id}
                  onChange={e => setRule({ ...rule, server_id: e.target.value })}>
                  <option value="">Choose server</option>
                  {servers.map(s => <option key={s.id} value={s.id}>
                    {s.display_name} · {s.country_scope}
                  </option>)}
                </select>
              </label>

              <label>Service
                <select value={rule.service_slug}
                  onChange={e => setRule({ ...rule, service_slug: e.target.value })}>
                  <option value="sms-otp">SMS OTP</option>
                  <option value="number-rentals">Number Rentals</option>
                  <option value="email-otp">Email OTP</option>
                </select>
              </label>

              <label>Country code
                <input value={rule.country_code}
                  onChange={e => setRule({ ...rule, country_code: e.target.value.toUpperCase() })}
                  placeholder="US" />
              </label>

              <label>Platform
                <input value={rule.platform_key}
                  onChange={e => setRule({ ...rule, platform_key: e.target.value })}
                  placeholder="WhatsApp" />
              </label>

              <label>Reservation minutes
                <input type="number" min="1" max="60" required
                  value={rule.reservation_minutes}
                  onChange={e => setRule({ ...rule, reservation_minutes: e.target.value })} />
              </label>

              <label>Selling price (₦)
                <input type="number" min="0" step="0.01" required
                  value={rule.default_selling_price}
                  onChange={e => setRule({ ...rule, default_selling_price: e.target.value })} />
              </label>

              <label>Currency
                <select value={rule.currency}
                  onChange={e => setRule({ ...rule, currency: e.target.value })}>
                  <option>NGN</option><option>USD</option>
                </select>
              </label>

              <label className="ma-check">
                <input type="checkbox" checked={rule.is_active}
                  onChange={e => setRule({ ...rule, is_active: e.target.checked })} />
                Rule active
              </label>

              <div className="ma-form-actions">
                <button className="mos-primary-btn" disabled={busy}>
                  {editRule ? "Update rule" : "Save OTP rule"}
                </button>
                {editRule && <button type="button" className="mos-secondary-btn"
                  onClick={() => { setEditRule(null); setRule(blankRule); }}>
                  Cancel
                </button>}
              </div>
            </form>
          </section>

          <section className="mos-content-card">
            <h2>OTP pricing rules</h2>
            {!rules.length ? <p>No OTP pricing rules configured.</p> :
              rules.map(item => (
                <article className="ma-price-row" key={item.id}>
                  <div>
                    <b>{item.platform_key || "All platforms"} · {item.country_code || "All countries"}</b>
                    <small>
                      {serviceName(item.service_slug)} · {servers.find(s => s.id === item.server_id)?.display_name || "Server"} · {item.reservation_minutes} min
                    </small>
                  </div>
                  <strong>{money(item.default_selling_price)}</strong>
                  <div className="ma-row-actions">
                    <button type="button" onClick={() => editExistingRule(item)}>Edit</button>
                    <button type="button" onClick={async () => {
                      const { error } = await supabase.from("provider_service_rules")
                        .update({ is_active: !item.is_active }).eq("id", item.id);
                      setNotice(error ? error.message : "Rule updated.");
                      if (!error) await load();
                    }}>
                      {item.is_active ? "Disable" : "Enable"}
                    </button>
                  </div>
                </article>
              ))
            }
          </section>
        </>}

        {tab === "catalog" && <section className="mos-content-card">
          <h2>Customer service visibility</h2>
          <p className="mc-muted">Enable or hide each service across MOSCAT.</p>
          {services.map(s => {
            const pending = busyService === s.slug;
            const isNew = NEW_SERVICES.some(x => x.slug === s.slug);
            return (
              <article className="ma-price-row" key={s.slug}>
                <div>
                  <b>{s.name}</b>
                  <small>{s.category} · {s.slug}{isNew ? " · New service" : ""}</small>
                </div>
                <span className={s.is_active ? "promo-on" : "promo-off"}>
                  {s.is_active ? "ACTIVE" : "HIDDEN"}
                </span>
                <button type="button" disabled={!!busyService}
                  onClick={() => toggleService(s)}>
                  {pending ? "Saving…" : s.is_active ? "Hide service" : "Show service"}
                </button>
              </article>
            );
          })}
          <p className="mc-muted">
            Global controls affect all customers. Individual customer access is managed in Admin Customers.
          </p>
        </section>}

        <AdminProviderMarkup />
      </div>
    </InnerPage>
  );
}
