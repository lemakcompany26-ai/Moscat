
import React,{useState} from "react";
import {Link,useLocation} from "react-router-dom";
import {services} from "../data/services";

const demoTransactions=[
 {name:"Wallet funding",date:"Demo activity",amount:"+₦5,000",status:"Demo"},
 {name:"SMS OTP request",date:"Demo activity",amount:"₦250",status:"Demo"},
 {name:"Data bundle",date:"Demo activity",amount:"₦1,500",status:"Demo"}
];

export default function Dashboard(){
 const [open,setOpen]=useState(false);
 const location=useLocation();
 const path=location.pathname;

 return <div className="mos-dashboard">
  <aside className={`mos-sidebar ${open?"mos-sidebar-open":""}`}>
   <Link to="/" className="mos-brand">MOSCAT<span>.</span></Link>
   <div className="mos-side-label">WORKSPACE</div>
   <Link to="/dashboard" onClick={()=>setOpen(false)} className={`mos-nav ${path==="/dashboard"?"active":""}`}>▦ <span>Overview</span></Link>
   <div className="mos-side-label">SERVICES</div>
   <nav className="mos-service-nav">
    {services.map(s=><Link key={s.slug} to={`/services/${s.slug}`} onClick={()=>setOpen(false)} className="mos-nav"><span>{s.icon}</span><span>{s.name}</span></Link>)}
   </nav>
   <div className="mos-side-label">ACCOUNT</div>
   <Link to="/dashboard/wallet" className="mos-nav">◈ <span>Wallet</span></Link>
   <Link to="/dashboard/transactions" className="mos-nav">↔ <span>Transactions</span></Link>
   <Link to="/dashboard/profile" className="mos-nav">◎ <span>My Profile</span></Link>
   <Link to="/dashboard/support" className="mos-nav">◌ <span>Help & Support</span></Link>
   <Link to="/login" className="mos-nav mos-logout">↪ <span>Sign out</span></Link>
  </aside>

  {open&&<button className="mos-sidebar-backdrop" onClick={()=>setOpen(false)} aria-label="Close navigation"/>}

  <section className="mos-dashboard-main">
   <header className="mos-dashboard-top">
    <button className="mos-menu-button" onClick={()=>setOpen(!open)} aria-label="Toggle menu">☰</button>
    <div><strong>Customer Dashboard</strong><small>Welcome to your MOSCAT workspace</small></div>
    <Link to="/dashboard/profile" className="mos-avatar">M</Link>
   </header>

   <div className="mos-dashboard-content">
    <div className="mos-welcome">
     <div><span className="mos-eyebrow">YOUR WORKSPACE</span><h1>Welcome to MOSCAT</h1><p>Manage your digital services from one place.</p></div>
     <Link to="/services" className="mos-primary-btn">Explore services</Link>
    </div>

    <div className="mos-stat-grid">
     <article className="mos-stat-card"><span>Wallet balance</span><strong>₦0.00</strong><small>Demo display · Not connected</small></article>
     <article className="mos-stat-card"><span>Total transactions</span><strong>0</strong><small>Live history coming soon</small></article>
     <article className="mos-stat-card"><span>Active services</span><strong>0</strong><small>Provider connection pending</small></article>
    </div>

    <section className="mos-dashboard-section">
     <div className="mos-section-heading"><div><h2>Quick access</h2><p>Choose a service to get started.</p></div><Link to="/services">View all</Link></div>
     <div className="mos-quick-grid">
      {services.slice(0,8).map(s=><Link to={`/services/${s.slug}`} className="mos-quick-card" key={s.slug}><span>{s.icon}</span><strong>{s.name}</strong><small>Open service ↗</small></Link>)}
     </div>
    </section>

    <section className="mos-dashboard-section">
     <div className="mos-section-heading"><div><h2>Recent activity</h2><p>Your latest wallet and service transactions.</p></div><Link to="/dashboard/transactions">View history</Link></div>
     <div className="mos-activity-card">
      {demoTransactions.map((t,i)=><div className="mos-activity-row" key={i}><div className="mos-activity-icon">{i===0?"＋":i===1?"📩":"📶"}</div><div className="mos-activity-name"><strong>{t.name}</strong><small>{t.date}</small></div><strong className="mos-demo-amount">{t.amount}</strong><span className="mos-demo-tag">{t.status}</span></div>)}
      <p className="mos-demo-note">Sample layout only. These are not real account transactions.</p>
     </div>
    </section>
   </div>
  </section>
 </div>;
}
