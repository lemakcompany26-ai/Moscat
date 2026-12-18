
import React,{useEffect,useState,useCallback} from "react";
import {Link,useNavigate} from "react-router-dom";
import {
 Sun,Moon,Headset,Wallet,Copy,Smartphone,Mail,Shield,
 CreditCard,Globe,History,ShoppingCart,Settings,LayoutGrid,
 ArrowDownLeft,ArrowUpRight,RefreshCw,Receipt,Clock
} from "lucide-react";
import {supabase} from "../lib/supabase";
import AdSlider from "../components/AdSlider";

const services=[
 {name:"SMS OTP",icon:Smartphone,to:"/services/sms-otp"},
 {name:"EMAIL OTP",icon:Mail,to:"/services/email-otp"},
 {name:"RENT NUMBER",icon:Smartphone,to:"/services/number-rentals"},
 {name:"PROXIES",icon:Shield,to:"/services/residential-proxies"},
 {name:"BILLS",icon:Globe,to:"/services/bills"},
 {name:"VIRTUAL CARDS",icon:CreditCard,to:"/services/virtual-usd-cards"}
];

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG",{
 minimumFractionDigits:2,maximumFractionDigits:2
});

const date=d=>d?new Date(d).toLocaleString("en-NG",{
 day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"
}):"";

const creditType=t=>["credit","refund","deposit","wallet_funding"].includes(
 String(t||"").toLowerCase()
);

const statusColor=s=>{
 const v=String(s||"").toLowerCase();
 if(["success","successful","completed","received","paid","confirmed"].includes(v))return "success";
 if(["failed","cancelled","expired","rejected"].includes(v))return "failed";
 return "pending";
};

function activityIcon(item){
 if(item.kind==="wallet"){
  return creditType(item.type)?ArrowDownLeft:ArrowUpRight;
 }
 return Receipt;
}

function activityTitle(item){
 if(item.kind==="wallet"){
  return item.description||(
   creditType(item.type)?"Wallet funding":"Wallet transaction"
  );
 }
 return String(item.service||"Service order").replaceAll("-"," ").replaceAll("_"," ");
}

export default function Dashboard(){
 const navigate=useNavigate();
 const [user,setUser]=useState(null);
 const [balance,setBalance]=useState(null);
 const [activity,setActivity]=useState([]);
 const [copied,setCopied]=useState(false);
 const [loading,setLoading]=useState(true);
 const [refreshing,setRefreshing]=useState(false);
 const [lightMode,setLightMode]=useState(
  ()=>localStorage.getItem("moscat-theme")==="light"
 );

 useEffect(()=>{
  const theme=lightMode?"light":"dark";
  document.documentElement.dataset.moscatTheme=theme;
  document.documentElement.classList.toggle("moscat-light-mode",lightMode);
  localStorage.setItem("moscat-theme",theme);
 },[lightMode]);

 const load=useCallback(async()=>{
  try{
   const {data:{user:currentUser},error:authError}=
    await supabase.auth.getUser();

   if(authError||!currentUser){
    setUser(null);setBalance(null);setActivity([]);setLoading(false);
    return;
   }

   if(currentUser.app_metadata?.role==="admin"){
    navigate("/admin",{replace:true});
    return;
   }

   setUser(currentUser);

   const [walletResult,walletTxResult,ordersResult]=await Promise.all([
    supabase.from("wallets")
     .select("balance")
     .eq("user_id",currentUser.id)
     .maybeSingle(),

    supabase.from("wallet_transactions")
     .select("id,type,amount,description,status,created_at,reference")
     .eq("user_id",currentUser.id)
     .order("created_at",{ascending:false})
     .limit(12),

    supabase.from("moscat_orders_summary")
     .select("id,service,price,currency,created_at,status,reference,source")
     .eq("user_id",currentUser.id)
     .order("created_at",{ascending:false})
     .limit(12)
   ]);

   if(!walletResult.error){
    setBalance(Number(walletResult.data?.balance||0));
   }

   const walletRows=(walletTxResult.error?[]:walletTxResult.data||[])
    .map(t=>({...t,kind:"wallet",amount:Number(t.amount||0)}));

   const orderRows=(ordersResult.error?[]:ordersResult.data||[])
    .map(t=>({...t,kind:"order",amount:Number(t.price||0)}));

   const combined=[...walletRows,...orderRows]
    .sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0))
    .filter((item,index,array)=>
     array.findIndex(x=>
      x.kind===item.kind&&String(x.id)===String(item.id)
     )===index
    );

   setActivity(combined.slice(0,6));
  }catch(error){
   console.error("Dashboard loading error:",error);
  }finally{
   setLoading(false);
   setRefreshing(false);
  }
 },[navigate]);

 useEffect(()=>{
  load();
  const {data:{subscription}}=supabase.auth.onAuthStateChange(event=>{
   if(event==="SIGNED_OUT"){
    setUser(null);setBalance(null);setActivity([]);setLoading(false);
   }else if(event==="SIGNED_IN"||event==="TOKEN_REFRESHED"){
    load();
   }
  });
  return()=>subscription.unsubscribe();
 },[load]);

 const name=user?.user_metadata?.full_name||
  user?.user_metadata?.name||user?.email?.split("@")[0]||"MOSCAT USER";
 const first=name.trim().split(/\s+/)[0]||"USER";

 async function copyAccount(){
  try{
   await navigator.clipboard.writeText("9022143559");
   setCopied(true);
   window.setTimeout(()=>setCopied(false),1800);
  }catch{setCopied(false);}
 }

 const refreshActivity=()=>{
  setRefreshing(true);
  load();
 };

 return(
  <div className={`mc-dashboard ${lightMode?"is-light":"is-dark"}`}>
   <style>{`
    .mc-dashboard{min-height:100vh;padding-bottom:95px}
    .mc-theme-toggle{width:46px;height:46px;display:grid;place-items:center;border:1px solid #ffffff55;border-radius:50%;background:#ffffff20;color:inherit;cursor:pointer}
    .mc-dashboard.is-light{background:#f5f5fa;color:#171522}
    .mc-dashboard.is-light .mc-dash-hero{background:linear-gradient(145deg,#eee8ff,#d9ccff 55%,#c7b4ff);color:#211936}
    .mc-dashboard.is-light .mc-head-actions a,.mc-dashboard.is-light .mc-theme-toggle{background:#fff;color:#38245f;border-color:#ded8e9}
    .mc-dashboard.is-light .mc-avatar{background:#fff;color:#6842a4;border-color:#fff}
    .mc-dashboard.is-light .mc-account-pill{background:#fff;color:#252033;border-color:#ded8e9}
    .mc-dashboard.is-light .mc-dash-content{color:#211d2c}
    .mc-dashboard.is-light .mc-service-panel,.mc-dashboard.is-light .mc-activity{background:#fff;border-color:#e5e1ed;color:#211d2c}
    .mc-dashboard.is-light .mc-service-tile{color:#262033}
    .mc-dashboard.is-light .mc-service-icon{background:#f0eaff;color:#7851b7}
    .mc-dashboard.is-light .mc-activity-heading h2{color:#211d2c}
    .mc-dashboard.is-light .mc-activity-heading p,.mc-dashboard.is-light .mc-activity-empty p{color:#777181}
    .mc-dashboard.is-light .mc-activity-heading a{color:#7950b5}
    .mc-dashboard.is-light .mc-activity-card{background:#faf9fd;border-color:#ebe6f3}
    .mc-dashboard.is-light .mc-activity-card-title{color:#282139}
    .mc-dashboard.is-light .mc-activity-meta{color:#817a91}
    .mc-dashboard.is-light .mc-activity-amount{color:#272137}
    .mc-dashboard.is-light .mc-activity-empty{color:#332b43}
    .mc-dashboard.is-light .mc-bottom-nav{background:#fff;border-color:#e1dce9;box-shadow:0 8px 30px #34234b18}
    .mc-dashboard.is-light .mc-bottom-nav>a{color:#777181}
    .mc-dashboard.is-light .mc-bottom-nav>a.selected{color:#7851b7}
    .mc-dashboard.is-light .mc-fund-btn{background:#7950b5;color:#fff}

    .mc-activity{margin-top:17px;padding:17px;background:linear-gradient(145deg,#171333,#100e25);border:1px solid #33265f;border-radius:19px;color:#fff;box-shadow:0 12px 30px #08061635}
    .mc-activity-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:15px}
    .mc-activity-heading h2{font-size:14px;font-weight:850;letter-spacing:1.15px;color:#fff;margin:0}
    .mc-activity-heading p{font-size:11px;color:#aaa2c6;margin:5px 0 0}
    .mc-activity-heading a{font-size:10px;font-weight:800;letter-spacing:.6px;color:#c4a3ff;text-decoration:none}
    .mc-activity-tools{display:flex;align-items:center;gap:6px}
    .mc-activity-refresh{width:30px;height:30px;display:grid;place-items:center;border:1px solid #ffffff20;border-radius:9px;background:#ffffff0b;color:#c9b4ff}
    .mc-activity-list{display:grid;gap:9px}
    .mc-activity-card{display:flex;align-items:center;gap:11px;min-width:0;padding:12px 10px;border:1px solid #ffffff12;border-radius:13px;background:#ffffff08}
    .mc-activity-icon{width:39px;height:39px;display:grid;place-items:center;flex-shrink:0;border-radius:12px;background:#332653;color:#d4bdff}
    .mc-activity-icon.credit{background:#123b32;color:#65e3b0}
    .mc-activity-icon.debit{background:#3b2437;color:#ff9ab2}
    .mc-activity-info{flex:1;min-width:0}
    .mc-activity-card-title{display:block;color:#fff;font-size:12px;font-weight:750;text-transform:capitalize;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .mc-activity-meta{display:flex;align-items:center;gap:6px;margin-top:5px;color:#aaa2c6;font-size:10px}
    .mc-activity-meta .dot{width:3px;height:3px;border-radius:50%;background:#766b91}
    .mc-activity-amount{font-size:12px;font-weight:850;color:#fff;white-space:nowrap;text-align:right}
    .mc-activity-amount.credit{color:#62e2ad}
    .mc-activity-amount.debit{color:#ff9bb2}
    .mc-activity-status{display:inline-block;margin-top:5px;padding:3px 6px;border-radius:5px;font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.3px}
    .mc-activity-status.success{background:#123b32;color:#65e3b0}
    .mc-activity-status.failed{background:#482532;color:#ff9bb2}
    .mc-activity-status.pending{background:#3d3154;color:#d4bdff}
    .mc-activity-empty{text-align:center;padding:27px 12px;color:#fff}
    .mc-activity-empty span{width:48px;height:48px;margin:0 auto 10px;display:grid;place-items:center;border-radius:15px;background:#30234e;color:#cbb2ff}
    .mc-activity-empty strong{display:block;font-size:13px}
    .mc-activity-empty p{font-size:11px;color:#aaa2c6;margin:7px 0 0}
    @media(max-width:390px){.mc-activity{padding:13px}.mc-activity-card{gap:8px;padding:10px 8px}.mc-activity-icon{width:34px;height:34px}.mc-activity-card-title{font-size:11px}.mc-activity-amount{font-size:11px}}
   `}</style>

   <section className="mc-dash-hero">
    <header className="mc-dash-header">
     <div className="mc-user">
      <div className="mc-avatar">{first.charAt(0).toUpperCase()}</div>
      <div><small>GOOD DAY</small><strong>@{first}</strong></div>
     </div>
     <div className="mc-head-actions">
      <button type="button" className="mc-theme-toggle"
       onClick={()=>setLightMode(v=>!v)}
       aria-label={lightMode?"Switch to dark mode":"Switch to light mode"}>
       {lightMode?<Moon/>:<Sun/>}
      </button>
      <Link to="/dashboard/support" aria-label="Support"><Headset/></Link>
     </div>
    </header>

    <button type="button" className="mc-account-pill" onClick={copyAccount}>
     <span>OPay / PalmPay</span><i/>
     <strong>9022143559</strong><Copy size={19}/>
     {copied&&<small>Copied!</small>}
    </button>

    <div className="mc-balance-row">
     <div>
      <span>Available Balance</span>
      <h1>{loading?"Loading...":money(balance)}</h1>
      <small>Verified wallet balance</small>
     </div>
     <Link to="/dashboard/wallet" className="mc-fund-btn">
      <Wallet size={19}/> Fund Wallet
     </Link>
    </div>
   </section>

   <main className="mc-dash-content">
    <section className="mc-dashboard-advert"><AdSlider/></section>

    <section className="mc-service-panel">
     {services.map(({name,icon:Icon,to})=>(
      <Link key={name} to={to} className="mc-service-tile">
       <span className="mc-service-icon"><Icon/></span>
       <strong>{name}</strong>
      </Link>
     ))}
    </section>

    <section className="mc-activity">
     <div className="mc-activity-heading">
      <div>
       <h2>RECENT ACTIVITY</h2>
       <p>Your latest wallet and service transactions</p>
      </div>
      <div className="mc-activity-tools">
       <button className="mc-activity-refresh" onClick={refreshActivity}
        disabled={refreshing} aria-label="Refresh activity">
        <RefreshCw size={14}/>
       </button>
       <Link to="/dashboard/transactions">VIEW ALL</Link>
      </div>
     </div>

     {loading?(
      <div className="mc-activity-empty"><p>Loading your activity...</p></div>
     ):activity.length===0?(
      <div className="mc-activity-empty">
       <span><History size={23}/></span>
       <strong>No recent activity</strong>
       <p>Your deposits, purchases, refunds and service orders will appear here.</p>
      </div>
     ):(
      <div className="mc-activity-list">
       {activity.map(item=>{
        const isWallet=item.kind==="wallet";
        const credit=isWallet&&creditType(item.type);
        const Icon=activityIcon(item);
        const status=statusColor(item.status);
        return(
         <article className="mc-activity-card" key={`${item.kind}-${item.id}`}>
          <span className={`mc-activity-icon ${credit?"credit":isWallet?"debit":""}`}>
           <Icon size={18}/>
          </span>
          <div className="mc-activity-info">
           <b className="mc-activity-card-title">{activityTitle(item)}</b>
           <div className="mc-activity-meta">
            <Clock size={11}/>{date(item.created_at)}
            <span className="dot"/>
            <span>{isWallet?"Wallet":"Service"}</span>
           </div>
           <span className={`mc-activity-status ${status}`}>
            {item.status||"Recorded"}
           </span>
          </div>
          <strong className={`mc-activity-amount ${credit?"credit":isWallet?"debit":""}`}>
           {isWallet?(credit?"+":"−"):""}{money(item.amount)}
          </strong>
         </article>
        );
       })}
      </div>
     )}
    </section>
   </main>

   <nav className="mc-bottom-nav">
    <Link to="/dashboard" className="selected"><LayoutGrid/><small>HOME</small></Link>
    <Link to="/dashboard/transactions"><History/><small>HISTORY</small></Link>
    <Link to="/services" className="mc-nav-center"><span>M</span></Link>
    <Link to="/dashboard/otp-orders"><ShoppingCart/><small>ORDERS</small></Link>
    <Link to="/dashboard/profile"><Settings/><small>SETTINGS</small></Link>
   </nav>
  </div>
 );
}
