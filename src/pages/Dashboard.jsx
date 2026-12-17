import AdSlider from "../components/AdSlider";
import React,{useState} from "react";
import {Link,useLocation} from "react-router-dom";

const cards=[
 ["📩","SMS OTP","Receive verification codes","/services/sms-otp"],
 ["📧","Email OTP","Get email verification codes","/services/email-otp"],
 ["📱","Number Rentals","Rent numbers for longer use","/services/number-rentals"],
 ["🌐","Residential Proxies","Browse available proxy plans","/services/residential-proxies"],
 ["💳","Virtual Cards","Apply for digital payment cards","/services/virtual-usd-cards"],
 ["💡","Bills & Payments","Airtime, data, betting and electricity","/services/bills"]
];

export default function Dashboard(){
 const [open,setOpen]=useState(false);
 const path=useLocation().pathname;

 const nav=[
  ["▦","Overview","/dashboard"],
  ["📩","SMS OTP","/services/sms-otp"],
  ["💬","OTP Inbox","/dashboard/otp-orders"],
  ["📧","Email OTP","/services/email-otp"],
  ["📱","Number Rentals","/services/number-rentals"],
  ["🌐","Proxies","/services/residential-proxies"],
  ["💳","Virtual Cards","/services/virtual-usd-cards"],
  ["💡","Bills & Payments","/services/bills"],
  ["◈","Wallet","/dashboard/wallet"],
  ["↔","Transactions","/dashboard/transactions"],
  ["◎","My Profile","/dashboard/profile"],
  ["🔔","Notifications","/dashboard/notifications"],
  ["◌","Support","/dashboard/support"]
 ];

 return <div className="mos-dashboard">
  <aside className={`mos-sidebar ${open?"mos-sidebar-open":""}`}>
   <Link to="/" className="mos-brand">MOSCAT<span>.</span></Link>
   <div className="mos-side-label">WORKSPACE</div>
   {nav.map(([icon,label,url])=><Link key={url}
    onClick={()=>setOpen(false)} to={url}
    className={`mos-nav ${path===url?"active":""}`}>
    {icon} <span>{label}</span>
   </Link>)}
   <Link to="/login" className="mos-nav mos-logout">↪ <span>Sign out</span></Link>
  </aside>

  {open&&<button className="mos-sidebar-backdrop"
   onClick={()=>setOpen(false)} aria-label="Close menu"/>}

  <section className="mos-dashboard-main">
   <header className="mos-dashboard-top">
    <button className="mos-menu-button" onClick={()=>setOpen(!open)}>☰</button>
    <div><strong>Customer Dashboard</strong>
     <small>Your MOSCAT digital services workspace</small></div>
    <Link to="/dashboard/profile" className="mos-avatar">M</Link>
   </header>

   <main className="mos-dashboard-content">
    <div className="mos-welcome">
     <div>
      <span className="mos-eyebrow">WELCOME TO MOSCAT</span>
      <h1>Everything you need, in one place.</h1>
      <p>Choose a service to get started.</p>
     </div>
     <Link to="/services" className="mos-primary-btn">All services</Link>
    </div>

    <div className="mos-stat-grid">
     <article className="mos-stat-card">
      <span>Wallet balance</span><strong>—</strong>
      <small>Wallet connection pending</small>
     </article>
     <article className="mos-stat-card">
      <span>Transactions</span><strong>—</strong>
      <small>Your transaction history</small>
     </article>
     <article className="mos-stat-card">
      <span>OTP orders</span><strong>—</strong>
      <small><Link to="/dashboard/otp-orders">Open OTP inbox ↗</Link></small>
     </article>
    </div>

    <section className="mos-dashboard-section">
     <div className="mos-section-heading">
      <div><h2>Our Services</h2>
       <p>Six ways to access MOSCAT services.</p></div>
     </div>
     <div className="mos-quick-grid mos-six-grid">
      {cards.map(([icon,name,desc,url])=><Link to={url}
       className="mos-quick-card" key={url}>
       <span>{icon}</span><strong>{name}</strong>
       <small>{desc}</small><small>Open service ↗</small>
      </Link>)}
     </div>
    </section>

    <section className="mos-dashboard-section">
     <div className="mos-section-heading">
      <div><h2>Quick Account Access</h2>
       <p>Manage your account and get assistance.</p></div>
     </div>
     <AdSlider />
     <div className="mos-quick-grid">
      <Link to="/dashboard/wallet" className="mos-quick-card">
       <span>◈</span><strong>My Wallet</strong><small>Funding and account details</small>
      </Link>
      <Link to="/dashboard/transactions" className="mos-quick-card">
       <span>↔</span><strong>Transactions</strong><small>View transaction history</small>
      </Link>
      <Link to="/dashboard/profile" className="mos-quick-card">
       <span>◎</span><strong>My Profile</strong><small>Update your information</small>
      </Link>
      <Link to="/dashboard/support" className="mos-quick-card">
       <span>◌</span><strong>Support</strong><small>Contact MOSCAT support</small>
      </Link>
     </div>
    </section>
    <p className="mos-demo-note">Prices, availability and transactions depend on provider and backend confirmation.</p>
   </main>
  </section>
 </div>;
}
