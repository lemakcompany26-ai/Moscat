import React,{useEffect,useState} from "react";
import {supabase} from "../lib/supabase";
import InnerPage from "../components/InnerPage";

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG",{minimumFractionDigits:2});
const date=d=>d?new Date(d).toLocaleString("en-NG"):"—";

const categories=[
 "All","Deposit","Airtime","Data","Betting","Electricity",
 "Cable","Education","SMS OTP","Email OTP","Number Rental",
 "Proxy","Virtual Card","Other"
];

export default function Transactions(){
 const [rows,setRows]=useState([]);
 const [filter,setFilter]=useState("All");
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");

 async function load(){
  setLoading(true);
  setError("");
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user){
   setError("Please sign in to view transactions.");
   setLoading(false);
   return;
  }
  const {data,error:queryError}=await supabase
   .from("moscat_orders_summary")
   .select("id,service,price,currency,created_at,status,reference,source,user_id")
   .eq("user_id",user.id)
   .order("created_at",{ascending:false});

  if(queryError)setError("Could not load order history: "+queryError.message);
  else setRows(data||[]);
  setLoading(false);
 }

 useEffect(()=>{load();},[]);

 const filtered=rows.filter(r=>{
  if(filter==="All")return true;
  const value=String(r.service||"").toLowerCase();
  return value.includes(filter.toLowerCase().replaceAll(" ","-"))||
   value.includes(filter.toLowerCase());
 });

 return <InnerPage title="Transactions" desc="Your MOSCAT deposits, purchases and service orders.">
  <div className="mos-order-toolbar">
   <span>{rows.length} recorded orders</span>
   <button className="mos-secondary-btn" onClick={load} disabled={loading}>
    {loading?"Loading…":"↻ Refresh"}
   </button>
  </div>
  <div className="mos-transaction-filters">
   <select value={filter} onChange={e=>setFilter(e.target.value)}>
    {categories.map(c=><option key={c}>{c}</option>)}
   </select>
  </div>
  {loading&&<div className="mos-content-card">Loading transactions…</div>}
  {error&&<p className="mos-message">{error}</p>}
  {!loading&&!error&&!filtered.length&&
   <div className="mos-content-card">
    <h3>No transactions found</h3>
    <p>Your orders will appear here after they are recorded.</p>
   </div>}
  {!loading&&filtered.map(t=><article className="mos-transaction-card" key={`${t.source}-${t.id}`}>
   <div>
    <strong>{String(t.service||"MOSCAT order").replaceAll("-"," ")}</strong>
    <p>{t.source||"Service order"}</p>
    <small>{date(t.created_at)}</small>
   </div>
   <div className="mos-transaction-right">
    <strong>{money(t.price)}</strong>
    <span className={`mos-order-status ${String(t.status||"").toLowerCase()}`}>
     {t.status||"Pending"}
    </span>
   </div>
   {t.reference&&<small className="mos-form-note">Reference: {t.reference}</small>}
  </article>)}
 </InnerPage>;
}
