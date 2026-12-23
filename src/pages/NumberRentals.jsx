
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RefreshCw, Globe2, ShieldCheck, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import InnerPage from "../components/InnerPage";
import { otpCatalog, otpRows, otpName, otpCountryName, otpFlag } from "../lib/otpApi";
import { otpOrderAction, newOtpRequestKey } from "../lib/otpOrders";
import "./NumberRentals.css";

const MONTHS = [1,2,3,4,5,6], PAGE_SIZE = 20;
const money = n => "₦" + Number(n || 0).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2});
const num = v => { const n = Number(String(v ?? "").replace(/,/g,"").replace(/[^0-9.-]/g,"")); return Number.isFinite(n) ? n : 0; };
const monthOf = x => Number(String(x?.months ?? x?.time ?? x?.duration ?? x?.label ?? x?.name ?? x?.id ?? "").match(/\d+/)?.[0] || 0);
const priceOf = x => num(x?.selling_price_ngn ?? x?.selling_price ?? x?.price_ngn ?? x?.price ?? x?.amount_ngn ?? x?.amount ?? x?.cost);
const rowsOf = x => Array.isArray(x?.duration_prices) ? x.duration_prices : [];
const durationOf = (x,m) => rowsOf(x).find(r => monthOf(r) === m);
const areaCode = x => String(x?.area_code ?? x?.areaCode ?? x?.code ?? x?.id ?? "");
const rentalId = x => String(x?.rental_id ?? x?.ID ?? x?.id ?? x?.country_id ?? "");
const countryCode = x => String(x?.country_code ?? x?.iso ?? x?.iso2 ?? x?.short_name ?? x?.code ?? "").toUpperCase();
const available = r => !!r && priceOf(r) > 0 && r.available === true && (r.stock == null || Number(r.stock) > 0);

function Pages({page,total,onChange}) {
  const count = Math.ceil(total/PAGE_SIZE);
  if (count <= 1) return null;
  return <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,marginTop:16}}>
    <button disabled={page===1} onClick={()=>onChange(page-1)}>← Previous</button>
    <small>Page {page} / {count} · {total} listings</small>
    <button disabled={page===count} onClick={()=>onChange(page+1)}>Next →</button>
  </div>;
}

export default function NumberRentals() {
  const navigate = useNavigate();
  const [server,setServer] = useState("server_1");
  const [step,setStep] = useState("platform");
  const [platforms,setPlatforms] = useState([]);
  const [areas,setAreas] = useState([]);
  const [countries,setCountries] = useState([]);
  const [platform,setPlatform] = useState("");
  const [area,setArea] = useState(null);
  const [country,setCountry] = useState(null);
  const [duration,setDuration] = useState(1);
  const [terms,setTerms] = useState([]);
  const [policy,setPolicy] = useState("");
  const [accepted,setAccepted] = useState([]);
  const [loading,setLoading] = useState(false);
  const [buying,setBuying] = useState(false);
  const [notice,setNotice] = useState("");
  const [search,setSearch] = useState("");
  const [page,setPage] = useState(1);

  const selected = server === "server_1" ? area : country;
  const quote = durationOf(selected,duration);
  const required = terms.filter(t=>t.required !== false);
  const allAccepted = required.length > 0 && required.every(t=>accepted.includes(t.id));

  const listings = useMemo(()=>{
    const source = step === "platform" ? platforms : step === "areas" ? areas : countries;
    return source.filter(x => (step === "country" ? otpCountryName(x) : otpName(x)).toLowerCase().includes(search.toLowerCase()));
  },[step,platforms,areas,countries,search]);

  const visible = listings.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);

  async function loadTerms() {
    try {
      const d = await otpOrderAction("rental_terms");
      setTerms(Array.isArray(d.regulations) ? d.regulations : []);
      setPolicy(d.policy_version || "");
    } catch {
      setTerms([]);
      setPolicy("");
      setNotice("Rental terms could not be loaded. Refresh and retry.");
    }
  }

  async function loadServer(key) {
    setLoading(true); setNotice(""); setSearch(""); setPage(1); setAccepted([]);
    setArea(null); setCountry(null); setAreas([]);
    try {
      const d = await otpCatalog(key,"number-rentals");
      if (key === "server_1") {
        setPlatforms(otpRows(d.apps || d.services));
        setStep("platform");
      } else {
        setCountries(otpRows(d.countries || d.areas));
        setStep("country");
        if (d.fx_rate_configured === false) setNotice("International pricing is not configured. Contact support.");
      }
    } catch(e) {
      setNotice(e.message || "Live rental listings could not be loaded.");
    } finally { setLoading(false); }
  }

  useEffect(()=>{ loadTerms(); },[]);
  useEffect(()=>{ loadServer(server); },[server]);

  async function choosePlatform(x) {
    const name = otpName(x);
    setPlatform(name); setArea(null); setDuration(1); setStep("areas");
    setLoading(true); setNotice(""); setSearch(""); setPage(1); setAccepted([]);
    try {
      const d = await otpCatalog("server_1","number-rentals",{
        app_name:name,
        platform_key:String(x?.serviceName || x?.service_name || x?.id || name)
      });
      setAreas(otpRows(d.areas));
      if (!otpRows(d.areas).length) setNotice((d.catalog_warnings || []).join(" ") || "No live rental areas were returned.");
    } catch(e) { setNotice(e.message || "Could not load live rental prices."); }
    finally { setLoading(false); }
  }

  function chooseListing(x) {
    if (server === "server_1") setArea(x);
    else setCountry(x);
    setDuration(1); setAccepted([]); setStep("duration"); setNotice("");
  }

  async function buy() {
    if (buying) return;
    if (!available(quote)) return setNotice("Refresh and select a duration with confirmed live price and stock.");
    if (!policy || !allAccepted) return setNotice("Accept all required rental terms before renting.");
    const common = {
      service_type:"number-rentals",
      request_key:newOtpRequestKey(),
      duration_months:duration,
      terms_accepted:true,
      policy_version:policy,
      accepted_policy_ids:required.map(t=>t.id)
    };
    const payload = server === "server_1"
      ? {...common,server_key:server,app_name:platform,service_name:platform,area_code:areaCode(area)}
      : {...common,server_key:server,rental_id:rentalId(country),country_id:rentalId(country),country_code:countryCode(country),country_name:otpCountryName(country)};
    setBuying(true); setNotice("");
    try {
      const d = await otpOrderAction("purchase",payload);
      if (!d.order_id) throw new Error(d.message || "Rental was not confirmed.");
      navigate(`/dashboard/otp-chat/${encodeURIComponent(d.order_id)}`);
    } catch(e) { setNotice(e.message || "Rental purchase failed. Refresh and retry."); }
    finally { setBuying(false); }
  }

  function back() {
    setNotice(""); setAccepted([]); setSearch(""); setPage(1);
    if (step === "duration") setStep(server === "server_1" ? "areas" : "country");
    else if (step === "areas") setStep("platform");
  }

  return <InnerPage title="Number Rentals" desc="Choose a platform or country and select a live rental duration.">
    <div className="nr-page">
      {notice && <div className="nr-notice nr-notice-error"><AlertCircle size={17}/>{notice}</div>}

      <section className="nr-panel">
        <div className="nr-heading">
          <div><h3>Choose rental server</h3><p>United States or international numbers.</p></div>
          <button className="nr-refresh" disabled={loading} onClick={()=>loadServer(server)}><RefreshCw size={15}/> Refresh</button>
        </div>
        <div className="nr-server-grid">
          {["server_1","server_2"].map((s,i)=><button key={s} className={`nr-server-card ${server===s?"selected":""}`} onClick={()=>{if(server!==s)setServer(s);}}>
            <span className="nr-server-icon">{i ? <Globe2/> : "🇺🇸"}</span>
            <span className="nr-server-copy"><b>SERVER {i+1}</b><small>{i?"Supported countries worldwide":"United States only"}</small></span>
            {server===s && <CheckCircle2 size={19}/>}
          </button>)}
        </div>
      </section>

      {step !== "duration" && <section className="nr-panel">
        <div className="nr-panel-title"><h3>{step==="platform"?"Choose platform":step==="areas"?"Choose United States listing":"Choose country"}</h3></div>
        <input className="nr-search" value={search} placeholder="Search listings..." onChange={e=>{setSearch(e.target.value);setPage(1);}}/>
        {loading ? <div className="nr-loading"><Loader2/> Loading live listings…</div> : <div className="nr-list">
          {visible.map((x,i)=><button key={x.id || x.ID || x.code || i} className="nr-list-row" onClick={()=>step==="platform"?choosePlatform(x):chooseListing(x)}>
            <span>{step==="country"?otpFlag(x):"✦"}</span>
            <b>{step==="country"?otpCountryName(x):otpName(x)}</b>
            <span>›</span>
          </button>)}
          {!visible.length && <div className="nr-empty">No matching live listings.</div>}
        </div>}
        <Pages page={page} total={listings.length} onChange={setPage}/>
      </section>}

      {step==="duration" && <section className="nr-panel">
        <button className="nr-back" onClick={back}>← Back</button>
        <div className="nr-heading"><div><h3>Choose rental duration</h3><p>{server==="server_1"?`🇺🇸 ${platform} · ${otpName(area)}`:`${otpFlag(country)} ${otpCountryName(country)}`}</p></div></div>
        <div className="nr-duration-grid">
          {MONTHS.map(m=>{
            const r=durationOf(selected,m),ok=available(r);
            return <button type="button" key={m} disabled={!ok} className={`nr-duration-card ${duration===m&&ok?"selected":""}`} onClick={()=>{setDuration(m);setAccepted([]);setNotice("");}}>
              <span className="nr-duration-name">{m} {m===1?"Month":"Months"}</span>
              <b>{ok?money(priceOf(r)):r?.stock_status==="unknown"?"Check availability":"Unavailable"}</b>
              {r?.stock_status==="unknown" && <small>Refresh to confirm stock</small>}
              {r?.stock!=null && <small>{r.stock} available</small>}
            </button>;
          })}
        </div>
        <p className="nr-muted nr-small">Final price and stock are checked again by the backend before wallet debit.</p>
      </section>}

      {step==="duration" && <section className="nr-panel nr-terms-panel">
        <div className="nr-panel-title"><span className="nr-icon"><ShieldCheck/></span><div><h3>Rental regulations and terms</h3><p>Accept all required terms to continue.</p></div></div>
        {!terms.length || !policy ? <div className="nr-empty nr-empty-error">Rental terms unavailable. Refresh the page and retry.</div> : <div className="nr-terms-list">
          {terms.map((t,i)=><label key={t.id} className="nr-term-row"><input type="checkbox" checked={accepted.includes(t.id)} onChange={e=>setAccepted(old=>e.target.checked?[...new Set([...old,t.id])]:old.filter(v=>v!==t.id))}/><span><b>{i+1}.</b> {t.text}</span></label>)}
        </div>}
        {!available(quote) && <p className="nr-muted nr-small">Select a duration with a confirmed price and stock.</p>}
        {available(quote) && !allAccepted && <p className="nr-muted nr-small">Accept all required terms to enable Rent Now.</p>}
        <button type="button" className="nr-buy-button" disabled={buying || !available(quote) || !allAccepted || !policy} onClick={buy}>
          {buying?<><Loader2/> Processing…</>:<><ShieldCheck/> Rent Now</>}
        </button>
      </section>}
    </div>
  </InnerPage>;
}
