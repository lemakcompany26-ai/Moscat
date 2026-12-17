
import React,{useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {
 Sun,Headset,Wallet,Copy,Smartphone,Mail,Shield,
 CreditCard,Globe,History,ShoppingCart,Settings,
 LayoutGrid,ChevronRight
} from "lucide-react";
import {supabase} from "../lib/supabase";

const services=[
 {name:"SMS OTP",icon:Smartphone,to:"/services/sms-otp"},
 {name:"EMAIL OTP",icon:Mail,to:"/services/email-otp"},
 {name:"RENT NUMBER",icon:Smartphone,to:"/services/number-rentals"},
 {name:"PROXIES",icon:Shield,to:"/services/residential-proxies"},
 {name:"BILLS",icon:Globe,to:"/services/bills"},
 {name:"VIRTUAL CARDS",icon:CreditCard,to:"/services/virtual-usd-cards"}
];
const money=n=>new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN"}).format(Number(n||0));

export default function Dashboard(){
 const [user,setUser]=useState(null);
 const [balance,setBalance]=useState(null);
 const [activity,setActivity]=useState([]);
 const [copied,setCopied]=useState(false);

 async function load(){
  const {data:{user:u}}=await supabase.auth.getUser();
  setUser(u);
  if(!u)return;
  const [w,t]=await Promise.all([
   supabase.from("wallets").select("balance").eq("user_id",u.id).maybeSingle(),
   supabase.from("wallet_transactions")
    .select("id,type,amount,description,status,created_at")
    .eq("user_id",u.id).order("created_at",{ascending:false}).limit(4)
  ]);
  if(!w.error)setBalance(Number(w.data?.balance||0));
  if(!t.error)setActivity(t.data||[]);
 }
 useEffect(()=>{
  load();
  const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>load());
  return ()=>subscription.unsubscribe();
 },[]);

 const name=user?.user_metadata?.full_name||user?.user_metadata?.name||user?.email?.split("@")[0]||"MOSCAT USER";
 const first=name.trim().split(/\s+/)[0];
 async function copy(){
  try{await navigator.clipboard.writeText("9022143559");setCopied(true);setTimeout(()=>setCopied(false),1500)}catch{}
 }

 return <div className="mc-dashboard">
  <section className="mc-dash-hero">
   <header className="mc-dash-header">
    <div className="mc-user">
     <div className="mc-avatar">{first.charAt(0).toUpperCase()}</div>
     <div><small>GOOD DAY</small><strong>@{first}</strong></div>
    </div>
    <div className="mc-head-actions">
     <Link to="/dashboard/profile"><Sun/></Link>
     <Link to="/dashboard/support"><Headset/></Link>
    </div>
   </header>
   <button className="mc-account-pill" onClick={copy}>
    <span>OPay / PalmPay</span><i></i><strong>9022143559</strong><Copy size={19}/>
    {copied&&<small>Copied</small>}
   </button>
   <div className="mc-balance-row">
    <div><span>Available Balance</span><h1>{balance===null?"…":money(balance)}</h1><small>Verified wallet balance</small></div>
    <Link to="/dashboard/wallet" className="mc-fund-btn"><Wallet size={19}/> Fund Wallet</Link>
   </div>
  </section>

  <main className="mc-dash-content">
   <section className="mc-service-panel">
    {services.map(({name,icon:Icon,to})=><Link key={name} to={to} className="mc-service-tile">
     <span className="mc-service-icon"><Icon/></span><strong>{name}</strong>
    </Link>)}
   </section>
   <section className="mc-activity">
    <div className="mc-activity-heading"><h2>RECENT ACTIVITY</h2><Link to="/dashboard/transactions">VIEW ALL</Link></div>
    {activity.length===0?<div className="mc-activity-empty"><span><History/></span><strong>No wallet activity yet</strong><p>Your confirmed wallet transactions will appear here.</p></div>:
     activity.map(t=><article className="mc-wallet-activity" key={t.id}>
      <span className={t.type==="credit"||t.type==="refund"?"positive":""}><History/></span>
      <div><b>{t.description||"Wallet transaction"}</b><small>{new Date(t.created_at).toLocaleString()}</small></div>
      <strong className={t.type==="credit"||t.type==="refund"?"positive":""}>{t.type==="credit"||t.type==="refund"?"+":"-"}{money(t.amount)}</strong>
     </article>)
    }
   </section>
  </main>
  <nav className="mc-bottom-nav">
   <Link to="/dashboard" className="active"><LayoutGrid/><small>HOME</small></Link>
   <Link to="/dashboard/transactions"><History/><small>HISTORY</small></Link>
   <Link to="/services" className="mc-nav-center"><span>M</span></Link>
   <Link to="/dashboard/otp-orders"><ShoppingCart/><small>ORDERS</small></Link>
   <Link to="/dashboard/profile"><Settings/><small>SETTINGS</small></Link>
  </nav>
 </div>;
}
