
import React,{useEffect,useState} from "react";
import {supabase} from "../lib/supabase";

const initial={
 provider_name:"smspool",server_key:"server_2",
 service_slug:"sms-otp",item_key:"*",country_code:"*",
 markup_type:"fixed",markup_value:"0",currency:"NGN",is_active:true
};

export default function AdminProviderMarkup(){
 const [rate,setRate]=useState("");
 const [rules,setRules]=useState([]);
 const [form,setForm]=useState(initial);
 const [edit,setEdit]=useState(null);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");

 async function load(){
  const [s,r]=await Promise.all([
   supabase.from("provider_servers").select("usd_ngn_rate").eq("server_key","server_2").maybeSingle(),
   supabase.from("provider_markup_rules").select("*").order("server_key").order("service_slug")
  ]);
  if(s.error||r.error)setNotice(s.error?.message||r.error?.message);
  setRate(s.data?.usd_ngn_rate?String(s.data.usd_ngn_rate):"");
  setRules(r.data||[]);
 }
 useEffect(()=>{load();},[]);

 async function saveRate(e){
  e.preventDefault();setBusy(true);setNotice("");
  const value=Number(rate);
  if(!Number.isFinite(value)||value<=0){setNotice("Enter a valid USD to NGN rate.");setBusy(false);return;}
  const {error}=await supabase.from("provider_servers")
   .update({usd_ngn_rate:value,fx_rate_updated_at:new Date().toISOString()})
   .eq("server_key","server_2");
  setBusy(false);setNotice(error?.message||"Server 2 exchange rate saved.");
  if(!error)load();
 }

 async function saveRule(e){
  e.preventDefault();setBusy(true);setNotice("");
  const user=(await supabase.auth.getUser()).data.user;
  const payload={
   ...form,
   markup_value:Number(form.markup_value),
   item_key:form.item_key.trim()||"*",
   country_code:form.country_code.trim().toUpperCase()||"*",
   updated_by:user?.id||null
  };
  const query=edit
   ?supabase.from("provider_markup_rules").update(payload).eq("id",edit)
   :supabase.from("provider_markup_rules").insert(payload);
  const {error}=await query;
  setBusy(false);setNotice(error?.message||"Markup rule saved.");
  if(!error){setForm(initial);setEdit(null);load();}
 }

 async function toggle(rule){
  const {error}=await supabase.from("provider_markup_rules")
   .update({is_active:!rule.is_active}).eq("id",rule.id);
  setNotice(error?.message||"Markup status updated.");
  if(!error)load();
 }

 async function remove(id){
  if(!window.confirm("Delete this markup rule?"))return;
  const {error}=await supabase.from("provider_markup_rules").delete().eq("id",id);
  setNotice(error?.message||"Markup rule deleted.");
  if(!error)load();
 }

 return <section className="mos-content-card ma-provider-markup">
  <h2>Provider exchange rate & markup</h2>
  {notice&&<p className="mos-message">{notice}</p>}

  <form onSubmit={saveRate} className="ma-markup-form">
   <label>Server 2 USD to NGN rate
    <input type="number" min="1" step="0.01" value={rate}
     onChange={e=>setRate(e.target.value)} placeholder="Enter your business rate" required/>
   </label>
   <button className="mos-primary-btn" disabled={busy}>Save exchange rate</button>
  </form>

  <p className="mc-muted">Use the conversion rate your business wants to apply to SMSPool's USD prices. Update it when your rate changes.</p>

  <h3>Add markup rule</h3>
  <form onSubmit={saveRule} className="ma-markup-form">
   <label>Provider
    <select value={form.provider_name} onChange={e=>setForm({...form,provider_name:e.target.value})}>
     <option value="smspool">SMSPool</option>
     <option value="fleexa">Fleexa</option>
    </select>
   </label>
   <label>Server
    <select value={form.server_key} onChange={e=>setForm({...form,server_key:e.target.value})}>
     <option value="server_1">Server 1</option>
     <option value="server_2">Server 2</option>
    </select>
   </label>
   <label>Service
    <select value={form.service_slug} onChange={e=>setForm({...form,service_slug:e.target.value})}>
     <option value="sms-otp">SMS OTP</option>
     <option value="number-rentals">Number Rentals</option>
    </select>
   </label>
   <label>Platform item key
    <input value={form.item_key} onChange={e=>setForm({...form,item_key:e.target.value})} placeholder="* for all platforms"/>
   </label>
   <label>Country code
    <input value={form.country_code} onChange={e=>setForm({...form,country_code:e.target.value.toUpperCase()})} placeholder="* for all countries"/>
   </label>
   <label>Markup type
    <select value={form.markup_type} onChange={e=>setForm({...form,markup_type:e.target.value})}>
     <option value="fixed">Fixed amount</option>
     <option value="percent">Percentage</option>
    </select>
   </label>
   <label>Markup value
    <input type="number" min="0" step="0.01" required value={form.markup_value}
     onChange={e=>setForm({...form,markup_value:e.target.value})}/>
   </label>
   <label>Markup currency
    <select value={form.currency} onChange={e=>setForm({...form,currency:e.target.value})}>
     <option value="NGN">NGN</option><option value="USD">USD</option>
    </select>
   </label>
   <label className="ma-check">
    <input type="checkbox" checked={form.is_active}
     onChange={e=>setForm({...form,is_active:e.target.checked})}/> Active
   </label>
   <div className="ma-form-actions">
    <button className="mos-primary-btn" disabled={busy}>{edit?"Update markup":"Save markup"}</button>
    {edit&&<button type="button" className="mos-secondary-btn" onClick={()=>{setEdit(null);setForm(initial);}}>Cancel</button>}
   </div>
  </form>

  <h3>Existing markup rules ({rules.length})</h3>
  {rules.map(r=><article className="ma-price-row" key={r.id}>
   <div>
    <b>{r.provider_name} · {r.server_key} · {r.service_slug}</b>
    <small>{r.item_key} · {r.country_code} · {r.markup_type} {r.markup_value} {r.currency}</small>
   </div>
   <div className="ma-row-actions">
    <button onClick={()=>{setForm({...r,markup_value:String(r.markup_value)});setEdit(r.id);}}>Edit</button>
    <button onClick={()=>toggle(r)}>{r.is_active?"Disable":"Enable"}</button>
    <button onClick={()=>remove(r.id)}>Delete</button>
   </div>
  </article>)}
 </section>;
}
