
import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Smartphone, Mail, Phone, Shield, Wallet, CreditCard,
  History, ShoppingCart, Settings, ArrowUpRight, Headphones
} from "lucide-react";

const services = [
  { name:"SMS OTP", icon:Smartphone, url:"/services/sms-otp" },
  { name:"EMAIL OTP", icon:Mail, url:"/services/email-otp" },
  { name:"RENT NUMBER", icon:Phone, url:"/services/number-rentals" },
  { name:"PROXIES", icon:Shield, url:"/services/residential-proxies" },
  { name:"BILLS & PAYMENTS", icon:Wallet, url:"/services/bills" },
  { name:"VIRTUAL CARDS", icon:CreditCard, url:"/services/virtual-usd-cards" }
];

export default function Dashboard() {
  const location = useLocation();

  const nav = [
    { label:"HOME", icon:History, url:"/dashboard" },
    { label:"HISTORY", icon:History, url:"/dashboard/transactions" },
    { label:"FUND WALLET", icon:Wallet, url:"/dashboard/wallet", center:true },
    { label:"ORDERS", icon:ShoppingCart, url:"/dashboard/otp-orders" },
    { label:"SETTINGS", icon:Settings, url:"/dashboard/profile" }
  ];

  return (
    <div className="mc-dashboard">
      <header className="mc-hero">
        <div className="mc-user">
          <div className="mc-avatar">M</div>
          <div>
            <small>WELCOME TO MOSCAT</small>
            <h2>Your account</h2>
          </div>
          <Link to="/dashboard/support" className="mc-head-icon">
            <Headphones size={23}/>
          </Link>
        </div>

        <Link to="/dashboard/wallet" className="mc-account">
          <span>Wallet</span>
          <b>View balance</b>
          <ArrowUpRight size={18}/>
        </Link>

        <div className="mc-balance">
          <div>
            <small>AVAILABLE BALANCE</small>
            <h1>••••••</h1>
            <Link to="/dashboard/wallet">Open wallet</Link>
          </div>
          <Link to="/dashboard/wallet" className="mc-fund">
            <Wallet size={19}/> Fund Wallet
          </Link>
        </div>
      </header>

      <main className="mc-content">
        <section className="mc-service-grid">
          {services.map(({name,icon:Icon,url}) => (
            <Link to={url} className="mc-service" key={url}>
              <span className="mc-service-icon"><Icon size={27}/></span>
              <strong>{name}</strong>
            </Link>
          ))}
        </section>

        <section className="mc-activity">
          <div className="mc-activity-head">
            <h3>RECENT ACTIVITY</h3>
            <Link to="/dashboard/transactions">VIEW ALL</Link>
          </div>
          <div className="mc-empty">
            <History size={27}/>
            <p>Your recent transactions will appear here.</p>
            <Link to="/dashboard/transactions">View transaction history</Link>
          </div>
        </section>
      </main>

      <nav className="mc-bottom-nav">
        {nav.map(({label,icon:Icon,url,center}) => (
          <Link
            to={url}
            key={url}
            className={`${center?"mc-nav-center":""} ${location.pathname===url?"selected":""}`}
          >
            <span><Icon size={center?27:24}/></span>
            <small>{label}</small>
          </Link>
        ))}
      </nav>
    </div>
  );
}
