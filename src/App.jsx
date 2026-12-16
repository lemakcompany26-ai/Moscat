
import React from "react";
import {Link} from "react-router-dom";
import ServicesPage from "./pages/ServicesPage";
import ServicePage from "./pages/ServicePage";
import Dashboard from "./pages/Dashboard";
import {
 Menu,X,ArrowRight,ArrowUpRight,ShieldCheck,
 Smartphone,Mail,Globe,Wifi,CreditCard,Code2,
 CalendarDays,Wallet,Zap,CheckCircle2,Clock,
 Copy,Headphones,ChevronRight,Activity,Lock,
 Plane,Signal,Server
} from "lucide-react";
import {useState} from "react";

const services=[
 {name:"SMS OTP",desc:"Receive verification codes using virtual numbers.",icon:Smartphone,tag:"190+ Countries",url:"/sms"},
 {name:"Email OTP",desc:"Temporary email inboxes for online verification.",icon:Mail,tag:"Instant Inbox",url:"/email-otp"},
 {name:"Number Rentals",desc:"Rent virtual numbers for weeks or months.",icon:CalendarDays,tag:"Long-term Access",url:"/rentals"},
 {name:"Residential Proxies",desc:"Private residential IP connections worldwide.",icon:Globe,tag:"Global Locations",url:"/proxies"},
 {name:"Travel eSIMs",desc:"Stay connected with international data plans.",icon:Wifi,tag:"220+ Destinations",url:"/esim"},
 {name:"Virtual USD Cards",desc:"Virtual payment cards for supported customers.",icon:CreditCard,tag:"Nigeria Availability",url:"/cards"},
 {name:"Airtime & Data",desc:"Recharge supported Nigerian mobile networks.",icon:Zap,tag:"Nigeria",url:"/airtime"},
 {name:"Bill Payments",desc:"Pay supported utility and subscription bills.",icon:Wallet,tag:"Nigeria",url:"/bills"},
 {name:"Developer API",desc:"Connect digital services to your application.",icon:Code2,tag:"For Developers",url:"/developer"}
];

const features=[
 ["Fast OTP Delivery","Receive verification messages through supported providers.",Signal],
 ["One Wallet","Manage supported digital service purchases in one place.",Wallet],
 ["Global Services","Explore supported destinations and digital products.",Globe],
 ["Secure Platform","Account protection and monitored transactions.",ShieldCheck]
];

function DashboardPreview(){
 return <div className="preview-wrap">
  <div className="preview-glow"/>
  <div className="preview-window">
   <div className="preview-top">
    <div className="preview-brand"><span/> MOSCAT</div>
    <div className="preview-dots"><i/><i/><i/></div>
   </div>
   <div className="preview-body">
    <aside className="preview-side">
     <div className="side-active"><Activity/> Overview</div>
     <div><Smartphone/> SMS OTP</div>
     <div><Mail/> Email OTP</div>
     <div><Globe/> Proxies</div>
     <div><Wallet/> Wallet</div>
     <div><SettingsIcon/> Settings</div>
    </aside>
    <div className="preview-main">
     <div className="preview-heading">
      <div><small>WELCOME BACK</small><h3>Your dashboard</h3></div>
      <div className="preview-avatar">M</div>
     </div>
     <div className="preview-balance">
      <div><small>WALLET BALANCE</small><h2>₦25,000.00</h2><span>Demo preview</span></div>
      <div className="wallet-symbol"><Wallet/></div>
     </div>
     <div className="preview-stats">
      <div><Smartphone/><b>12</b><small>Orders</small></div>
      <div><Signal/><b>08</b><small>Active numbers</small></div>
      <div><CheckCircle2/><b>10</b><small>Completed</small></div>
     </div>
     <div className="preview-label">RECENT ACTIVITY</div>
     <div className="preview-transaction">
      <div className="transaction-icon"><Smartphone/></div>
      <div><b>SMS Verification</b><small>Demo transaction</small></div>
      <strong>₦1,500</strong>
     </div>
     <div className="preview-transaction">
      <div className="transaction-icon"><Mail/></div>
      <div><b>Email OTP</b><small>Demo transaction</small></div>
      <strong>₦800</strong>
     </div>
    </div>
   </div>
  </div>
  <div className="floating-card float-one">
   <span className="float-icon"><CheckCircle2/></span>
   <div><b>OTP Received</b><small>Verification complete</small></div>
  </div>
  <div className="floating-card float-two">
   <span className="float-icon"><Wallet/></span>
   <div><b>Wallet Active</b><small>Manage your funds</small></div>
  </div>
 </div>;
}

function SettingsIcon(){return <Lock size={15}/>}

function Header(){
 const [open,setOpen]=useState(false);
 return <header className="mos-header">
  <div className="nav-inner">
   <Link to="/" className="mos-logo"><span>M</span> MOSCAT</Link>
   <nav className={open?"nav-links show":"nav-links"}>
    <a href="#home" onClick={()=>setOpen(false)}>Home</a>
    <a href="#services" onClick={()=>setOpen(false)}>Services</a>
    <a href="#features" onClick={()=>setOpen(false)}>Features</a>
    <a href="#about" onClick={()=>setOpen(false)}>About</a>
    <Link to="/login" className="mobile-login">Login</Link>
    <Link to="/register" className="mobile-register">Create Account</Link>
   </nav>
   <div className="nav-actions">
    <Link to="/login" className="login-link">Login</Link>
    <Link to="/register" className="nav-cta">Get Started <ArrowUpRight size={16}/></Link>
   </div>
   <button className="menu-toggle" onClick={()=>setOpen(!open)} aria-label="Toggle menu">
    {open?<X/>:<Menu/>}
   </button>
  </div>
 </header>;
}

function Hero(){
 return <section className="hero" id="home">
  <div className="hero-grid"/>
  <div className="hero-content">
   <div className="hero-pill"><span/> YOUR DIGITAL SERVICES PLATFORM</div>
   <h1>Everything digital.<br/><span>One powerful platform.</span></h1>
   <p className="hero-description">
    Access virtual numbers, SMS verification, email OTP,
    residential proxies, travel eSIMs and more — all from
    one simple MOSCAT account.
   </p>
   <div className="hero-buttons">
    <Link to="/register" className="primary-button">Create Free Account <ArrowRight size={18}/></Link>
    <a href="#services" className="secondary-button">Explore Services <ChevronRight size={18}/></a>
   </div>
   <div className="hero-trust">
    <ShieldCheck size={17}/>
    <span>Secure account</span>
    <i/>
    <Globe size={17}/>
    <span>Global services</span>
    <i/>
    <Zap size={17}/>
    <span>Simple experience</span>
   </div>
  </div>
  <DashboardPreview/>
  <div className="hero-bottom">
   <div><b>ONE ACCOUNT</b><span>Multiple digital services</span></div>
   <div><b>GLOBAL REACH</b><span>Supported countries</span></div>
   <div><b>ONE DASHBOARD</b><span>Manage your activity</span></div>
  </div>
 </section>;
}

function Services(){
 return <section className="services-section section-space" id="services">
  <div className="section-heading">
   <span className="section-tag">WHAT MOSCAT OFFERS</span>
   <h2>Explore our <span>digital services</span></h2>
   <p>Everything you need to access digital services from one convenient platform.</p>
  </div>
  <div className="services-grid">
   {services.map(({name,desc,icon:Icon,tag,url},i)=>
    <Link to="/register" className="service-card" key={name}>
     <div className="service-card-top">
      <div className="service-icon"><Icon/></div>
      <ArrowUpRight className="service-arrow"/>
     </div>
     <h3>{name}</h3>
     <p>{desc}</p>
     <div className="service-card-bottom">
      <span>{tag}</span><ChevronRight size={16}/>
     </div>
    </Link>
   )}
  </div>
  <div className="services-bottom">
   <span>More services and destinations will be added as providers become available.</span>
   <Link to="/register">Get started <ArrowRight size={16}/></Link>
  </div>
 </section>;
}

function FeatureSection(){
 return <section className="features-section section-space" id="features">
  <div className="section-heading">
   <span className="section-tag">WHY MOSCAT</span>
   <h2>One platform.<br/><span>More possibilities.</span></h2>
   <p>A straightforward experience for managing your digital services.</p>
  </div>
  <div className="features-grid">
   {features.map(([name,desc,Icon])=>
    <div className="feature-card" key={name}>
     <div className="feature-icon"><Icon/></div>
     <h3>{name}</h3><p>{desc}</p>
    </div>
   )}
  </div>
 </section>;
}

function HowItWorks(){
 return <section className="how-section section-space" id="about">
  <div className="section-heading">
   <span className="section-tag">GETTING STARTED</span>
   <h2>Start in <span>three simple steps</span></h2>
   <p>Getting started with MOSCAT is straightforward.</p>
  </div>
  <div className="steps-grid">
   <div className="step-card"><span>01</span><UserIcon/><h3>Create your account</h3><p>Register for your MOSCAT account and complete the required verification.</p></div>
   <div className="step-card"><span>02</span><Wallet/><h3>Fund your wallet</h3><p>Choose an available payment method and fund your wallet securely.</p></div>
   <div className="step-card"><span>03</span><ArrowUpRight/><h3>Choose a service</h3><p>Explore available services, select a product and track your order.</p></div>
  </div>
 </section>;
}
function UserIcon(){return <Lock/>}

function AppDownload(){
 return <section className="download-section">
  <div className="download-content">
   <span className="section-tag">MOSCAT ON THE GO</span>
   <h2>Your digital services.<br/><span>Wherever you go.</span></h2>
   <p>Access your MOSCAT account from your phone. Manage services, view orders and stay updated.</p>
   <Link to="/register" className="primary-button">Get Started <ArrowRight size={18}/></Link>
  </div>
  <div className="phone-preview">
   <div className="phone-camera"/>
   <div className="phone-logo">M</div>
   <small>WELCOME TO</small>
   <h2>MOSCAT</h2>
   <p>Your digital world, connected.</p>
   <div className="phone-balance"><small>WALLET BALANCE</small><b>₦••••••</b></div>
   <div className="phone-shortcuts"><span><Smartphone/></span><span><Mail/></span><span><Globe/></span></div>
  </div>
 </section>;
}

function Footer(){
 return <footer className="mos-footer">
  <div className="footer-main">
   <div className="footer-brand">
    <Link to="/" className="mos-logo"><span>M</span> MOSCAT</Link>
    <p>Your digital services platform. One account for multiple digital products and services.</p>
   </div>
   <div><h4>Platform</h4><a href="#services">Services</a><a href="#features">Features</a><Link to="/register">Create account</Link><Link to="/login">Login</Link></div>
   <div><h4>Services</h4><Link to="/sms">SMS OTP</Link><Link to="/email-otp">Email OTP</Link><Link to="/rentals">Number rentals</Link><Link to="/proxies">Proxies</Link><Link to="/esim">Travel eSIM</Link></div>
   <div><h4>More</h4><Link to="/developer">Developer API</Link><Link to="/support">Support</Link><Link to="/privacy">Privacy policy</Link><Link to="/terms">Terms of service</Link></div>
  </div>
  <div className="footer-bottom">
   <span>© {new Date().getFullYear()} MOSCAT. All rights reserved.</span>
   <span>Built for a connected digital world.</span>
  </div>
 </footer>;
}

export default function App(){
 return <div className="moscat-site">
  <Header/>
  <main>
   <Hero/>
   <Services/>
   <FeatureSection/>
   <HowItWorks/>
   <AppDownload/>
  </main>
  <Footer/>
 </div>;
}
