
import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";

const networks = [
  { id: 1, name: "MTN" },
  { id: 2, name: "Glo" },
  { id: 3, name: "Airtel" },
  { id: 4, name: "9Mobile" }
];

export default function BillServicePanel({ service }) {
  const [catalog, setCatalog] = useState([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState(null);
  const [verified, setVerified] = useState(null);

  const [form, setForm] = useState({
    network: "1",
    phone_number: "",
    amount: "",
    plan: "",
    company: "",
    meter_no: "",
    meter_type: "prepaid",
    biller_code: "",
    customer_id: ""
  });

  const set = (key, value) =>
    setForm(old => ({ ...old, [key]: value }));

  async function call(action, payload = {}) {
    const { data, error } = await supabase.functions.invoke(
      "moscat-bigisub-bills",
      { body: { action, ...payload } }
    );
    if (error) throw new Error(error.message);
    if (!data?.success) throw new Error(data?.message || "Request failed.");
    return data;
  }

  useEffect(() => {
    let active = true;

    async function load() {
      const kind = {
        "airtime": "airtime_networks",
        "data-bundles": "data_plans",
        "electricity": "electricity_providers",
        "betting-funding": "betting_billers"
      }[service];

      if (!kind) return;

      try {
        setBusy(true);
        const response = await call("catalog", { kind });
        if (!active) return;

        let rows = response.data;
        if (kind === "electricity_providers") {
          rows = rows?.providers || [];
        }
        if (kind === "betting_billers") {
          rows = Array.isArray(rows) ? rows : rows?.billers || [];
        }
        setCatalog(Array.isArray(rows) ? rows : []);
      } catch (e) {
        if (active) setNotice(e.message);
      } finally {
        if (active) setBusy(false);
      }
    }

    load();
    return () => { active = false; };
  }, [service]);

  const plans = useMemo(() =>
    catalog.filter(p =>
      Number(p.network) === Number(form.network) &&
      p.plan_disabled !== true &&
      p.disabled !== true
    ), [catalog, form.network]);

  async function verifyAccount() {
    setBusy(true);
    setNotice("");
    setVerified(null);
    try {
      let response;

      if (service === "electricity") {
        response = await call("electricity_verify", {
          company: form.company,
          meter_no: form.meter_no,
          meter_type: form.meter_type
        });
      } else {
        response = await call("betting_validate", {
          biller_code: form.biller_code,
          customer_id: form.customer_id
        });
      }

      setVerified(response.data);
      setNotice(
        "Account verified: " +
        (response.data?.customer_name || "Customer confirmed")
      );
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function purchase(e) {
    e.preventDefault();
    if (!window.confirm("Confirm this payment from your MOSCAT wallet?")) return;

    setBusy(true);
    setNotice("");
    setResult(null);

    try {
      const payload = {
        service,
        request_id: crypto.randomUUID()
      };

      if (service === "airtime") {
        Object.assign(payload, {
          network: Number(form.network),
          phone_number: form.phone_number,
          amount: Number(form.amount)
        });
      }

      if (service === "data-bundles") {
        Object.assign(payload, {
          network: Number(form.network),
          plan: Number(form.plan),
          phone_number: form.phone_number
        });
      }

      if (service === "electricity") {
        if (!verified) throw new Error("Verify the meter first.");
        Object.assign(payload, {
          company: form.company,
          meter_no: form.meter_no,
          meter_type: form.meter_type,
          phone_number: form.phone_number,
          amount: Number(form.amount)
        });
      }

      if (service === "betting-funding") {
        if (!verified) throw new Error("Verify the betting account first.");
        Object.assign(payload, {
          biller_code: form.biller_code,
          customer_id: form.customer_id,
          amount: Number(form.amount)
        });
      }

      const response = await call("purchase", payload);
      setResult(response);
      setNotice(response.message || "Payment submitted.");
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }

  const field = (label, key, type = "text", props = {}) => (
    <label className="mos-bill-field">
      {label}
      <input
        type={type}
        value={form[key]}
        onChange={e => set(key, e.target.value)}
        required
        {...props}
      />
    </label>
  );

  const select = (label, key, rows, valueKey, labelKey) => (
    <label className="mos-bill-field">
      {label}
      <select
        value={form[key]}
        onChange={e => {
          set(key, e.target.value);
          setVerified(null);
        }}
        required
      >
        <option value="">Choose {label.toLowerCase()}</option>
        {rows.map((row, i) => (
          <option key={row[valueKey] ?? i} value={row[valueKey]}>
            {row[labelKey]}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <section className="mos-content-card mos-bill-panel">
      <h2>{service === "airtime" ? "Buy Airtime" :
        service === "data-bundles" ? "Buy Data" :
        service === "electricity" ? "Pay Electricity" :
        "Fund Betting Account"}</h2>

      {busy && <p className="mos-loading">Please wait…</p>}
      {notice && <p className="mos-message" role="status">{notice}</p>}

      <form className="mos-promo-form" onSubmit={purchase}>
        {(service === "airtime" || service === "data-bundles") &&
          select("Network", "network", networks, "id", "name")}

        {service === "airtime" && <>
          {field("Phone number", "phone_number", "tel",
            { placeholder: "08012345678", maxLength: 11 })}
          {field("Amount (₦)", "amount", "number", { min: 25, step: 1 })}
        </>}

        {service === "data-bundles" && <>
          {select("Data plan", "plan", plans, "id",
            "size")}
          {field("Phone number", "phone_number", "tel",
            { placeholder: "08012345678", maxLength: 11 })}
          {form.plan && <p className="mos-form-note">
            Selected plan price: ₦{Number(
              plans.find(p => String(p.id) === form.plan)?.amount || 0
            ).toLocaleString()}
          </p>}
        </>}

        {service === "electricity" && <>
          {select("Electricity provider", "company", catalog, "code", "name")}
          {field("Meter number", "meter_no", "text",
            { minLength: 10, maxLength: 15 })}
          <label className="mos-bill-field">
            Meter type
            <select value={form.meter_type}
              onChange={e => { set("meter_type", e.target.value); setVerified(null); }}>
              <option value="prepaid">Prepaid</option>
              <option value="postpaid">Postpaid</option>
            </select>
          </label>
          <button type="button" className="mos-secondary-btn"
            disabled={busy || !form.company || !form.meter_no}
            onClick={verifyAccount}>Verify meter</button>
          {verified && <p className="mos-form-note">
            Verified customer: {verified.customer_name}
          </p>}
          {field("Phone number", "phone_number", "tel",
            { placeholder: "08012345678", maxLength: 11 })}
          {field("Amount (₦)", "amount", "number", { min: 500 })}
        </>}

        {service === "betting-funding" && <>
          {select("Betting platform", "biller_code", catalog, "code", "name")}
          {field("Betting account ID", "customer_id")}
          <button type="button" className="mos-secondary-btn"
            disabled={busy || !form.biller_code || !form.customer_id}
            onClick={verifyAccount}>Verify account</button>
          {verified && <p className="mos-form-note">
            Verified customer: {verified.customer_name}
          </p>}
          {field("Amount (₦)", "amount", "number", { min: 1 })}
        </>}

        <button className="mos-primary-btn" disabled={busy ||
          (service === "electricity" && !verified) ||
          (service === "betting-funding" && !verified)}>
          {busy ? "Processing…" : "Continue payment"}
        </button>
      </form>

      {result && <div className="mos-bill-result">
        <b>Transaction status: {result.status}</b>
        <p>Reference: {result.reference}</p>
        {result.provider_reference &&
          <p>Provider reference: {result.provider_reference}</p>}
        {result.result?.token &&
          <p>Electricity token: <strong>{result.result.token}</strong></p>}
        {result.result?.units && <p>Units: {result.result.units}</p>}
        {result.amount != null &&
          <p>Wallet debit: ₦{Number(result.amount).toLocaleString()}</p>}
      </div>}

      <p className="mos-form-note">
        Confirm the recipient details before payment. A transaction still
        processing must not be submitted again.
      </p>
    </section>
  );
}
