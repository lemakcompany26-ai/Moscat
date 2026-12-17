import "./AdminDashboard.css";
import React,{useEffect,useState} from "react";
import InnerPage from "../components/InnerPage";
import {supabase} from "../lib/supabase";

export default function AdminDashboard(){
 const [user,setUser]=useState(null),[codes,setCodes]=useState([]),[busy,setBusy]=useState(false),[msg,setMsg]=useState("");
 const [form,setForm]=useState({code:"",description:"",limit:"",expiry:""});
 async function load(){
  const {data:{user}}=await supabase.auth.getUser();
  setUser(user);
  const {data,error}=await supabase.from("promo_codes").select("*").order("created_at",{ascending:false});
  if(error)setMsg(error.message);else setCodes(data||[]);
 }
 useEffect(()=>{load()},[]);
 async function create(e){
  e.preventDefault();setBusy(true);setMsg("");
  const code=form.code.trim().toUpperCase();
  const {error}=await supabase.from("promo_codes").insert({
   code,description:form.description,is_active:true,
   max_redemptions:form.limit?Number(form.limit):null,
   expires_at:form.expiry||null,created_by:user.id
  });
  setBusy(false);
  if(error){setMsg(error.message);return}
  setForm({code:"",description:"",limit:"",expiry:""});
  setMsg("Promo code created and activated.");load();
 }
 async function toggle(item){
  const {error}=await supabase.from("promo_codes").update({is_active:!item.is_active}).eq("id",item.id);
  setMsg(error?error.message:"Promo code status updated.");
  if(!error)load();
 }
 return <InnerPage title="Admin Dashboard" desc="Manage MOSCAT platform and promotional codes.">
  <div className="mos-content-card">
   <h2>Create promo code</h2>
   <form onSubmit={create} className="mos-promo-form">
    <label>Promo code<input required minLength={3} maxLength={32} value={form.code} onChange={e=>setForm({...form,code:e.target.value.toUpperCase()})} placeholder="e.g. MOSCAT100"/></label>
    <label>Description<input value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Campaign description"/></label>
    <label>Maximum redemptions<input type="number" min="1" value={form.limit} onChange={e=>setForm({...form,limit:e.target.value})} placeholder="Unlimited"/></label>
    <label>Expiry date<input type="datetime-local" value={form.expiry} onChange={e=>setForm({...form,expiry:e.target.value?new Date(e.target.value).toISOString(): ""})}/></label>
    <button className="mos-primary-btn" disabled={busy}>{busy?"Saving…":"Create active code"}</button>
   </form>
   {msg&&<p className="mos-message">{msg}</p>}
  </div>
  <div className="mos-content-card">
   <h2>Promo codes</h2>
   {!codes.length?<p>No promo codes created yet.</p>:codes.map(c=><div className="mos-promo-row" key={c.id}>
    <div><b>{c.code}</b><p>{c.description||"No description"} · Used {c.redemption_count}{c.max_redemptions?"/"+c.max_redemptions:""} times</p></div>
    <span className={c.is_active?"promo-on":"promo-off"}>{c.is_active?"ACTIVE":"INACTIVE"}</span>
    <button type="button" onClick={()=>toggle(c)}>{c.is_active?"Deactivate":"Activate"}</button>
   </div>)}
  </div>
 </InnerPage>;
}
