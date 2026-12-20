
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { services } from "../data/services";
import { supabase } from "../lib/supabase";
import "./LandingPage.css";
import "./LandingReviews.css";
import {
  Menu, X, ArrowRight, ArrowUpRight, ShieldCheck, Smartphone,
  Mail, Globe, Wifi, Wallet, Zap, CheckCircle2, ChevronRight,
  Activity, Lock, Radio, Megaphone, Star, MessageCircle,
  Send, Phone, Quote
} from "lucide-react";

const promos = [
  ["MOSCAT SERVICE UPDATE", "Explore SMS OTP, email OTP and supported virtual number services.", "M"],
  ["AIRTIME & DATA", "Explore mobile top-ups and data bundles from one workspace.", "↗"],
  ["TRAVEL CONNECTIVITY", "Discover eSIM options for supported destinations.", "✈"],
  ["DEVELOPER ACCESS", "Explore MOSCAT API and reseller services.", "⌘"]
];

const features = [
  ["One Digital Workspace", "Explore multiple digital services from one account.", Wallet],
  ["Verification Services", "Browse SMS OTP, email OTP and number rentals.", ShieldCheck],
  ["Connectivity Options", "Explore data, airtime, eSIM and proxy services.", Globe],
  ["Developer Tools", "Discover API and reseller options.", Zap]
];

function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="mh-header">
      <div className="mh-nav">
        <Link to="/" className="mh-logo"><span>M</span> MOSCAT</Link>
        <nav className={open ? "mh-links mh-open" : "mh-links"}>
          <a href="#home" onClick={() => setOpen(false)}>Home</a>
          <a href="#services" onClick={() => setOpen(false)}>Services</a>
          <a href="#reviews" onClick={() => setOpen(false)}>Reviews</a>
          <a href="#features" onClick={() => setOpen(false)}>Features</a>
          <a href="#contact" onClick={() => setOpen(false)}>Contact</a>
          <Link className="mh-mobile-link" to="/login">Login</Link>
          <Link className="mh-mobile-link mh-mobile-cta" to="/register">Create account</Link>
        </nav>
        <div className="mh-actions">
          <Link to="/login">Login</Link>
          <Link className="mh-button" to="/register">Get Started <ArrowUpRight size={16}/></Link>
        </div>
        <button className="mh-menu" onClick={() => setOpen(!open)} aria-label="Toggle navigation">
          {open ? <X/> : <Menu/>}
        </button>
      </div>
    </header>
  );
}

function Preview() {
  return (
    <div className="mh-preview-wrap">
      <div className="mh-preview">
        <div className="mh-window-head">
          <b><span/> MOSCAT WORKSPACE</b><div><i/><i/><i/></div>
        </div>
        <div className="mh-window-body">
          <aside className="mh-side">
            <b className="mh-selected"><Activity/> Overview</b>
            <b><Smartphone/> SMS OTP</b><b><Mail/> Email OTP</b>
            <b><Globe/> Proxies</b><b><Wallet/> Wallet</b><b><Lock/> Account</b>
          </aside>
          <div className="mh-dash">
            <div className="mh-dash-title">
              <div><small>YOUR WORKSPACE</small><h3>Service overview</h3></div>
              <span>M</span>
            </div>
            <div className="mh-balance">
              <small>WALLET BALANCE</small><h2>₦••••••</h2>
              <p>Sign in to view your balance</p><Wallet size={27}/>
            </div>
            <div className="mh-stats">
              <div><Smartphone/><b>15</b><small>Service groups</small></div>
              <div><Radio/><b>—</b><small>Provider status</small></div>
              <div><CheckCircle2/><b>—</b><small>Your orders</small></div>
            </div>
            <small className="mh-popular">EXPLORE SERVICES</small>
            <div className="mh-mini"><span><Smartphone/></span><div><b>SMS Verification</b><small>Check provider availability</small></div><ChevronRight/></div>
            <div className="mh-mini"><span><Wifi/></span><div><b>Data Bundles</b><small>Browse available plans</small></div><ChevronRight/></div>
          </div>
        </div>
      </div>
      <div className="mh-float mh-float-one"><CheckCircle2/><div><b>15 service groups</b><small>Explore the catalogue</small></div></div>
      <div className="mh-float mh-float-two"><Wallet/><div><b>One workspace</b><small>Your digital services</small></div></div>
    </div>
  );
}

function Hero() {
  return (
    <section className="mh-hero" id="home">
      <div className="mh-hero-copy">
        <div className="mh-eyebrow"><span/> YOUR DIGITAL SERVICES PLATFORM</div>
        <h1>Digital services,<br/><em>made simple.</em></h1>
        <p>Explore virtual numbers, SMS verification, email OTP, proxies, travel eSIMs, airtime, data and more — from one MOSCAT account.</p>
        <div className="mh-hero-buttons">
          <Link className="mh-button" to="/register">Create Your Account <ArrowRight size={17}/></Link>
          <a className="mh-outline" href="#services">Explore Services <ChevronRight size={17}/></a>
        </div>
        <div className="mh-trust">
          <span><ShieldCheck/> Account workspace</span>
          <span><Globe/> Supported destinations</span>
          <span><Zap/> Simple experience</span>
        </div>
      </div>
      <Preview/>
      <div className="mh-highlights">
        <div><b>15 SERVICE GROUPS</b><small>One service catalogue</small></div>
        <div><b>ONE ACCOUNT</b><small>One connected workspace</small></div>
        <div><b>PROVIDER BASED</b><small>Availability checked at order</small></div>
      </div>
    </section>
  );
}

function Promotions() {
  const items = [...promos, ...promos];
  return (
    <section className="mh-promo">
      <div className="mh-promo-intro">
        <small><Megaphone size={14}/> MOSCAT UPDATES</small>
        <h2>Discover what's happening.</h2>
        <p>Service highlights and platform announcements.</p>
      </div>
      <div className="mh-promo-content">
        <div className="mh-promo-window">
          <div className="mh-promo-track">
            {items.map(([title, desc, mark], i) => (
              <article className="mh-promo-card" key={title + i}>
                <span className="mh-promo-icon">{mark}</span>
                <div><b>{title}</b><p>{desc}</p></div><small>UPDATE</small>
              </article>
            ))}
          </div>
        </div>
        <p className="mh-promo-note">Service availability depends on connected providers.</p>
      </div>
    </section>
  );
}

function Services() {
  return (
    <section className="mh-section" id="services">
      <div className="mh-section-title">
        <small>MOSCAT SERVICE CATALOGUE</small>
        <h2>Everything you need,<br/><em>in one place.</em></h2>
        <p>Explore our digital service categories and see what MOSCAT offers.</p>
      </div>
      <div className="mh-service-grid">
        {services.map(s => (
          <Link to={"/services/" + s.slug} className="mh-service" key={s.slug}>
            <div className="mh-service-top"><span>{s.icon || <Zap/>}</span><ArrowUpRight/></div>
            <h3>{s.name}</h3><p>{s.description}</p>
            <div className="mh-service-bottom">{s.category}<ChevronRight size={16}/></div>
          </Link>
        ))}
      </div>
      <div className="mh-service-foot">
        <span>Prices, stock and availability depend on connected providers.</span>
        <Link to="/services">View all services <ArrowRight size={16}/></Link>
      </div>
    </section>
  );
}

function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [form, setForm] = useState({
    author_name: "", author_role: "", service_category: "SMS OTP",
    rating: 5, content: ""
  });
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");

  async function loadReviews() {
    setLoading(true);
    const { data, error } = await supabase
      .from("reviews")
      .select("id,author_name,author_role,service_category,rating,content,is_verified,created_at")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(30);

    if (!error) setReviews(data || []);
    else console.error("Could not load approved MOSCAT reviews:", error.message);
    setLoading(false);
  }

  useEffect(() => { loadReviews(); }, []);

  useEffect(() => {
    if (reviews.length < 2) return;
    const timer = setInterval(() => setIndex(i => (i + 1) % reviews.length), 6000);
    return () => clearInterval(timer);
  }, [reviews.length]);

  async function submitReview(event) {
    event.preventDefault();
    setSending(true);
    setNotice("");

    try {
      const { data, error } = await supabase.functions.invoke("moscat-reviews", {
        body: form
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.message || "Review submission failed.");

      setNotice("Thank you! Your review has been submitted for admin approval.");
      setForm({
        author_name: "", author_role: "", service_category: "SMS OTP",
        rating: 5, content: ""
      });
    } catch (error) {
      setNotice(error.message || "Could not submit your review.");
    } finally {
      setSending(false);
    }
  }

  const current = reviews[index];

  return (
    <section className="mh-reviews" id="reviews">
      <div className="mh-section-title">
        <small>WHAT CUSTOMERS SAY</small>
        <h2>Real feedback.<br/><em>Real experiences.</em></h2>
        <p>Reviews published here are approved by the MOSCAT team.</p>
      </div>

      {loading ? (
        <div className="mh-review-empty">Loading customer reviews…</div>
      ) : current ? (
        <div className="mh-review-feature">
          <Quote className="mh-review-quote"/>
          <div className="mh-review-stars">
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} fill={i < current.rating ? "currentColor" : "none"}/>
            ))}
          </div>
          <p className="mh-review-content">“{current.content}”</p>
          <div className="mh-review-author">
            <span>{(current.author_name || "M").charAt(0).toUpperCase()}</span>
            <div>
              <b>{current.author_name}</b>
              <small>{current.author_role || current.service_category}</small>
            </div>
            {current.is_verified && <em><ShieldCheck size={14}/> Verified</em>}
          </div>
          <div className="mh-review-dots">
            {reviews.map((review, i) => (
              <button key={review.id} onClick={() => setIndex(i)}
                className={i === index ? "active" : ""}
                aria-label={"Show review " + (i + 1)}/>
            ))}
          </div>
        </div>
      ) : (
        <div className="mh-review-empty">
          Customer reviews will appear here after they are approved.
        </div>
      )}

      <div className="mh-review-form-wrap">
        <div>
          <small>SHARE YOUR EXPERIENCE</small>
          <h3>Tell us how MOSCAT is working for you.</h3>
          <p>Your review will be checked by our team before it appears publicly.</p>
        </div>
        <form className="mh-review-form" onSubmit={submitReview}>
          <input required minLength={2} maxLength={80} placeholder="Your name"
            value={form.author_name}
            onChange={e => setForm({ ...form, author_name: e.target.value })}/>
          <input maxLength={80} placeholder="Your role (optional)"
            value={form.author_role}
            onChange={e => setForm({ ...form, author_role: e.target.value })}/>
          <select value={form.service_category}
            onChange={e => setForm({ ...form, service_category: e.target.value })}>
            {["SMS OTP","Email OTP","API","Child Panel","Virtual Card","Proxy","Number Rentals","Travel eSIM","Bills","Other"].map(x => <option key={x}>{x}</option>)}
          </select>
          <label className="mh-rating-label">Your rating
            <select value={form.rating}
              onChange={e => setForm({ ...form, rating: Number(e.target.value) })}>
              {[5,4,3,2,1].map(n => <option key={n} value={n}>{n} stars</option>)}
            </select>
          </label>
          <textarea required minLength={15} maxLength={1200} rows={4}
            placeholder="Write your experience (at least 15 characters)"
            value={form.content}
            onChange={e => setForm({ ...form, content: e.target.value })}/>
          <button className="mh-button" disabled={sending}>
            {sending ? "Submitting…" : "Submit review"} <ArrowRight size={16}/>
          </button>
          {notice && <p className="mh-review-notice" role="status">{notice}</p>}
        </form>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section className="mh-features" id="features">
      <div className="mh-section-title">
        <small>WHY MOSCAT</small><h2>One platform.<br/><em>More possibilities.</em></h2>
        <p>A straightforward way to explore and manage digital services.</p>
      </div>
      <div className="mh-feature-grid">
        {features.map(([title, desc, Icon]) => (
          <article className="mh-feature" key={title}>
            <span><Icon/></span><h3>{title}</h3><p>{desc}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Steps() {
  return (
    <section className="mh-section mh-steps" id="about">
      <div className="mh-section-title">
        <small>GETTING STARTED</small><h2>Start in <em>three steps.</em></h2>
        <p>Get familiar with the MOSCAT platform.</p>
      </div>
      <div className="mh-step-grid">
        <article><b>01</b><Lock/><h3>Create an account</h3><p>Register for a MOSCAT account.</p></article>
        <article><b>02</b><Wallet/><h3>Fund your wallet</h3><p>Use an available payment method when enabled.</p></article>
        <article><b>03</b><ArrowUpRight/><h3>Choose a service</h3><p>Review availability and service details before ordering.</p></article>
      </div>
    </section>
  );
}

function AppSection() {
  return (
    <section className="mh-app">
      <div>
        <small>MOSCAT ON THE GO</small>
        <h2>Your digital services.<br/><em>Wherever you go.</em></h2>
        <p>Access your MOSCAT workspace from your phone and stay connected to your services.</p>
        <Link to="/register" className="mh-button">Get Started <ArrowRight size={17}/></Link>
      </div>
      <div className="mh-phone">
        <span className="mh-camera"/><b className="mh-phone-logo">M</b>
        <small>WELCOME TO</small><h3>MOSCAT</h3><p>Your digital world, connected.</p>
        <div><small>WALLET BALANCE</small><b>₦••••••</b></div>
        <aside><span><Smartphone/></span><span><Mail/></span><span><Globe/></span></aside>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section className="mh-contact" id="contact">
      <div className="mh-section-title">
        <small>CONTACT MOSCAT</small>
        <h2>Need assistance?<br/><em>Talk to our team.</em></h2>
        <p>Reach MOSCAT support through the channels below.</p>
      </div>
      <div className="mh-contact-grid">
        <a href="https://wa.me/2349030108446" target="_blank" rel="noreferrer">
          <span><MessageCircle/></span><div><b>WhatsApp</b><small>+234 903 010 8446</small></div><ArrowUpRight/>
        </a>
        <a href="tel:+2349030108446">
          <span><Phone/></span><div><b>Call us</b><small>+234 903 010 8446</small></div><ArrowUpRight/>
        </a>
        <a href="https://t.me/moscodeveloper26" target="_blank" rel="noreferrer">
          <span><Send/></span><div><b>Telegram</b><small>@moscodeveloper26</small></div><ArrowUpRight/>
        </a>
        <a href="mailto:developer.mosco.dev@gmail.com">
          <span><Mail/></span><div><b>Email</b><small>developer.mosco.dev@gmail.com</small></div><ArrowUpRight/>
        </a>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="mh-footer">
      <div className="mh-footer-grid">
        <div><Link to="/" className="mh-logo"><span>M</span> MOSCAT</Link>
          <p>Your digital services platform. One account for multiple digital products and services.</p>
        </div>
        <div><b>Platform</b><a href="#services">Services</a><a href="#features">Features</a><Link to="/register">Create account</Link><Link to="/login">Login</Link></div>
        <div><b>Services</b><Link to="/services/sms-otp">SMS OTP</Link><Link to="/services/email-otp">Email OTP</Link><Link to="/services/number-rentals">Number rentals</Link><Link to="/services/residential-proxies">Proxies</Link><Link to="/services/travel-esims">Travel eSIM</Link></div>
        <div><b>More</b><Link to="/developer">Developer API</Link><Link to="/support">Support</Link><Link to="/privacy">Privacy policy</Link><Link to="/terms">Terms of service</Link></div>
      </div>
      <div className="mh-footer-bottom">© {new Date().getFullYear()} MOSCAT. All rights reserved.</div>
    </footer>
  );
}

export default function LandingPage() {
  return (
    <div className="moscat-home">
      <Header/>
      <main>
        <Hero/><Promotions/><Services/><Reviews/><Features/><Steps/><AppSection/><Contact/>
      </main>
      <Footer/>
    </div>
  );
}
