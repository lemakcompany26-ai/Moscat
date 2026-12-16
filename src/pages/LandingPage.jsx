
import React,{useState} from "react";
import {Link} from "react-router-dom";
import {services} from "../data/services";
import "./LandingPage.css";
import {Menu,X,ArrowRight,ArrowUpRight,ShieldCheck,Smartphone,Mail,Globe,Wifi,Wallet,Zap,CheckCircle2,ChevronRight,Activity,Lock,Radio,Megaphone} from "lucide-react";

const promos=[
["MOSCAT SERVICE UPDATE","Explore SMS OTP, email OTP and supported virtual number services.","M"],
["AIRTIME & DATA","Explore mobile top-ups and data bundles from one workspace.","↗"],
["TRAVEL CONNECTIVITY","Discover eSIM options for supported destinations.","✈"],
["DEVELOPER ACCESS","Explore MOSCAT API and reseller services.","⌘"]
];

const features=[
["One Digital Workspace","Explore multiple digital services from one account.",Wallet],
["Verification Services","Browse SMS OTP, email OTP and number rentals.",ShieldCheck],
["Connectivity Options","Explore data, airtime, eSIM and proxy services.",Globe],
["Developer Tools","Discover API and reseller options.",Zap]
];

function Header(){
 const[open,setOpen]=useState(false);
 return <header className="mh-header"><div className="mh-nav">
  <Link to="/" className="mh-logo"><span>M</span> MOSCAT</Link>
  <nav className={open?"mh-links mh-open":"mh-links"}>
   <a href="#home" onClick={()=>setOpen(false)}>Home</a><a href="#services" onClick={()=>setOpen(false)}>Services</a><a href="#features" onClick={()=>setOpen(false)}>Features</a><a href="#about" onClick={()=>setOpen(false)}>About</a>
   <Link className="mh-mobile-link" to="/login">Login</Link><Link className="mh-mobile-link mh-mobile-cta" to="/register">Create account</Link>
  </nav>
  <div className="mh-actions"><Link to="/login">Login</Link><Link className="mh-button" to="/register">Get Started <ArrowUpRight size={16}/></Link></div>
  <button className="mh-menu" onClick={()=>setOpen(!open)} aria-label="Toggle navigation">{open?<X/>:<Menu/>}</button>
 </div></header>
}

function Preview(){
 return <div className="mh-preview-wrap">
  <div className="mh-preview">
   <div className="mh-window-head"><b><span/> MOSCAT WORKSPACE</b><div><i/><i/><i/></div></div>
   <div className="mh-window-body">
    <aside className="mh-side">
     <b className="mh-selected"><Activity/> Overview</b><b><Smartphone/> SMS OTP</b><b><Mail/> Email OTP</b><b><Globe/> Proxies</b><b><Wallet/> Wallet</b><b><Lock/> Account</b>
    </aside>
    <div className="mh-dash">
     <div className="mh-dash-title"><div><small>YOUR WORKSPACE</small><h3>Service overview</h3></div><span>M</span></div>
     <div className="mh-balance"><small>WALLET BALANCE</small><h2>₦••••••</h2><p>Sign in to view your balance</p><Wallet size={27}/></div>
     <div className="mh-stats"><div><Smartphone/><b>15</b><small>Service groups</small></div><div><Radio/><b>—</b><small>Provider status</small></div><div><CheckCircle2/><b>—</b><small>Your orders</small></div></div>
     <small className="mh-popular">EXPLORE SERVICES</small>
     <div className="mh-mini"><span><Smartphone/></span><div><b>SMS Verification</b><small>Check provider availability</small></div><ChevronRight/></div>
     <div className="mh-mini"><span><Wifi/></span><div><b>Data Bundles</b><small>Browse available plans</small></div><ChevronRight/></div>
    </div>
   </div>
  </div>
  <div className="mh-float mh-float-one"><CheckCircle2/><div><b>15 service groups</b><small>Explore the catalogue</small></div></div>
  <div className="mh-float mh-float-two"><Wallet/><div><b>One workspace</b><small>Your digital services</small></div></div>
 </div>
}

function Hero(){
 return <section className="mh-hero" id="home">
  <div className="mh-hero-copy">
   <div className="mh-eyebrow"><span/> YOUR DIGITAL SERVICES PLATFORM</div>
   <h1>Digital services,<br/><em>made simple.</em></h1>
   <p>Explore virtual numbers, SMS verification, email OTP, proxies, travel eSIMs, airtime, data and more — from one MOSCAT account.</p>
   <div className="mh-hero-buttons"><Link className="mh-button" to="/register">Create Your Account <ArrowRight size={17}/></Link><a className="mh-outline" href="#services">Explore Services <ChevronRight size={17}/></a></div>
   <div className="mh-trust"><span><ShieldCheck/> Account workspace</span><span><Globe/> Supported destinations</span><span><Zap/> Simple experience</span></div>
  </div>
  <Preview/>
  <div className="mh-highlights"><div><b>15 SERVICE GROUPS</b><small>One service catalogue</small></div><div><b>ONE ACCOUNT</b><small>One connected workspace</small></div><div><b>PROVIDER BASED</b><small>Availability checked at order</small></div></div>
 </section>
}

function Promotions(){
 const items=[...promos,...promos];
 return <section className="mh-promo">
  <div className="mh-promo-intro"><small><Megaphone size={14}/> MOSCAT UPDATES</small><h2>Discover what's happening.</h2><p>Service highlights and platform announcements.</p></div>
  <div className="mh-promo-content"><div className="mh-promo-window"><div className="mh-promo-track">
   {items.map(([title,desc,mark],i)=><article className="mh-promo-card" key={title+i}><span className="mh-promo-icon">{mark}</span><div><b>{title}</b><p>{desc}</p></div><small>UPDATE</small></article>)}
  </div></div><p className="mh-promo-note">Sample announcements for preview. Live advertising campaigns will be connected through the MOSCAT admin system.</p></div>
 </section>
}

function Services(){
 return <section className="mh-section" id="services">
  <div className="mh-section-title"><small>MOSCAT SERVICE CATALOGUE</small><h2>Everything you need,<br/><em>in one place.</em></h2><p>Explore our digital service categories and see what MOSCAT offers.</p></div>
  <div className="mh-service-grid">{services.map(s=><Link to={"/services/"+s.slug} className="mh-service" key={s.slug}><div className="mh-service-top"><span>{s.icon||<Zap/>}</span><ArrowUpRight/></div><h3>{s.name}</h3><p>{s.description}</p><div className="mh-service-bottom">{s.category}<ChevronRight size={16}/></div></Link>)}</div>
  <div className="mh-service-foot"><span>Prices, stock and availability depend on connected providers.</span><Link to="/services">View all services <ArrowRight size={16}/></Link></div>
 </section>
}

function Features(){
 return <section className="mh-features" id="features"><div className="mh-section-title"><small>WHY MOSCAT</small><h2>One platform.<br/><em>More possibilities.</em></h2><p>A straightforward way to explore and manage digital services.</p></div>
  <div className="mh-feature-grid">{features.map(([title,desc,Icon])=><article className="mh-feature" key={title}><span><Icon/></span><h3>{title}</h3><p>{desc}</p></article>)}</div>
 </section>
}

function Steps(){
 return <section className="mh-section mh-steps" id="about"><div className="mh-section-title"><small>GETTING STARTED</small><h2>Start in <em>three steps.</em></h2><p>Get familiar with the MOSCAT platform.</p></div>
  <div className="mh-step-grid"><article><b>01</b><Lock/><h3>Create an account</h3><p>Register for a MOSCAT account.</p></article><article><b>02</b><Wallet/><h3>Fund your wallet</h3><p>Use an available payment method when enabled.</p></article><article><b>03</b><ArrowUpRight/><h3>Choose a service</h3><p>Review availability and service details before ordering.</p></article></div>
 </section>
}

function AppSection(){
 return <section className="mh-app"><div><small>MOSCAT ON THE GO</small><h2>Your digital services.<br/><em>Wherever you go.</em></h2><p>Access your MOSCAT workspace from your phone and stay connected to your services.</p><Link to="/register" className="mh-button">Get Started <ArrowRight size={17}/></Link></div><div className="mh-phone"><span className="mh-camera"/><b className="mh-phone-logo">M</b><small>WELCOME TO</small><h3>MOSCAT</h3><p>Your digital world, connected.</p><div><small>WALLET BALANCE</small><b>₦••••••</b></div><aside><span><Smartphone/></span><span><Mail/></span><span><Globe/></span></aside></div></section>
}

function Footer(){
 return <footer className="mh-footer"><div className="mh-footer-grid"><div><Link to="/" className="mh-logo"><span>M</span> MOSCAT</Link><p>Your digital services platform. One account for multiple digital products and services.</p></div><div><b>Platform</b><a href="#services">Services</a><a href="#features">Features</a><Link to="/register">Create account</Link><Link to="/login">Login</Link></div><div><b>Services</b><Link to="/services/sms-otp">SMS OTP</Link><Link to="/services/email-otp">Email OTP</Link><Link to="/services/number-rentals">Number rentals</Link><Link to="/services/residential-proxies">Proxies</Link><Link to="/services/travel-esims">Travel eSIM</Link></div><div><b>More</b><Link to="/developer">Developer API</Link><Link to="/support">Support</Link><Link to="/privacy">Privacy policy</Link><Link to="/terms">Terms of service</Link></div></div><div className="mh-footer-bottom">© {new Date().getFullYear()} MOSCAT. All rights reserved.</div></footer>
}

export default function LandingPage(){
 return <div className="moscat-home"><Header/><main><Hero/><Promotions/><Services/><Features/><Steps/><AppSection/></main><Footer/></div>
}
