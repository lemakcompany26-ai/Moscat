
import React,{useEffect,useMemo,useState} from "react";
import {Link} from "react-router-dom";
import {supabase} from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import {
 ArrowDownLeft,ArrowUpRight,ArrowRight,RefreshCw,Smartphone,
 Wifi, Tv,Lightbulb,Users,Printer,GraduationCap,Ticket,
 Receipt,CheckCircle2,XCircle,Clock
} from "lucide-react";
import "./Bills.css";

const actions=[
 {name:"Airtime",desc:"Top up any network",icon:Smartphone,to:"/services/airtime",tone:"mtn"},
 {name:"Data",desc:"Browse data plans",icon:Wifi,to:"/services/data-bundles",tone:"glo"},
 {name:"Cable TV",desc:"Renew subscriptions",icon:Tv,to:"/services/cable-tv",tone:"dstv"},
 {name:"Electricity",desc:"Pay your power bill",icon:Lightbulb,to:"/services/electricity",tone:"power"},
 {name:"Social Boost",desc:"Grow your socials",icon:Users,to:"/services",tone:"social"},
 {name:"Betting",desc:"Fund your account",icon:Ticket,to:"/services/betting-funding",tone:"bet"},
 {name:"Print Airtime",desc:"Airtime voucher service",icon:Printer,to:"/services/airtime",tone:"print"},
 {name:"Education",desc:"Exam and school PINs",icon:GraduationCap,to:"/services/education-pins",tone:"edu"}
];

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2});
const date=d=>d?new Date(d).toLocaleString("en-NG",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):"—";
const successful=s=>["success","successful","completed","paid","confirmed","received"].includes(String(s||"").toLowerCase());
const failed=s=>["failed","cancelled","expired","rejected"].includes(String(s||"").toLowerCase());

export default function Bills(){
 const [wallet,setWallet]=useState([]);
 const [orders,setOrders]=useState([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");

 async function load(){
  setLoading(true);
  setError("");
  try{
   const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError||!user)throw new Error("Sign in to view your bills activity.");

   const [w,o]=await Promise.all([
    supabase.from("wallet_transactions")
     .select("id,type,amount,description,status,created_at,reference")
     .eq("user_id",user.id).order("created_at",{ascending:false}).limit(30),
    supabase.from("moscat_orders_summary")
     .select("id,service,price,currency,created_at,status,reference,source")
     .eq("user_id",user.id).order("created_at",{ascending:false}).limit(30)
   ]);

   setWallet(w.error?[]:w.data||[]);
   setOrders(o.error?[]:o.data||[]);
   if(w.error&&o.error)setError("Recent activity is temporarily unavailable.");
  }catch(e){
   setError(e.message||"Could not load your transactions.");
  }finally{
   setLoading(false);
  }
 }
 useEffect(()=>{load();},[]);
 
 async function shareReceipt(x){
  const receipt = [
    "MOSCAT PAYMENT RECEIPT",
    "-------------------------",
    `Service: ${x.service || x.description || "Wallet transaction"}`,
    `Recipient: ${x.recipient || "—"}`,
    `Amount: ${money(x.value)}`,
    `Status: ${x.status || "Pending"}`,
    `Reference: ${x.reference || "—"}`,
    `Date: ${date(x.created_at)}`,
    "Thank you for using MOSCAT."
  ].join("\n");

  if(navigator.share){
    await navigator.share({title:"MOSCAT Receipt",text:receipt});
  }else{
    await navigator.clipboard.writeText(receipt);
    alert("Receipt copied. You can now share it.");
  }
 }

 const activity=useMemo(()=>[
  ...wallet.map(x=>({...x,kind:"wallet",value:Number(x.amount||0)})),
  ...orders.map(x=>({...x,kind:"order",value:Number(x.price||0)}))
 ].sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0)).slice(0,8),[wallet,orders]);

 const today=activity.filter(x=>x.created_at&&new Date(x.created_at).toDateString()===new Date().toDateString());
 const stats={
  spend:today.filter(x=>x.kind==="order"&&!failed(x.status)).reduce((a,x)=>a+x.value,0),
  count:today.length,
  success:today.filter(x=>successful(x.status)).length,
  failed:today.filter(x=>failed(x.status)).length
 };

 return <InnerPage title="Bills & Payments" desc="Your everyday payments, organised in one secure place.">
  <div className="mb-hub-hero">
   <div>
    <span>MOSCAT PAYMENT HUB</span>
    <h2>Everything paid.<br/><em>One simple place.</em></h2>
    <p>Manage airtime, data and essential bills with your MOSCAT wallet.</p>
   </div>
   <div className="mb-hub-orb">₦</div>
  </div>

  <div className="mb-kpis">
   <article><small>Today's spend</small><b>{loading?"—":money(stats.spend)}</b><span>Successful bill orders</span></article>
   <article><small>Transactions</small><b>{loading?"—":stats.count}</b><span>Today</span></article>
   <article><small>Successful</small><b>{loading?"—":stats.success}</b><span>Today</span></article>
   <article><small>Failed</small><b>{loading?"—":stats.failed}</b><span>Today</span></article>
  </div>

  <div className="mb-hub-heading">
   <div><h3>QUICK ACTIONS</h3><p>Choose what you want to pay for</p></div>
  </div>

  <div className="mb-action-grid">
   {actions.map(a=>{
    const Icon=a.icon;
    return <Link to={a.to} key={a.name} className={"mb-action-card "+a.tone}>
     <span><Icon size={21}/></span>
     <b>{a.name}</b>
     <small>{a.desc}</small>
     <ArrowRight size={15} className="mb-action-arrow"/>
    </Link>;
   })}
  </div>

  <div className="mb-hub-heading mb-recent-heading">
   <div><h3>RECENT TRANSACTIONS</h3><p>Your latest payments and wallet activity</p></div>
   <div className="mb-hub-links">
    <button onClick={load} disabled={loading} aria-label="Refresh transactions"><RefreshCw size={14}/></button>
    <Link to="/dashboard/transactions">View all <ArrowRight size={14}/></Link>
   </div>
  </div>

  {error&&<div className="mb-hub-empty">{error}</div>}

  {loading&&<div className="mb-recent-list">
   {[1,2,3].map(i=><div className="mb-activity-skeleton" key={i}/>)}
  </div>}

  {!loading&&!error&&!activity.length&&
   <div className="mb-hub-empty">
    <Receipt size={25}/>
    <b>No transactions yet</b>
    <span>Your bill payments will appear here after your first purchase.</span>
   </div>
  }

  {!loading&&<div className="mb-recent-list">
   {activity.map(x=>{
    const credit=x.kind==="wallet"&&["credit","refund","deposit","wallet_funding"].includes(String(x.type||"").toLowerCase());
    const ok=successful(x.status);
    const bad=failed(x.status);
    const title=x.kind==="wallet"?(x.description||"Wallet transaction"):String(x.service||"Bill payment").replaceAll("-"," ").replaceAll("_"," ");
    const Icon=credit?ArrowDownLeft:x.kind==="wallet"?ArrowUpRight:Receipt;

    return <article className="mb-activity-card" key={x.kind+"-"+x.id}>
     <span className={"mb-activity-icon "+(credit?"credit":"")}><Icon size={18}/></span>
     <div className="mb-activity-copy">
      <b>{title}</b>
      <small>{date(x.created_at)} · {x.kind==="wallet"?"Wallet":"Service order"}</small>
      <span className={"mb-activity-status "+(ok?"ok":bad?"bad":"pending")}>
       {ok?<CheckCircle2 size={12}/>:bad?<XCircle size={12}/>:<Clock size={12}/>}
       {x.status||"Pending"}
      </span>
     </div>
     <strong className={credit?"credit":""}>{credit?"+":"−"}{money(x.value)}</strong>
    </article>;
   })}
  </div>}
 </InnerPage>;
}
