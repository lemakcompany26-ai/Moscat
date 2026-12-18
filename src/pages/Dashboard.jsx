
import React,{useEffect,useState,useCallback} from "react";
import {Link,useNavigate} from "react-router-dom";
import {
 Sun,Moon,Headset,Wallet,Copy,Smartphone,Mail,Shield,
 CreditCard,Globe,History,ShoppingCart,Settings,LayoutGrid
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

const money=n=>new Intl.NumberFormat("en-NG",{
 style:"currency",currency:"NGN"
}).format(Number(n||0));

export default function Dashboard(){
 const navigate=useNavigate();

 const [user,setUser]=useState(null);
 const [balance,setBalance]=useState(null);
 const [activity,setActivity]=useState([]);
 const [copied,setCopied]=useState(false);
 const [loading,setLoading]=useState(true);
 const [lightMode,setLightMode]=useState(
  ()=>localStorage.getItem("moscat-theme")==="light"
 );

 // Apply the selected theme immediately and persist it.
 useEffect(()=>{
  const theme=lightMode?"light":"dark";
  document.documentElement.dataset.moscatTheme=theme;
  document.documentElement.classList.toggle(
   "moscat-light-mode",lightMode
  );
  localStorage.setItem("moscat-theme",theme);
 },[lightMode]);

 const load=useCallback(async()=>{
  try{
   const {data:{user:currentUser},error:authError}=
    await supabase.auth.getUser();

   if(authError||!currentUser){
    setUser(null);
    setBalance(null);
    setActivity([]);
    setLoading(false);
    return;
   }

   // Administrators should not remain on the customer dashboard.
   if(currentUser.app_metadata?.role==="admin"){
    navigate("/admin",{replace:true});
    return;
   }

   setUser(currentUser);

   const [walletResult,transactionResult]=await Promise.all([
    supabase.from("wallets")
     .select("balance")
     .eq("user_id",currentUser.id)
     .maybeSingle(),

    supabase.from("wallet_transactions")
     .select("id,type,amount,description,status,created_at")
     .eq("user_id",currentUser.id)
     .order("created_at",{ascending:false})
     .limit(4)
   ]);

   if(!walletResult.error){
    setBalance(Number(walletResult.data?.balance||0));
   }

   if(!transactionResult.error){
    setActivity(transactionResult.data||[]);
   }
  }catch(error){
   console.error("Dashboard loading error:",error);
  }finally{
   setLoading(false);
  }
 },[navigate]);

 useEffect(()=>{
  load();

  const {data:{subscription}}=
   supabase.auth.onAuthStateChange((event)=>{
    if(event==="SIGNED_OUT"){
     setUser(null);
     setBalance(null);
     setActivity([]);
     setLoading(false);
    }else if(event==="SIGNED_IN"||event==="TOKEN_REFRESHED"){
     load();
    }
   });

  return()=>subscription.unsubscribe();
 },[load]);

 const name=
  user?.user_metadata?.full_name||
  user?.user_metadata?.name||
  user?.email?.split("@")[0]||
  "MOSCAT USER";

 const first=name.trim().split(/\s+/)[0]||"USER";

 async function copyAccount(){
  try{
   await navigator.clipboard.writeText("9022143559");
   setCopied(true);
   window.setTimeout(()=>setCopied(false),1800);
  }catch{
   setCopied(false);
  }
 }

 const isCredit=type=>type==="credit"||type==="refund";

 return(
  <div className={`mc-dashboard ${lightMode?"is-light":"is-dark"}`}>

   <style>{`
    .mc-theme-toggle{
     width:46px;height:46px;display:grid;place-items:center;
     border:1px solid #ffffff55;border-radius:50%;
     background:#ffffff20;color:inherit;cursor:pointer;
    }
    .mc-theme-toggle svg{width:22px;height:22px}
    .mc-dashboard.is-light{
     min-height:100vh;background:#f5f5fa;color:#171522;
    }
    .mc-dashboard.is-light .mc-dash-hero{
     background:linear-gradient(145deg,#eee8ff,#d9ccff 55%,#c7b4ff);
     color:#211936;
    }
    .mc-dashboard.is-light .mc-head-actions a,
    .mc-dashboard.is-light .mc-theme-toggle{
     background:#fff;color:#38245f;border-color:#ded8e9;
    }
    .mc-dashboard.is-light .mc-avatar{
     background:#fff;color:#6842a4;border-color:#fff;
    }
    .mc-dashboard.is-light .mc-account-pill{
     background:#fff;color:#252033;border-color:#ded8e9;
    }
    .mc-dashboard.is-light .mc-dash-content{color:#211d2c}
    .mc-dashboard.is-light .mc-service-panel,
    .mc-dashboard.is-light .mc-activity{
     background:#fff;border-color:#e5e1ed;color:#211d2c;
    }
    .mc-dashboard.is-light .mc-service-tile{color:#262033}
    .mc-dashboard.is-light .mc-service-icon{
     background:#f0eaff;color:#7851b7;
    }
    .mc-dashboard.is-light .mc-activity-heading h2,
    .mc-dashboard.is-light .mc-wallet-activity b{
     color:#262033;
    }
    .mc-dashboard.is-light .mc-activity-heading a{color:#7950b5}
    .mc-dashboard.is-light .mc-wallet-activity{border-color:#ece8f1}
    .mc-dashboard.is-light .mc-wallet-activity small,
    .mc-dashboard.is-light .mc-activity-empty p{
     color:#777181;
    }
    .mc-dashboard.is-light .mc-activity-empty{color:#332b43}
    .mc-dashboard.is-light .mc-bottom-nav{
     background:#fff;border-color:#e1dce9;
     box-shadow:0 8px 30px #34234b18;
    }
    .mc-dashboard.is-light .mc-bottom-nav>a{color:#777181}
    .mc-dashboard.is-light .mc-bottom-nav>a.selected{color:#7851b7}
    .mc-dashboard.is-light .mc-fund-btn{
     background:#7950b5;color:#fff;
    }
   `}</style>

   <section className="mc-dash-hero">
    <header className="mc-dash-header">
     <div className="mc-user">
      <div className="mc-avatar">
       {first.charAt(0).toUpperCase()}
      </div>
      <div>
       <small>GOOD DAY</small>
       <strong>@{first}</strong>
      </div>
     </div>

     <div className="mc-head-actions">
      <button
       type="button"
       className="mc-theme-toggle"
       onClick={()=>setLightMode(v=>!v)}
       aria-label={lightMode?"Switch to dark mode":"Switch to light mode"}
       title={lightMode?"Switch to dark mode":"Switch to light mode"}
      >
       {lightMode?<Moon/>:<Sun/>}
      </button>

      <Link to="/dashboard/support" aria-label="Support">
       <Headset/>
      </Link>
     </div>
    </header>

    <button
     type="button"
     className="mc-account-pill"
     onClick={copyAccount}
    >
     <span>OPay / PalmPay</span>
     <i/>
     <strong>9022143559</strong>
     <Copy size={19}/>
     {copied&&<small>Copied!</small>}
    </button>

    <div className="mc-balance-row">
     <div>
      <span>Available Balance</span>
      <h1>
       {loading?"Loading...":money(balance)}
      </h1>
      <small>Verified wallet balance</small>
     </div>

     <Link to="/dashboard/wallet" className="mc-fund-btn">
      <Wallet size={19}/>
      Fund Wallet
     </Link>
    </div>
   </section>

   <main className="mc-dash-content">
    <section className="mc-dashboard-advert">
     <AdSlider/>
    </section>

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
      <h2>RECENT ACTIVITY</h2>
      <Link to="/dashboard/transactions">VIEW ALL</Link>
     </div>

     {loading?(
      <div className="mc-activity-empty">
       <p>Loading wallet activity...</p>
      </div>
     ):activity.length===0?(
      <div className="mc-activity-empty">
       <span><History/></span>
       <strong>No wallet activity yet</strong>
       <p>Your confirmed wallet transactions will appear here.</p>
      </div>
     ):activity.map(t=>(
      <article className="mc-wallet-activity" key={t.id}>
       <span className={isCredit(t.type)?"positive":""}>
        <History/>
       </span>
       <div>
        <b>{t.description||"Wallet transaction"}</b>
        <small>{new Date(t.created_at).toLocaleString()}</small>
       </div>
       <strong className={isCredit(t.type)?"positive":""}>
        {isCredit(t.type)?"+":"-"}{money(t.amount)}
       </strong>
      </article>
     ))}
    </section>
   </main>

   <nav className="mc-bottom-nav">
    <Link to="/dashboard" className="selected">
     <LayoutGrid/><small>HOME</small>
    </Link>
    <Link to="/dashboard/transactions">
     <History/><small>HISTORY</small>
    </Link>
    <Link to="/services" className="mc-nav-center">
     <span>M</span>
    </Link>
    <Link to="/dashboard/otp-orders">
     <ShoppingCart/><small>ORDERS</small>
    </Link>
    <Link to="/dashboard/profile">
     <Settings/><small>SETTINGS</small>
    </Link>
   </nav>
  </div>
 );
}
