
import React,{useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {
 Sun,Headset,Wallet,Copy,Smartphone,Mail,Shield,
 CreditCard,Globe,History,ShoppingCart,Settings,
 LayoutGrid,ArrowUpRight,ChevronRight
} from "lucide-react";
import {supabase} from "../lib/supabase";

const services=[
 {name:"SMS OTP",icon:Smartphone,to:"/services/sms-otp"},
 {name:"EMAIL OTP",icon:Mail,to:"/services/email-otp"},
 {name:"RENT NUMBER",icon:Smartphone,to:"/services/number-rentals"},
 {name:"PROXIES",icon:Shield,to:"/services/residential-proxies"},
 {name:"TRAVEL ESIMS",icon:Globe,to:"/services"},
 {name:"VIRTUAL CARDS",icon:CreditCard,to:"/services/virtual-usd-cards",disabled:true}
];

export default function Dashboard(){
 const [user,setUser]=useState(null);
 const [copied,setCopied]=useState(false);

 useEffect(()=>{
  let mounted=true;
  supabase.auth.getUser().then(({data})=>{
   if(mounted)setUser(data?.user||null);
  });
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{
   setUser(session?.user||null);
  });
  return ()=>{mounted=false;subscription.unsubscribe();};
 },[]);

 const name=user?.user_metadata?.full_name||
   user?.user_metadata?.name||
   user?.email?.split("@")[0]||"MOSCAT USER";
 const first=name.trim().split(/\s+/)[0];
 const account="9022143559";

 async function copyAccount(){
  try{
   await navigator.clipboard.writeText(account);
   setCopied(true);
   setTimeout(()=>setCopied(false),1800);
  }catch{
   setCopied(false);
  }
 }

 return <div className="mc-dashboard">
  <section className="mc-dash-hero">
   <header className="mc-dash-header">
    <div className="mc-user">
     <div className="mc-avatar">{first.charAt(0).toUpperCase()}</div>
     <div>
      <small>GOOD DAY</small>
      <strong>@{first}</strong>
     </div>
    </div>
    <div className="mc-head-actions">
     <Link to="/dashboard/profile" aria-label="Profile settings"><Sun/></Link>
     <Link to="/dashboard/support" aria-label="Support"><Headset/></Link>
    </div>
   </header>

   <button className="mc-account-pill" onClick={copyAccount}>
    <span>OPay / PalmPay</span>
    <i></i>
    <strong>{account}</strong>
    <Copy size={19}/>
    {copied&&<small>Copied</small>}
   </button>

   <div className="mc-balance-row">
    <div>
     <span>Available Balance</span>
     <h1>—</h1>
     <small>Wallet balance not connected</small>
    </div>
    <Link to="/dashboard/wallet" className="mc-fund-btn">
     <Wallet size={19}/> Fund Wallet
    </Link>
   </div>
  </section>

  <main className="mc-dash-content">
   <section className="mc-service-panel">
    {services.map(({name,icon:Icon,to,disabled})=>(
     <Link
      key={name}
      to={to}
      className={`mc-service-tile ${disabled?"is-disabled":""}`}
      onClick={e=>disabled&&e.preventDefault()}
     >
      <span className="mc-service-icon"><Icon/></span>
      <strong>{name}</strong>
     </Link>
    ))}
   </section>

   <section className="mc-activity">
    <div className="mc-activity-heading">
     <h2>RECENT ACTIVITY</h2>
     <Link to="/dashboard/transactions">VIEW ALL</Link>
    </div>
    <div className="mc-activity-empty">
     <span><History/></span>
     <strong>Your activity will appear here</strong>
     <p>Your verified transactions and service orders will show here.</p>
     <Link to="/dashboard/transactions">View transaction history <ChevronRight size={15}/></Link>
    </div>
   </section>
  </main>

  <nav className="mc-bottom-nav">
   <Link to="/dashboard" className="active">
    <LayoutGrid/><small>HOME</small>
   </Link>
   <Link to="/dashboard/transactions">
    <History/><small>HISTORY</small>
   </Link>
   <Link to="/services" className="mc-nav-center" aria-label="All services">
    <span>M</span>
   </Link>
   <Link to="/dashboard/otp-orders">
    <ShoppingCart/><small>ORDERS</small>
   </Link>
   <Link to="/dashboard/profile">
    <Settings/><small>SETTINGS</small>
   </Link>
  </nav>
 </div>;
}
