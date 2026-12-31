import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import CookieConsent from "../components/CookieConsent";
import { services } from "../data/services";
import {
  Menu, X, ArrowRight, ArrowUpRight, Check, CheckCircle2,
  ShieldCheck, Smartphone, Mail, Globe, Wifi, Wallet, Zap,
  ChevronDown, ChevronLeft, ChevronRight, Star, MessageCircle,
  Send, Phone, Copy, Code2, Lock, CreditCard, Plane,
  CircleHelp, Sparkles, Building2, Network, Quote, ExternalLink,
  Facebook, Instagram
} from "lucide-react";
import "./LandingPage.css";

const API_URL = "https://moscat.vercel.app";

const serviceCards = [
  {
    title: "Instant OTP Verifications",
    description: "Get verification codes for supported apps and platforms with a simple order flow.",
    icon: Smartphone,
    tag: "SMS OTP",
    route: "/services/sms-otp",
    preview: "849-203",
    previewLabel: "Your verification code",
    tone: "lavender"
  },
  {
    title: "Rent Virtual Numbers Long-Term",
    description: "Explore available numbers and rental durations for supported countries.",
    icon: Phone,
    tag: "NUMBER RENTALS",
    route: "/services/number-rentals",
    preview: "+1 (929) 555-0182",
    previewLabel: "Active rental preview",
    tone: "blue"
  },
  {
    title: "Residential Proxies",
    description: "Browse residential proxy locations and connection options.",
    icon: Network,
    tag: "NETWORK",
    route: "/services/residential-proxies",
    preview: "192.168.1.100:8080",
    previewLabel: "Proxy connection preview",
    tone: "mint"
  },
  {
    title: "Email OTP & Temporary Inbox",
    description: "Access supported email products and receive verification messages.",
    icon: Mail,
    tag: "EMAIL OTP",
    route: "/services/email-otp",
    preview: "inbox@moscat.app",
    previewLabel: "Temporary inbox preview",
    tone: "peach"
  }
];

const faqItems = [
  {
    category: "General",
    question: "What is Moscat?",
    answer: "Moscat is a digital services platform where customers can explore supported verification, connectivity, wallet and other digital service categories from one account."
  },
  {
    category: "General",
    question: "How do I create a Moscat account?",
    answer: "Choose Get Started, complete the registration form and follow the instructions shown on screen. Once registration is complete, sign in to access your workspace."
  },
  {
    category: "General",
    question: "How do I fund my wallet?",
    answer: "Sign in and open Wallet. Available payment methods and deposit instructions are shown there. Payment options can vary depending on availability."
  },
  {
    category: "SMS OTP",
    question: "How do I receive an SMS verification code?",
    answer: "Open SMS OTP, choose the available server, country and platform, then review the displayed price and availability before placing an order."
  },
  {
    category: "SMS OTP",
    question: "What happens if an SMS order does not receive a code?",
    answer: "Use the order controls shown in your account. Refund eligibility depends on the order state and confirmation from the connected provider."
  },
  {
    category: "Email OTP",
    question: "How does Email OTP work?",
    answer: "Choose an available email product, review its price and use the order flow to open the inbox associated with your purchase."
  },
  {
    category: "Residential Proxies",
    question: "Which proxy locations are available?",
    answer: "Available locations, connection details and prices are displayed from the currently connected service inventory."
  },
  {
    category: "Number Rentals",
    question: "Can I rent a number for more than one month?",
    answer: "Rental durations depend on the numbers and options returned by the connected provider. Review the duration options displayed before ordering."
  },
  {
    category: "Virtual Dollar Cards",
    question: "How do I apply for a virtual dollar card?",
    answer: "Open Virtual USD Cards from your account and follow the application steps shown. Card availability, fees and limits are subject to the active card service."
  },
  {
    category: "Travel eSIM",
    question: "Can I use a travel eSIM outside Nigeria?",
    answer: "Travel eSIM coverage depends on the selected destination and plan. Check the destination coverage and plan details before purchasing."
  }
];

const processSteps = [
  {
    number: "01",
    title: "Rent a Number",
    description: "Choose a supported country and platform, review availability and place your number order.",
    icon: Smartphone
  },
  {
    number: "02",
    title: "Get SMS Code",
    description: "Open your order to view the incoming verification message when the provider delivers it.",
    icon: MessageCircle
  },
  {
    number: "03",
    title: "Email OTP",
    description: "Select an available email product and access the inbox attached to your order.",
    icon: Mail
  },
  {
    number: "04",
    title: "Residential Proxies",
    description: "Explore proxy locations and connection options for your network requirements.",
    icon: Globe
  },
  {
    number: "05",
    title: "Virtual Dollar Cards",
    description: "Follow the card application flow and view the available card details in your account.",
    icon: CreditCard
  }
];

function Logo({ light = false }) {
  return (
    <Link to="/" className={`ml-logo ${light ? "ml-logo-light" : ""}`}>
      <span className="ml-logo-mark">M</span>
      <span>MOSCAT</span>
    </Link>
  );
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="ml-header">
      <div className="ml-nav">
        <Logo />
        <nav className={`ml-nav-links ${menuOpen ? "is-open" : ""}`}>
          <a href="#services" onClick={closeMenu}>Services</a>
          <a href="#api" onClick={closeMenu}>API</a>
          <a href="#how-it-works" onClick={closeMenu}>How it works</a>
          <a href="#about" onClick={closeMenu}>About</a>
          <a href="#faq" onClick={closeMenu}>FAQ</a>
          <a href="#reviews" onClick={closeMenu}>Reviews</a>
          <div className="ml-mobile-actions">
            <Link to="/login" onClick={closeMenu}>Log in</Link>
            <Link className="ml-btn ml-btn-primary" to="/register" onClick={closeMenu}>
              Get Started <ArrowUpRight size={16} />
            </Link>
          </div>
        </nav>
        <div className="ml-nav-actions">
          <Link to="/login" className="ml-login-link">Log in</Link>
          <Link to="/register" className="ml-btn ml-btn-primary">
            Get Started <ArrowUpRight size={16} />
          </Link>
        </div>
        <button
          type="button"
          className="ml-menu-button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(value => !value)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}

function PhoneMockup({ variant = "orders", className = "" }) {
  if (variant === "wallet") {
    return (
      <div className={`ml-phone ml-phone-wallet ${className}`}>
        <div className="ml-phone-notch" />
        <div className="ml-phone-top">
          <span className="ml-phone-brand"><span>M</span> MOSCAT</span>
          <span className="ml-phone-avatar">M</span>
        </div>
        <p className="ml-phone-greeting">Your wallet</p>
        <div className="ml-phone-wallet-card">
          <small>AVAILABLE BALANCE</small>
          <strong>₦••••••</strong>
          <span>Balance is private to your account</span>
          <div className="ml-wallet-card-bottom">
            <span>NGN WALLET</span><Wallet size={18} />
          </div>
        </div>
        <div className="ml-phone-action-row">
          <span><Wallet /> Fund wallet</span>
          <span><ArrowUpRight /> History</span>
        </div>
        <div className="ml-phone-list-title">Recent activity</div>
        <div className="ml-phone-list">
          <span className="ml-phone-list-icon"><Smartphone /></span>
          <div><b>SMS OTP order</b><small>Service activity</small></div>
          <strong>••••</strong>
        </div>
        <div className="ml-phone-list">
          <span className="ml-phone-list-icon green"><CheckCircle2 /></span>
          <div><b>Wallet activity</b><small>Account update</small></div>
          <strong>••••</strong>
        </div>
        <div className="ml-phone-bottom-nav">
          <span className="active"><Wallet />Wallet</span>
          <span><Globe />Services</span>
          <span><CircleHelp />Support</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`ml-phone ml-phone-orders ${className}`}>
      <div className="ml-phone-notch" />
      <div className="ml-phone-top">
        <span className="ml-phone-brand"><span>M</span> MOSCAT</span>
        <span className="ml-phone-avatar">M</span>
      </div>
      <p className="ml-phone-greeting">Welcome back</p>
      <h3>Your workspace</h3>
      <div className="ml-phone-order-balance">
        <small>WALLET BALANCE</small>
        <strong>₦••••••</strong>
        <span>Manage your digital services</span>
      </div>
      <div className="ml-phone-section-heading">
        <b>Explore services</b><span>View all</span>
      </div>
      <div className="ml-phone-service-grid">
        <div><span className="purple"><Smartphone /></span><b>SMS OTP</b></div>
        <div><span className="blue"><Mail /></span><b>Email OTP</b></div>
        <div><span className="orange"><Globe /></span><b>Proxies</b></div>
        <div><span className="green"><CreditCard /></span><b>Cards</b></div>
      </div>
      <div className="ml-phone-order-heading">Latest order</div>
      <div className="ml-phone-order-item">
        <span className="ml-phone-order-symbol"><MessageCircle /></span>
        <div><b>Verification order</b><small>Order details in your account</small></div>
        <span className="ml-phone-pending">View</span>
      </div>
      <div className="ml-phone-bottom-nav">
        <span className="active"><Wallet />Home</span>
        <span><Globe />Services</span>
        <span><CircleHelp />Support</span>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="ml-hero" id="home">
      <div className="ml-hero-copy">
        <div className="ml-eyebrow"><span /> YOUR DIGITAL SERVICES WORKSPACE</div>
        <h1>
          SMS OTP, VIRTUAL NUMBERS, DOLLAR CARDS & eSIMs
          <span> — BUILT IN NIGERIA.</span>
        </h1>
        <p className="ml-hero-description">
          One platform for digital verification, connectivity and payment services.
          Explore supported services, manage your wallet and keep your digital
          activities together with Moscat.
        </p>
        <div className="ml-hero-buttons">
          <Link to="/services" className="ml-btn ml-btn-primary ml-btn-large">
            View Services <ArrowRight size={18} />
          </Link>
          <Link to="/register" className="ml-btn ml-btn-outline ml-btn-large">
            Get Started <ArrowUpRight size={18} />
          </Link>
        </div>
        <div className="ml-trust-row">
          <div className="ml-trust-avatars">
            <span>M</span><span>✓</span><span>+</span><span>12k</span>
          </div>
          <div>
            <div className="ml-trust-stars">★★★★★</div>
            <p>Trusted by 12k+ power users</p>
          </div>
        </div>
        <div className="ml-hero-wallet-pills">
          <span><Wallet /> NGN wallet</span>
          <span><CreditCard /> USD services</span>
          <span><ShieldCheck /> Secure account</span>
        </div>
      </div>

      <div className="ml-hero-visual">
        <div className="ml-hero-aura" />
        <div className="ml-hero-orbit ml-orbit-one">🇳🇬</div>
        <div className="ml-hero-orbit ml-orbit-two">🇺🇸</div>
        <div className="ml-hero-orbit ml-orbit-three"><MessageCircle /></div>
        <div className="ml-hero-float ml-hero-float-top">
          <span><CheckCircle2 /></span>
          <div><b>Service workspace</b><small>All in one place</small></div>
        </div>
        <PhoneMockup variant="orders" className="ml-hero-phone-main" />
        <PhoneMockup variant="wallet" className="ml-hero-phone-back" />
        <div className="ml-hero-float ml-hero-float-bottom">
          <span><ShieldCheck /></span>
          <div><b>One Moscat account</b><small>Manage your services</small></div>
        </div>
      </div>

      <div className="ml-hero-strip">
        <span>EXPLORE MOSCAT</span>
        <b><Facebook /> Facebook services</b>
        <b><CreditCard /> Virtual Dollar Cards</b>
        <b><Mail /> Email OTP</b>
        <b><MessageCircle /> WhatsApp verification</b>
      </div>
    </section>
  );
}

function FundingOverview() {
  return (
    <section className="ml-overview ml-section" id="about">
      <div className="ml-section-heading">
        <span className="ml-kicker">ONE PLATFORM, MULTIPLE POSSIBILITIES</span>
        <h2>Digital services that fit <em>your world.</em></h2>
        <p>Start with the services you need and manage your activity from one Moscat account.</p>
      </div>

      <div className="ml-funding-grid">
        <article className="ml-funding-card ml-funding-ngn">
          <div className="ml-funding-card-top">
            <span className="ml-funding-flag">🇳🇬</span>
            <span className="ml-soft-pill">NIGERIA</span>
          </div>
          <small>LOCAL WALLET</small>
          <h3>NGN funding</h3>
          <p>Use the available Nigerian payment methods shown in your Moscat wallet.</p>
          <div className="ml-funding-bottom"><b>₦ NGN</b><span>Local payments</span></div>
        </article>
        <article className="ml-funding-card ml-funding-usd">
          <div className="ml-funding-card-top">
            <span className="ml-funding-flag">🌍</span>
            <span className="ml-soft-pill">INTERNATIONAL</span>
          </div>
          <small>INTERNATIONAL SERVICES</small>
          <h3>USD services</h3>
          <p>Explore supported dollar card and international digital service options.</p>
          <div className="ml-funding-bottom"><b>$ USD</b><span>Service availability varies</span></div>
        </article>
      </div>

      <div className="ml-overview-grid">
        <article><span><Sparkles /></span><div><h3>What Moscat is</h3><p>A single workspace for digital verification, connectivity and selected financial services.</p></div></article>
        <article><span><Wallet /></span><div><h3>Wallet currency</h3><p>Use the wallet currency and payment methods displayed for your account.</p></div></article>
        <article><span><CreditCard /></span><div><h3>How you pay</h3><p>Review available checkout methods and the final price before confirming an order.</p></div></article>
        <article><span><ArrowRight /></span><div><h3>Where to start</h3><p>Create an account, explore the service catalogue and follow each service's order steps.</p></div></article>
      </div>
      <p className="ml-availability-note"><ShieldCheck size={15} /> Service stock, payment methods, coverage and prices depend on current provider availability and account settings.</p>
    </section>
  );
}

function ServiceShowcase() {
  return (
    <section className="ml-services ml-section" id="services">
      <div className="ml-section-heading">
        <span className="ml-kicker">EXPLORE THE MOSCAT ECOSYSTEM</span>
        <h2>Everything you need, <em>connected.</em></h2>
        <p>Discover digital services built around verification, connectivity and payments.</p>
      </div>

      <div className="ml-service-showcase-grid">
        {serviceCards.map(item => {
          const Icon = item.icon;
          return (
            <Link to={item.route} className={`ml-showcase-card ml-tone-${item.tone}`} key={item.title}>
              <div className="ml-showcase-top">
                <span className="ml-showcase-icon"><Icon /></span>
                <span className="ml-card-arrow"><ArrowUpRight /></span>
              </div>
              <span className="ml-showcase-tag">{item.tag}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <div className="ml-service-preview">
                <small>{item.previewLabel}</small>
                <strong>{item.preview}</strong>
                <span><CheckCircle2 size={14} /> Preview only</span>
              </div>
              <span className="ml-card-link">Explore service <ArrowRight size={15} /></span>
            </Link>
          );
        })}
      </div>

      <div className="ml-feature-service ml-card-dollar">
        <div className="ml-feature-service-copy">
          <span className="ml-showcase-tag">VIRTUAL USD CARDS</span>
          <h3>Spend globally.<br /><em>Manage locally.</em></h3>
          <p>Explore Moscat's virtual USD card service and follow the available application and funding steps from your account.</p>
          <ul className="ml-check-list">
            <li><Check /> View available card options</li>
            <li><Check /> Review fees before applying</li>
            <li><Check /> Track card activity in your account</li>
            <li><Check /> Access support when you need help</li>
          </ul>
          <Link to="/services/virtual-usd-cards" className="ml-btn ml-btn-dark">
            Explore Virtual Cards <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="ml-dollar-visual">
          <div className="ml-dollar-card">
            <div className="ml-dollar-card-top"><span>MOSCAT</span><span>VISA</span></div>
            <div className="ml-dollar-chip" />
            <strong>$250.00</strong>
            <div className="ml-dollar-card-bottom"><span>••••  ••••  ••••  2048</span><span>USD</span></div>
          </div>
          <div className="ml-dollar-fee-grid">
            <div><small>Card creation</small><b>$3.00</b></div>
            <div><small>Funding fee preview</small><b>$0.00</b></div>
            <div><small>Funding range preview</small><b>$2–$10,000</b></div>
            <div><small>Balance</small><b>Refundable*</b></div>
          </div>
          <small className="ml-dollar-disclaimer">Illustrative design preview only. Actual fees, limits and refund conditions are shown in the live service before you confirm.</small>
        </div>
        <div className="ml-dollar-steps">
          {[
            ["01", "Choose card"],
            ["02", "Review fees"],
            ["03", "Apply or fund"],
            ["04", "Manage card"]
          ].map(([number, label]) => (
            <div key={number}><b>{number}</b><span>{label}</span></div>
          ))}
        </div>
      </div>

      <div className="ml-esim-card">
        <div className="ml-esim-copy">
          <span className="ml-showcase-tag">TRAVEL eSIM</span>
          <h3>Stay connected <em>wherever you land.</em></h3>
          <p>Explore travel eSIM plans for supported destinations and check coverage before purchase.</p>
          <Link to="/services/travel-esims" className="ml-btn ml-btn-primary">
            Explore Travel eSIMs <ArrowRight size={16} />
          </Link>
        </div>
        <div className="ml-esim-screen">
          <div className="ml-esim-screen-head"><span>TRAVEL DATA</span><Wifi /></div>
          <div className="ml-esim-globe"><Globe /></div>
          <strong>1.00 GB <small>of 1 GB</small></strong>
          <div className="ml-esim-progress"><span /></div>
          <div className="ml-esim-screen-foot"><span>PLAN PREVIEW</span><span>CONNECTED</span></div>
        </div>
      </div>

      <div className="ml-catalogue-link">
        <span>Looking for more? Browse the complete Moscat service catalogue.</span>
        <Link to="/services">View all services <ArrowRight size={16} /></Link>
      </div>
    </section>
  );
}

function DeveloperStory() {
  return (
    <section className="ml-developer-story">
      <div className="ml-developer-story-inner">
        <div className="ml-developer-copy">
          <span className="ml-kicker">THE PEOPLE BEHIND THE PLATFORM</span>
          <h2>BUILT FOR GROWTH.<br /><em>POWERED BY MOSCO DEVELOPER.</em></h2>
          <p>Moscat is a digital services platform developed to bring useful online services into one accessible workspace. Our goal is to keep improving the experience, service integrations and tools available to customers and businesses.</p>
          <div className="ml-developer-actions">
            <a href="https://t.me/moscodeveloper26" target="_blank" rel="noreferrer" className="ml-btn ml-btn-primary">
              Talk to Mosco Developer <ArrowUpRight size={16} />
            </a>
            <a href="https://wa.me/2349030108446" target="_blank" rel="noreferrer" className="ml-btn ml-btn-outline">
              Visit Developer Support <MessageCircle size={16} />
            </a>
          </div>
          <div className="ml-developer-signature"><span>MD</span><div><b>Mosco Developer</b><small>Product development & digital solutions</small></div></div>
        </div>
        <div className="ml-developer-phones">
          <div className="ml-developer-glow" />
          <PhoneMockup variant="wallet" className="ml-story-phone-one" />
          <PhoneMockup variant="orders" className="ml-story-phone-two" />
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const [active, setActive] = useState(0);
  const selected = processSteps[active];
  const Icon = selected.icon;

  return (
    <section className="ml-how ml-section" id="how-it-works">
      <div className="ml-section-heading">
        <span className="ml-kicker">A SIMPLE WAY TO GET STARTED</span>
        <h2>One workspace. <em>Clear steps.</em></h2>
        <p>Choose a service to see how its journey works.</p>
      </div>
      <div className="ml-process">
        <div className="ml-process-tabs">
          {processSteps.map((step, index) => {
            const StepIcon = step.icon;
            return (
              <button
                type="button"
                key={step.number}
                className={active === index ? "active" : ""}
                onClick={() => setActive(index)}
              >
                <span className="ml-process-number">{step.number}</span>
                <span className="ml-process-tab-icon"><StepIcon /></span>
                <span className="ml-process-tab-title">{step.title}</span>
                <ChevronRight className="ml-process-chevron" />
              </button>
            );
          })}
        </div>
        <div className="ml-process-detail">
          <div className="ml-process-detail-icon"><Icon /></div>
          <span className="ml-kicker">STEP {selected.number}</span>
          <h3>{selected.title}</h3>
          <p>{selected.description}</p>
          <Link to="/services" className="ml-text-link">Explore Moscat services <ArrowRight size={16} /></Link>
          <div className="ml-process-detail-bottom">
            <span> MOSCAT WORKSPACE</span>
            <b>{selected.number} / 05</b>
          </div>
        </div>
      </div>
    </section>
  );
}

function ApiSection() {
  const [copied, setCopied] = useState(false);
  const endpoint = `${API_URL}/functions/v1`;

  async function copyEndpoint() {
    try {
      await navigator.clipboard.writeText(endpoint);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="ml-api-section" id="api">
      <div className="ml-api-inner">
        <div className="ml-api-copy">
          <span className="ml-kicker ml-kicker-light">FOR DEVELOPERS & RESELLERS</span>
          <h2>BUILD YOUR APP WITH <em>MOSCAT'S ENTERPRISE API.</em></h2>
          <p>Connect your product to supported Moscat services through an API integration. Explore developer access and integration information.</p>
          <div className="ml-api-url">
            <Code2 size={17} /><code>{endpoint}</code>
            <button type="button" onClick={copyEndpoint} aria-label="Copy API base URL">
              {copied ? <Check /> : <Copy />}
            </button>
          </div>
          {copied && <small className="ml-copy-success">API base URL copied</small>}
          <ul className="ml-api-benefits">
            <li><CheckCircle2 /> Supported country coverage</li>
            <li><CheckCircle2 /> SMS and Email OTP integrations</li>
            <li><CheckCircle2 /> Number rental service access</li>
            <li><CheckCircle2 /> NGN and supported payment options</li>
            <li><CheckCircle2 /> Reseller and business use cases</li>
            <li><CheckCircle2 /> REST-style integration approach</li>
          </ul>
          <Link to="/developer" className="ml-btn ml-btn-white">
            Developer API information <ArrowUpRight size={17} />
          </Link>
          <p className="ml-api-note">API access, limits, pricing and reseller terms are subject to approval and the published developer documentation.</p>
        </div>
        <div className="ml-terminal">
          <div className="ml-terminal-top">
            <span><i /><i /><i /></span>
            <b>moscat-api.js</b>
            <span className="ml-terminal-live">EXAMPLE</span>
          </div>
          <div className="ml-terminal-body">
            <div className="ml-terminal-line"><span className="ml-terminal-purple">POST</span> /developer/sms/buy</div>
            <div className="ml-terminal-line ml-terminal-muted">Content-Type: application/json</div>
            <div className="ml-terminal-code">
              <span className="ml-terminal-muted">// Illustrative request format</span><br />
              {"{"}<br />
              &nbsp;&nbsp;<span className="ml-terminal-key">"country"</span>: <span className="ml-terminal-string">"US"</span>,<br />
              &nbsp;&nbsp;<span className="ml-terminal-key">"service"</span>: <span className="ml-terminal-string">"whatsapp"</span>,<br />
              &nbsp;&nbsp;<span className="ml-terminal-key">"quantity"</span>: <span className="ml-terminal-number">1</span><br />
              {"}"}
            </div>
            <div className="ml-terminal-response"><span>200</span> RESPONSE EXAMPLE</div>
            <div className="ml-terminal-code">
              {"{"}<br />
              &nbsp;&nbsp;<span className="ml-terminal-key">"success"</span>: <span className="ml-terminal-bool">true</span>,<br />
              &nbsp;&nbsp;<span className="ml-terminal-key">"status"</span>: <span className="ml-terminal-string">"accepted"</span>,<br />
              &nbsp;&nbsp;<span className="ml-terminal-key">"message"</span>: <span className="ml-terminal-string">"Request received"</span><br />
              {"}"}
            </div>
          </div>
          <div className="ml-terminal-footer"><span><i /> EXAMPLE ONLY</span><span>API credentials required</span></div>
        </div>
      </div>
    </section>
  );
}

function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({
    author_name: "",
    author_role: "",
    service_category: "SMS OTP",
    rating: 5,
    content: ""
  });

  async function loadReviews() {
    setLoading(true);
    const { data, error } = await supabase
      .from("reviews")
      .select("id,author_name,author_role,service_category,rating,content,is_verified,created_at")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(30);

    if (!error) setReviews(data || []);
    else console.error("Could not load approved Moscat reviews:", error.message);
    setLoading(false);
  }

  useEffect(() => {
    loadReviews();
  }, []);

  useEffect(() => {
    if (reviews.length < 2) return undefined;
    const timer = window.setInterval(() => {
      setIndex(value => (value + 1) % reviews.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [reviews.length]);

  const visibleReviews = useMemo(() => {
    if (!reviews.length) return [];
    return Array.from({ length: Math.min(3, reviews.length) }, (_, offset) =>
      reviews[(index + offset) % reviews.length]
    );
  }, [reviews, index]);

  function changeIndex(direction) {
    if (!reviews.length) return;
    setIndex(value => (value + direction + reviews.length) % reviews.length);
  }

  async function submitReview(event) {
    event.preventDefault();
    setSending(true);
    setNotice("");

    try {
      const { data, error } = await supabase.functions.invoke("moscat-reviews", {
        body: {
          author_name: form.author_name.trim(),
          author_role: form.author_role.trim(),
          service_category: form.service_category,
          rating: Number(form.rating),
          content: form.content.trim()
        }
      });

      if (error) {
        let message = error.message || "The review request could not be sent.";
        try {
          const details = await error.context?.json?.();
          if (details?.message) message = details.message;
        } catch {
          // Keep the original function error message.
        }
        throw new Error(message);
      }

      if (!data?.success) {
        throw new Error(data?.message || "Review submission was not accepted.");
      }

      setNotice("Thanks for sharing your experience. Your review has been submitted for approval.");
      setForm({
        author_name: "",
        author_role: "",
        service_category: "SMS OTP",
        rating: 5,
        content: ""
      });
      window.setTimeout(() => {
        setModalOpen(false);
        setNotice("");
      }, 2200);
    } catch (error) {
      setNotice(error.message || "Could not submit your review. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="ml-reviews ml-section" id="reviews">
      <div className="ml-reviews-heading">
        <div>
          <span className="ml-kicker">CUSTOMER EXPERIENCES</span>
          <h2>12,000+ NIGERIANS<br /><em>TRUST THIS PLATFORM.</em></h2>
          <p>Read approved feedback from people using Moscat's digital services.</p>
        </div>
        <button type="button" className="ml-btn ml-btn-outline" onClick={() => setModalOpen(true)}>
          <Star size={16} /> Write a Review
        </button>
      </div>

      {loading ? (
        <div className="ml-reviews-empty">Loading approved reviews…</div>
      ) : reviews.length ? (
        <>
          <div className="ml-review-cards">
            {visibleReviews.map(review => (
              <article className="ml-review-card" key={review.id}>
                <div className="ml-review-card-top">
                  <span className="ml-review-quote"><Quote /></span>
                  <span className="ml-review-verified"><ShieldCheck size={14} /> Verified</span>
                </div>
                <div className="ml-review-stars" aria-label={`${review.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }, (_, starIndex) => (
                    <Star key={starIndex} fill={starIndex < review.rating ? "currentColor" : "none"} />
                  ))}
                </div>
                <p className="ml-review-text">“{review.content}”</p>
                <div className="ml-review-person">
                  <span className="ml-review-avatar">{(review.author_name || "M").charAt(0).toUpperCase()}</span>
                  <div><b>{review.author_name}</b><small>{review.author_role || review.service_category}</small></div>
                  <span className="ml-review-service-tag">{review.service_category}</span>
                </div>
              </article>
            ))}
          </div>
          <div className="ml-review-controls">
            <button type="button" onClick={() => changeIndex(-1)} aria-label="Previous reviews"><ChevronLeft /></button>
            <div className="ml-review-dots">
              {reviews.map((review, dotIndex) => (
                <button
                  type="button"
                  key={review.id}
                  aria-label={`Show review group ${dotIndex + 1}`}
                  className={index === dotIndex ? "active" : ""}
                  onClick={() => setIndex(dotIndex)}
                />
              ))}
            </div>
            <button type="button" onClick={() => changeIndex(1)} aria-label="Next reviews"><ChevronRight /></button>
          </div>
        </>
      ) : (
        <div className="ml-reviews-empty">
          <Star />
          <b>Be one of the first to share your experience.</b>
          <p>Approved customer reviews will appear here. Reviews are not published until the Moscat team approves them.</p>
          <button type="button" className="ml-text-link" onClick={() => setModalOpen(true)}>Write the first review <ArrowRight size={16} /></button>
        </div>
      )}

      {modalOpen && (
        <div className="ml-modal-backdrop" role="presentation" onMouseDown={event => {
          if (event.target === event.currentTarget && !sending) setModalOpen(false);
        }}>
          <div className="ml-review-modal" role="dialog" aria-modal="true" aria-labelledby="ml-review-modal-title">
            <button type="button" className="ml-modal-close" onClick={() => setModalOpen(false)} disabled={sending} aria-label="Close review form"><X /></button>
            <span className="ml-kicker">YOUR FEEDBACK MATTERS</span>
            <h3 id="ml-review-modal-title">Write a review</h3>
            <p>Tell us about your experience. Your review will be checked before it appears publicly.</p>
            <form className="ml-review-form" onSubmit={submitReview}>
              <label>Your name<input required minLength={2} maxLength={80} value={form.author_name} onChange={event => setForm({ ...form, author_name: event.target.value })} placeholder="Enter your name" /></label>
              <label>Role (optional)<input maxLength={80} value={form.author_role} onChange={event => setForm({ ...form, author_role: event.target.value })} placeholder="e.g. Business owner" /></label>
              <label>Service used
                <select value={form.service_category} onChange={event => setForm({ ...form, service_category: event.target.value })}>
                  {["SMS OTP", "Email OTP", "API", "Child Panel", "Virtual Card", "Proxy", "Number Rentals", "Travel eSIM", "Bills", "Other"].map(option => <option key={option}>{option}</option>)}
                </select>
              </label>
              <label>Your rating
                <select value={form.rating} onChange={event => setForm({ ...form, rating: Number(event.target.value) })}>
                  {[5, 4, 3, 2, 1].map(rating => <option key={rating} value={rating}>{rating} stars</option>)}
                </select>
              </label>
              <label>Your review<textarea required minLength={15} maxLength={1200} rows={4} value={form.content} onChange={event => setForm({ ...form, content: event.target.value })} placeholder="Share your experience (at least 15 characters)" /></label>
              <button type="submit" className="ml-btn ml-btn-primary ml-btn-full" disabled={sending}>
                {sending ? "Submitting…" : "Submit for approval"} <ArrowRight size={16} />
              </button>
              {notice && <p className={`ml-review-notice ${notice.startsWith("Thanks") ? "success" : "error"}`} role="status">{notice}</p>}
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

function ChildPanelPricing() {
  const plans = [
    {
      name: "Basic",
      price: "₦5,000",
      period: "/ month",
      description: "A practical starting point for a growing reseller.",
      features: ["Instant automated setup", "Set your own margins", "Zero SIM infrastructure stress", "Fast Naira bank payouts"],
      cta: "Get Basic",
      popular: false
    },
    {
      name: "Pro",
      price: "₦10,000",
      period: "/ month",
      description: "More room to grow your digital service business.",
      features: ["Everything in Basic", "More reseller flexibility", "Business-focused workspace", "Priority support channel"],
      cta: "Choose Pro",
      popular: true
    },
    {
      name: "Enterprise",
      price: "₦15,000",
      period: "/ month",
      description: "For larger teams and higher-volume operations.",
      features: ["Everything in Pro", "Enterprise onboarding", "Custom business discussion", "Dedicated integration planning"],
      cta: "Coming Soon",
      popular: false,
      disabled: true
    }
  ];

  return (
    <section className="ml-child-pricing ml-section" id="child-panel">
      <div className="ml-section-heading">
        <span className="ml-kicker">GROW WITH MOSCAT</span>
        <h2>Your business. <em>Your margins.</em></h2>
        <p>Explore child panel options for building a digital service business.</p>
      </div>
      <div className="ml-child-benefits">
        <span><Zap /> Instant automated setup</span>
        <span><Wallet /> Set your own margins</span>
        <span><Network /> No SIM infrastructure stress</span>
        <span><CheckCircle2 /> Naira payout options</span>
      </div>
      <div className="ml-pricing-grid">
        {plans.map(plan => (
          <article className={`ml-pricing-card ${plan.popular ? "popular" : ""}`} key={plan.name}>
            {plan.popular && <span className="ml-popular-badge">MOST POPULAR</span>}
            <div className="ml-pricing-name">{plan.name}</div>
            <p>{plan.description}</p>
            <div className="ml-price">{plan.price}<small>{plan.period}</small></div>
            <div className="ml-pricing-divider" />
            <ul>{plan.features.map(feature => <li key={feature}><CheckCircle2 /> {feature}</li>)}</ul>
            <Link
              to="/register"
              className={`ml-btn ${plan.popular ? "ml-btn-primary" : "ml-btn-outline"} ml-btn-full ${plan.disabled ? "ml-btn-disabled" : ""}`}
              onClick={plan.disabled ? event => event.preventDefault() : undefined}
              aria-disabled={plan.disabled || undefined}
            >
              {plan.cta} {plan.disabled ? null : <ArrowUpRight size={16} />}
            </Link>
          </article>
        ))}
      </div>
      <p className="ml-pricing-note">Displayed plans are promotional information. Confirm current availability, terms and payment details with Moscat before subscribing.</p>
    </section>
  );
}

function FAQ() {
  const categories = ["General", "SMS OTP", "Email OTP", "Residential Proxies", "Number Rentals", "Virtual Dollar Cards", "Travel eSIM"];
  const [category, setCategory] = useState("General");
  const [open, setOpen] = useState(0);
  const items = faqItems.filter(item => item.category === category);

  return (
    <section className="ml-faq ml-section" id="faq">
      <div className="ml-section-heading">
        <span className="ml-kicker">NEED A LITTLE CLARITY?</span>
        <h2>Frequently asked <em>questions.</em></h2>
        <p>Find quick answers about Moscat and its service categories.</p>
      </div>
      <div className="ml-faq-categories">
        {categories.map(item => (
          <button type="button" key={item} className={category === item ? "active" : ""} onClick={() => { setCategory(item); setOpen(0); }}>
            {item}
          </button>
        ))}
      </div>
      <div className="ml-faq-list">
        {items.length ? items.map((item, index) => (
          <article className={`ml-faq-item ${open === index ? "open" : ""}`} key={item.question}>
            <button type="button" onClick={() => setOpen(open === index ? -1 : index)} aria-expanded={open === index}>
              <span>{item.question}</span><ChevronDown />
            </button>
            {open === index && <p>{item.answer}</p>}
          </article>
        )) : (
          <div className="ml-faq-empty">More answers for this category will be added soon. Please contact support if you need help.</div>
        )}
      </div>
    </section>
  );
}

function AgencyCTA() {
  return (
    <section className="ml-agency-cta">
      <div className="ml-agency-inner">
        <div className="ml-agency-icon"><Building2 /></div>
        <div>
          <span className="ml-kicker ml-kicker-light">MOSCO DEVELOPER</span>
          <h2>NEED A PREMIUM MOBILE APP OR WEBSITE FOR YOUR BUSINESS?</h2>
          <p>Work with Mosco Developer to plan and build a digital product around your business needs.</p>
        </div>
        <div className="ml-agency-actions">
          <a href="https://wa.me/2349030108446" target="_blank" rel="noreferrer" className="ml-btn ml-btn-white">Work with Mosco Developer <ArrowUpRight size={16} /></a>
          <a href="https://t.me/moscodeveloper26" target="_blank" rel="noreferrer" className="ml-agency-text-link">Talk to an expert <ArrowRight size={15} /></a>
        </div>
      </div>
    </section>
  );
}

function AppPromo() {
  return (
    <section className="ml-app-promo">
      <div className="ml-app-promo-copy">
        <span className="ml-kicker">MOSCAT ON MOBILE</span>
        <h2>GET THE MOSCAT<br /><em>MOBILE APP EXPERIENCE.</em></h2>
        <p>Use Moscat on your phone and keep your digital services within reach.</p>
        <div className="ml-store-badges">
          <span className="ml-store-badge ml-store-coming"><span>▶</span><span><small>COMING SOON</small><b>Google Play</b></span></span>
          <span className="ml-store-note">Mobile app availability will be announced here.</span>
        </div>
      </div>
      <div className="ml-app-promo-visual">
        <div className="ml-app-promo-glow" />
        <PhoneMockup variant="orders" className="ml-app-phone" />
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="ml-footer">
      <div className="ml-footer-main">
        <div className="ml-footer-brand">
          <Logo light />
          <p>Moscat brings digital verification, connectivity and selected financial services together in one workspace.</p>
          <div className="ml-social-links">
            <a href="https://t.me/moscodeveloper26" target="_blank" rel="noreferrer" aria-label="Telegram"><Send /></a>
            <a href="https://wa.me/2349030108446" target="_blank" rel="noreferrer" aria-label="WhatsApp"><MessageCircle /></a>
            <a href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram /></a>
          </div>
        </div>
        <div className="ml-footer-column">
          <b>Platform</b>
          <a href="#services">Services</a>
          <a href="#about">About Moscat</a>
          <a href="#reviews">Customer reviews</a>
          <a href="#faq">FAQ</a>
        </div>
        <div className="ml-footer-column">
          <b>Services</b>
          <Link to="/services/sms-otp">SMS OTP</Link>
          <Link to="/services/email-otp">Email OTP</Link>
          <Link to="/services/number-rentals">Number rentals</Link>
          <Link to="/services/residential-proxies">Residential proxies</Link>
          <Link to="/services/virtual-usd-cards">Virtual USD cards</Link>
          <Link to="/services/travel-esims">Travel eSIM</Link>
        </div>
        <div className="ml-footer-column">
          <b>Developer</b>
          <Link to="/developer">Developer API</Link>
          <a href="https://wa.me/2349030108446" target="_blank" rel="noreferrer">Custom software</a>
          <a href="https://t.me/moscodeveloper26" target="_blank" rel="noreferrer">Mosco Developer</a>
          <Link to="/support">Support centre</Link>
        </div>
        <div className="ml-footer-column ml-footer-contact">
          <b>Need help?</b>
          <a href="https://wa.me/2349030108446" target="_blank" rel="noreferrer"><MessageCircle /> +234 903 010 8446</a>
          <a href="https://t.me/moscodeveloper26" target="_blank" rel="noreferrer"><Send /> @moscodeveloper26</a>
          <a href="mailto:developer.mosco.dev@gmail.com"><Mail /> developer.mosco.dev@gmail.com</a>
        </div>
      </div>
      <div className="ml-footer-bottom">
        <span>© {new Date().getFullYear()} Moscat. All rights reserved.</span>
        <div><Link to="/terms">Terms of Service</Link><Link to="/privacy">Privacy Policy</Link><Link to="/support">Support</Link></div>
      </div>
    </footer>
  );
}

function AppDownloadNotice() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 60000);

    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div className="ml-download-notice">
      <div className="ml-download-notice-brand">
        <div className="ml-download-notice-icon">M</div>
        <div>
          <strong>Get the MOSCAT App</strong>
          <span>Your digital services, right in your pocket.</span>
        </div>
      </div>

      <a
        href="/moscat.apk"
        className="ml-download-notice-button"
        download="app-debug.apk"
      >
        <Smartphone size={17} />
        Download APK
      </a>

      <button
        type="button"
        className="ml-download-notice-close"
        onClick={() => setVisible(false)}
        aria-label="Close app download banner"
      >
        <X size={18} />
      </button>
    </div>
  );
}

function SupportLauncher() {
  return (
    <a className="ml-support-launcher" href="https://wa.me/2349030108446" target="_blank" rel="noreferrer">
      <span><MessageCircle /></span>
      <b>Hi, need help?</b>
    </a>
  );
}

export default function LandingPage() {
  return (
    <div className="moscat-landing">
  <AppDownloadNotice />
  <Header />
      <main>
        <Hero />
        <FundingOverview />
        <ServiceShowcase />
        <DeveloperStory />
        <HowItWorks />
        <ApiSection />
        <Reviews />
        <ChildPanelPricing />
        <FAQ />
        <AgencyCTA />
        <AppPromo />
      </main>
      <Footer />
      <SupportLauncher />
      <CookieConsent />
    </div>
  );
}
