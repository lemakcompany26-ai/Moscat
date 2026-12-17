
import React,{useEffect,useState} from "react";
import {supabase} from "../lib/supabase";
import InnerPage from "../components/InnerPage";

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG",{minimumFractionDigits:2});
const date=d=>d?new Date(d).toLocaleString("en-NG"):"—";

const categories=[
 "All","Deposit","Airtime","Data","Betting",
 "Electricity","SMS OTP","Email OTP","Number Rental",
 "Proxy","Virtual Card","Other"
];

export default function Transactions(){
 const [rows,setRows]=useState([]);
 const [filter,setFilter]=useState("All");
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");

 async function load(){
  setLoading(true);setError("");
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user){setError("Please sign in to view transactions.");setLoading(false);return;}

  const {data,error:queryError}=await supabase
   .from("transactions")
   .select("id,type,description,amount,status,reference,created_at")
   .eq("user_id",user.id)
   .order("created_at",{ascending:false});

  if(queryError)setError("Transaction history is not connected yet. Database: "+queryError.message);
  else setRows(data||[]);
  setLoading(false);
 }

 useEffect(()=>{load();},[]);

 const filtered=rows.filter(r=>{
  if(filter==="All")return true;
  const value=((r.type||"")+" "+(r.description||"")).toLowerCase();
  return value.includes(filter.toLowerCase());
 });

 return <InnerPage title="Transactions" desc="All recorded activity and payments on your MOSCAT account.">
  <div className="mos-order-toolbar">
   <span>{rows.length} recorded transactions</span>
   <button className="mos-secondary-btn" onClick={load}>↻ Refresh</button>
  </div>

  <div className="mos-transaction-filters">
   <select value={filter} onChange={e=>setFilter(e.target.value)}>
    {categories.map(c=><option key={c}>{c}</option>)}
   </select>
  </div>

  {loading&&<div className="mos-content-card">Loading transactions...</div>}
  {error&&<div className="mos-message">{error}</div>}

  {!loading&&!error&&!filtered.length&&
   <div className="mos-content-card">
    <h3>No transactions found</h3>
    <p>Your deposits, purchases and other recorded activity will appear here.</p>
   </div>
  }

  {!loading&&filtered.map(t=><article className="mos-transaction-card" key={t.id}>
   <div>
    <strong>{t.type||"Transaction"}</strong>
    <p>{t.description||"MOSCAT account activity"}</p>
    <small>{date(t.created_at)}</small>
   </div>
   <div className="mos-transaction-right">
    <strong>{money(t.amount)}</strong>
    <span className={`mos-order-status ${String(t.status||"").toLowerCase()}`}>
     {t.status||"Pending"}
    </span>
   </div>
   {t.reference&&<small className="mos-form-note">Reference: {t.reference}</small>}
  </article>)}
 </InnerPage>;
}
