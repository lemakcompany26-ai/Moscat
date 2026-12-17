
import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { services } from "../data/services";
import { supabase } from "../lib/supabase";
import { fleexa, getProviderRows } from "../lib/providerApi";

const platforms = ["WhatsApp","TikTok","Telegram","Facebook","Instagram","Google","Other"];

function labelOf(row) {
  if (typeof row === "string") return row;
  return row?.name || row?.serviceName || row?.service_name ||
    row?.title || row?.label || row?.app || row?.id || "Available option";
}

function money(value) {
  const n = Number(value);
  return Number.isFinite(n) ? `₦${n.toLocaleString()}` : String(value ?? "Price unavailable");
}

function DataRows({ rows }) {
  if (!rows?.length) return <p className="mos-empty">No catalogue items returned.</p>;
  return (
    <div className="mos-content-card">
      {rows.map((row, i) => (
        <div className="mos-admin-service" key={row?.id || row?.code || i}>
          <span>{labelOf(row)}</span>
          <small>
            {row?.selling_price != null ? money(row.selling_price) :
             row?.price != null ? money(row.price) :
             row?.country_name || row?.country || row?.duration || "Provider catalogue item"}
          </small>
        </div>
      ))}
    </div>
  );
}

export default function ServicePage() {
  const { slug } = useParams();
  const service = services.find(x => x.slug === slug);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [rows, setRows] = useState([]);
  const [extraRows, setExtraRows] = useState([]);
  const [platform, setPlatform] = useState("WhatsApp");
  const [server, setServer] = useState("server_1");
  const [country, setCountry] = useState("US");
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({
    full_name: "", email: "", country_code: "NG",
    purpose: "", requested_currency: "USD",
    requested_limit: ""
  });

  useEffect(() => {
    let active = true;
    setRows([]);
    setExtraRows([]);
    setNotice("");

    async function load() {
      setBusy(true);
      try {
        if (slug === "sms-otp") {
          const data = await fleexa.usApps();
          if (active) setRows(getProviderRows(data));
        } else if (slug === "number-rentals") {
          const [areas, durations] = await Promise.all([
            fleexa.rentalAreas(),
            fleexa.rental4Durations()
          ]);
          if (active) {
            setRows(getProviderRows(areas));
            setExtraRows(getProviderRows(durations));
          }
        } else if (slug === "email-otp") {
          const data = await fleexa.emailProducts();
          if (active) setRows(getProviderRows(data));
        } else if (slug === "residential-proxies") {
          const { data, error } = await supabase
            .from("proxy_inventory")
            .select("id,country_name,country_code,region,ip_address,port,protocol,plan_name,duration_label,selling_price,currency")
            .eq("status", "available")
            .order("created_at", { ascending: false })
            .limit(100);
          if (error) throw error;
          if (active) setRows(data || []);
        } else if (slug === "virtual-usd-cards") {
          const { data, error } = await supabase
            .from("virtual_card_products")
            .select("id,name,currency,selling_fee,funding_min,funding_max,application_fields")
            .eq("is_active", true)
            .order("created_at", { ascending: false });
          if (error) throw error;
          if (active) setProducts(data || []);
        }
      } catch (e) {
        if (active) setNotice(e.message || "Could not load this service catalogue.");
      } finally {
        if (active) setBusy(false);
      }
    }

    load();
    return () => { active = false; };
  }, [slug]);

  useEffect(() => {
    if (slug !== "sms-otp" || server !== "server_1") return;
    let active = true;
    fleexa.usPrices(platform)
      .then(data => { if (active) setExtraRows(getProviderRows(data)); })
      .catch(e => { if (active) setNotice(e.message); });
    return () => { active = false; };
  }, [slug, server, platform]);

  if (!service) {
    return <main className="mos-service-page"><h1>Service not found</h1><Link to="/services">Back to services</Link></main>;
  }

  async function applyForCard(e) {
    e.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Please sign in first.");
      if (!products.length) throw new Error("Card products and prices have not been configured by the administrator yet.");

      const product = products.find(p => p.currency === form.requested_currency) || products[0];
      const { error } = await supabase.from("virtual_card_applications").insert({
        user_id: auth.user.id,
        product_id: product.id,
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        country_code: form.country_code,
        purpose: form.purpose.trim(),
        requested_currency: form.requested_currency,
        requested_limit: form.requested_limit ? Number(form.requested_limit) : null,
        quoted_fee: Number(product.selling_fee || 0) + 800
      });
      if (error) throw error;
      setNotice("Your virtual-card application has been submitted.");
      setForm({ full_name:"", email:"", country_code:"NG", purpose:"", requested_currency:"USD", requested_limit:"" });
    } catch (e) {
      setNotice(e.message || "Application could not be submitted.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mos-service-page">
      <div className="mos-service-breadcrumb">
        <Link to="/">Home</Link> / <Link to="/services">Services</Link> / {service.name}
      </div>

      <section className="mos-detail-hero">
        <span className="mos-service-icon">{service.icon}</span>
        <span className="mos-eyebrow">{service.category}</span>
        <h1>{service.name}</h1>
        <p>{service.description}</p>
      </section>

      {notice && <p className="mos-message" role="status">{notice}</p>}
      {busy && <p className="mos-loading">Loading service information…</p>}

      {slug === "sms-otp" && (
        <section className="mos-content-card">
          <h2>Choose your SMS server</h2>
          <div className="mos-quick-grid">
            <button type="button" className="mos-primary-btn" onClick={() => {setServer("server_1");setCountry("US");}}>
              Server 1 · United States · 3 minutes
            </button>
            <button type="button" disabled className="mos-secondary-btn">
              Server 2 · International · 10 minutes · SMSPool connection pending
            </button>
          </div>
          <label>Country
            <select value={country} onChange={e => setCountry(e.target.value)}>
              <option value="US">United States</option>
            </select>
          </label>
          <label>Platform
            <select value={platform} onChange={e => setPlatform(e.target.value)}>
              {platforms.map(p => <option key={p}>{p}</option>)}
              {rows.map((r,i) => <option key={`provider-${i}`} value={labelOf(r)}>{labelOf(r)}</option>)}
            </select>
          </label>
          <p className="mos-form-note">WhatsApp is selected first. The live Fleexa app and price catalogue is shown below. Ordering remains disabled until secure wallet and order processing is deployed.</p>
          <h3>Available provider apps</h3>
          <DataRows rows={rows} />
          <h3>Current catalogue prices</h3>
          <DataRows rows={extraRows} />
        </section>
      )}

      {slug === "number-rentals" && (
        <section className="mos-content-card">
          <h2>Fleexa rental areas</h2>
          <DataRows rows={rows} />
          <h3>Available rental durations</h3>
          <DataRows rows={extraRows} />
          <p className="mos-form-note">Rental checkout will be enabled after order, expiry and refund processing is connected.</p>
        </section>
      )}

      {slug === "email-otp" && (
        <section className="mos-content-card">
          <h2>Available email products</h2>
          <DataRows rows={rows} />
          <p className="mos-form-note">Email purchase is not enabled until the secure order backend is ready.</p>
        </section>
      )}

      {slug === "residential-proxies" && (
        <section className="mos-content-card">
          <h2>Available proxy inventory</h2>
          <DataRows rows={rows} />
          <p className="mos-form-note">IP, port, protocol and selling price are shown only when inventory is available in MOSCAT.</p>
        </section>
      )}

      {slug === "virtual-usd-cards" && (
        <section className="mos-content-card">
          <h2>Virtual card application</h2>
          <p>Application fee: ₦800. Card issuance prices must be configured by the administrator before applications can be submitted.</p>
          <DataRows rows={products} />
          <form className="mos-promo-form" onSubmit={applyForCard}>
            <label>Full name<input required value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})}/></label>
            <label>Email<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label>
            <label>Country code<input required maxLength="2" value={form.country_code} onChange={e=>setForm({...form,country_code:e.target.value.toUpperCase()})}/></label>
            <label>Card currency
              <select value={form.requested_currency} onChange={e=>setForm({...form,requested_currency:e.target.value})}>
                <option value="USD">USD</option><option value="NGN">NGN</option>
              </select>
            </label>
            <label>Requested card limit<input type="number" min="1" value={form.requested_limit} onChange={e=>setForm({...form,requested_limit:e.target.value})}/></label>
            <label>Purpose<textarea required value={form.purpose} onChange={e=>setForm({...form,purpose:e.target.value})}/></label>
            <button className="mos-primary-btn" disabled={busy || !products.length}>Submit application</button>
          </form>
        </section>
      )}

      {["airtime","data-bundles","betting-funding","electricity"].includes(slug) && (
        <section className="mos-content-card">
          <h2>{service.name} provider setup</h2>
          <p>These services are assigned to Bigisub, but the authenticated Bigisub Edge Function and its verified endpoint schemas have not yet been connected to this frontend.</p>
          <p className="mos-form-note">No payment will be taken and no transaction will be simulated here.</p>
        </section>
      )}

      {!["sms-otp","number-rentals","email-otp","residential-proxies","virtual-usd-cards","airtime","data-bundles","betting-funding","electricity"].includes(slug) && (
        <section className="mos-content-card">
          <h2>Service information</h2>
          <p>This service is listed in MOSCAT. Its provider workflow will appear when its backend integration is configured.</p>
        </section>
      )}

      <p><Link to="/services">← Back to all services</Link></p>
    </main>
  );
}
