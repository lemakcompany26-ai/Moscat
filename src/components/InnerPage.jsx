
import React from "react";
import {useLocation,useNavigate,Link} from "react-router-dom";
import {
 ArrowLeft,LayoutGrid,History,ShoppingCart,Settings,Wallet
} from "lucide-react";

export default function InnerPage({title,desc,children}){
 const navigate=useNavigate();
 const location=useLocation();
 const path=location.pathname;

 const active=path==="/dashboard"?"home":
  path.includes("transactions")?"history":
  path.includes("otp-orders")?"orders":
  path.includes("profile")?"settings":"";

 function back(){
  if(window.history.length>1)navigate(-1);
  else navigate("/dashboard");
 }

 return (
  <main className="mos-inner mos-app-page">
   <header className="mos-inner-topbar">
    <button type="button" className="mos-page-back"
     onClick={back} aria-label="Go back">
     <ArrowLeft size={24}/>
    </button>
    <div className="mos-page-heading">
     <h1>{title}</h1>
     {desc&&<p>{desc}</p>}
    </div>
   </header>

   <section className="mos-inner-content">
    {children}
   </section>

   <nav className="mc-bottom-nav mos-global-bottom-nav">
    <Link to="/dashboard" className={active==="home"?"selected":""}>
     <LayoutGrid size={21}/><small>HOME</small>
    </Link>
    <Link to="/dashboard/transactions" className={active==="history"?"selected":""}>
     <History size={21}/><small>HISTORY</small>
    </Link>
    <Link to="/services" className="mc-nav-center" aria-label="Services">
     <span><Wallet size={24}/></span>
    </Link>
    <Link to="/dashboard/otp-orders" className={active==="orders"?"selected":""}>
     <ShoppingCart size={21}/><small>ORDERS</small>
    </Link>
    <Link to="/dashboard/profile" className={active==="settings"?"selected":""}>
     <Settings size={21}/><small>SETTINGS</small>
    </Link>
   </nav>
  </main>
 );
}
