import React,{useCallback,useEffect,useState} from "react";
import {supabase} from "../lib/supabase";

const SERVICES=[
 ["fleexa","server_1","sms-otp","SMS OTP · Fleexa"],
 ["fleexa","server_1","email-otp","Email OTP · Fleexa"],
 ["fleexa","server_1","number-rentals","Number Rentals · Fleexa"],
 ["fleexa","server_1","residential-proxies","Residential Proxies · Fleexa"],
 ["smspool","server_2","sms-otp","SMS OTP · SMSPool"],
 ["bigisub","server_1","airtime","Airtime · Bigisub"],
 ["bigisub","server_1","data-bundles","Data Bundles · Bigisub"],
 ["bigisub","server_1","electricity","Electricity · Bigisub"],
 ["bigisub","server_1","cable-tv","Cable TV · Bigisub"],
 ["bigisub","server_1","betting-funding","Betting Funding · Bigisub"],
 ["bigisub","server_1","education-pins","Education PINs · Bigisub"],
 ["ufitpay","server_1","virtual-usd-cards","Virtual USD Cards · UfitPay"]
];

const initial={
 provider_name:"fleexa",server_key:"server_1",
 service_slug:"sms-otp",item_key:"*",country_code:"*",
 markup_type:"fixed",markup_value:"0",is_active:true
};

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG");

export default function AdminProviderMarkup(){
 const [rules,setRules]=useState([]);
 const [form,setForm]=useState(initial);
 const [editing,setEditing]=useState(null);
 const [rate,setRate]=useState("");
 const [rateUpdated,setRateUpdated]=useState("");
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");

 const load=useCallback(async()=>{
  setLoading(true);
  setError("");
  const [a,b]=await Promise.all([
   supabase.from("provider_markup_rules").select("*").order("created_at",{ascending:false}),
   supabase.from("provider_servers").select("usd_ngn_rate,fx_rate_updated_at").eq("server_key","server_2").maybeSingle()
  ]);
  if(a.error)setError(a.error.message);
  else setRules(a.data||[]);
  if(b.error)setError(b.error.message);
  else{
   setRate(b.data?.usd_ngn_rate?String(b.data.usd_ngn_rate):"");
   setRateUpdated(b.data?.fx_rate_updated_at||"");
  }
  setLoading(false);
 },[]);

 useEffect(()=>{load();},[load]);

 function updateService(value){
  const [provider,server,slug]=value.split("|");
  setForm(p=>({...p,provider_name:provider,server_key:server,service_slug:slug}));
 }

 async function saveRate(e){
  e.preventDefault();
  const value=Number(rate);
  if(!Number.isFinite(value)||value<=0)return setError("Enter a valid exchange rate.");
  setBusy(true);setError("");setNotice("");
  const {error}=await supabase.from("provider_servers").update({
   usd_ngn_rate:value,fx_rate_updated_at:new Date().toISOString()
  }).eq("server_key","server_2");
  setBusy(false);
  if(error)setError(error.message);
  else{setNotice("SMSPool exchange rate updated.");load();}
 }

 async function save(e){
  e.preventDefault();
  setBusy(true);setError("");setNotice("");
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){setBusy(false);return setError("Please sign in again.");}
  const value=Number(form.markup_value);
  if(!Number.isFinite(value)||value<0){
   setBusy(false);return setError("Enter a valid markup.");
  }
  const payload={
   ...form,
   item_key:form.item_key.trim()||"*",
   country_code:form.country_code.trim().toUpperCase()||"*",
   markup_value:value,currency:"NGN",updated_by:user.id
  };
  const result=editing
   ?await supabase.from("provider_markup_rules").update(payload).eq("id",editing)
   :await supabase.from("provider_markup_rules").insert(payload);
  setBusy(false);
  if(result.error)return setError(result.error.message);
  setNotice(editing?"Markup updated.":"Markup rule created.");
  setForm(initial);setEditing(null);load();
 }

 function edit(rule){
  setForm({
   provider_name:rule.provider_name,server_key:rule.server_key,
   service_slug:rule.service_slug,item_key:rule.item_key||"*",
   country_code:rule.country_code||"*",markup_type:rule.markup_type,
   markup_value:String(rule.markup_value),is_active:rule.is_active
  });
  setEditing(rule.id);setNotice("");setError("");
 }

 async function toggle(rule){
  setBusy(true);setError("");setNotice("");
  const {error}=await supabase.from("provider_markup_rules")
   .update({is_active:!rule.is_active}).eq("id",rule.id);
  setBusy(false);
  if(error)setError(error.message);
  else{setNotice("Pricing rule status updated.");load();}
 }

 async function remove(rule){
  if(!window.confirm("Delete this pricing rule?"))return;
  setBusy(true);
  const {error}=await supabase.from("provider_markup_rules").delete().eq("id",rule.id);
  setBusy(false);
  if(error)setError(error.message);
  else{setNotice("Pricing rule deleted.");load();}
 }

 return <section className="mos-content-card ma-provider-markup mcpm">
  <header className="mcpm-header">
   <div><span className="mcpm-eyebrow">MOSCAT ADMIN CONTROL</span>
    <h2>Provider pricing manager</h2>
    <p>Set the customer markup for each live provider service.</p>
   </div>
   <button type="button" onClick={load} disabled={loading}>Refresh</button>
  </header>

  {error&&<p className="mcpm-alert mcpm-error">{error}</p>}
  {notice&&<p className="mcpm-alert mcpm-success">{notice}</p>}

  <section className="mcpm-rate">
   <div><h3>SMSPool USD to NGN rate</h3>
    <p>Used for international SMSPool prices before markup.</p>
    {rateUpdated&&<small>Updated: {new Date(rateUpdated).toLocaleString()}</small>}
   </div>
   <form onSubmit={saveRate}>
    <label>NGN per USD
     <input type="number" min="1" step="0.01" value={rate}
      onChange={e=>setRate(e.target.value)} required/>
    </label>
    <button className="mos-primary-btn" disabled={busy}>Save rate</button>
   </form>
  </section>

  <div className="mcpm-divider"/>
  <h3>{editing?"Edit markup rule":"Create markup rule"}</h3>
  <form className="mcpm-form" onSubmit={save}>
   <label className="mcpm-wide">Provider service
    <select value={`${form.provider_name}|${form.server_key}|${form.service_slug}`}
     onChange={e=>updateService(e.target.value)}>
     {SERVICES.map(([provider,server,slug,label])=>
      <option key={`${provider}-${server}-${slug}`}
       value={`${provider}|${server}|${slug}`}>{label}</option>)}
    </select>
   </label>
   <label>Provider<input value={form.provider_name} readOnly/></label>
   <label>Server<input value={form.server_key} readOnly/></label>
   <label>Plan / item key
    <input value={form.item_key} onChange={e=>setForm(p=>({...p,item_key:e.target.value}))}/>
    <small>* applies to all items</small>
   </label>
   <label>Country code
    <input value={form.country_code} onChange={e=>setForm(p=>({...p,country_code:e.target.value.toUpperCase()}))}/>
    <small>* applies to all countries</small>
   </label>
   <label>Markup method
    <select value={form.markup_type} onChange={e=>setForm(p=>({...p,markup_type:e.target.value}))}>
     <option value="fixed">Fixed NGN</option>
     <option value="percent">Percentage</option>
    </select>
   </label>
   <label>Markup value
    <input type="number" min="0" step="0.01" value={form.markup_value}
     onChange={e=>setForm(p=>({...p,markup_value:e.target.value}))} required/>
   </label>
   <label className="mcpm-active">
    <input type="checkbox" checked={form.is_active}
     onChange={e=>setForm(p=>({...p,is_active:e.target.checked}))}/>
    Enable rule
   </label>
   <div className="mcpm-preview mcpm-wide">
    <span>Markup preview</span>
    <strong>{form.markup_type==="percent"?`${form.markup_value}%`:money(form.markup_value)}</strong>
    <small>Applied to provider cost by the backend.</small>
   </div>
   <div className="mcpm-actions mcpm-wide">
    <button className="mos-primary-btn" disabled={busy}>
     {busy?"Saving…":editing?"Update rule":"Create rule"}
    </button>
    <button type="button" className="mos-secondary-btn"
     onClick={()=>{setForm(initial);setEditing(null);}}>Clear</button>
   </div>
  </form>

  <div className="mcpm-divider"/>
  <h3>Saved pricing rules ({rules.length})</h3>
  {loading?<p>Loading pricing rules…</p>:!rules.length?
   <p>No pricing rules found.</p>:
   <div className="mcpm-rules">
    {rules.map(rule=><article className="mcpm-rule" key={rule.id}>
     <div className="mcpm-rule-main">
      <strong>{rule.service_slug.replaceAll("-"," ")}</strong>
      <p>{rule.provider_name} · {rule.server_key}</p>
      <small>Plan: {rule.item_key||"*"} · Country: {rule.country_code||"*"}</small>
      <div className="mcpm-rule-value">
       {rule.markup_type==="percent"?`${rule.markup_value}%`:money(rule.markup_value)}
      </div>
      <span className={rule.is_active?"is-on":"is-off"}>
       {rule.is_active?"ACTIVE":"DISABLED"}
      </span>
     </div>
     <div className="mcpm-rule-actions">
      <button type="button" onClick={()=>edit(rule)}>Edit</button>
      <button type="button" disabled={busy} onClick={()=>toggle(rule)}>
       {rule.is_active?"Disable":"Enable"}
      </button>
      <button type="button" disabled={busy} onClick={()=>remove(rule)}>Delete</button>
     </div>
    </article>)}
   </div>}
  <footer className="mcpm-footer">
   <b>Pricing notes</b>
   <p>Use an asterisk for a general rule or an exact item and country for a specific rule. The backend selects the applicable rule when it builds live customer prices and validates purchases.</p>
  </footer>
 </section>;
                                  }
