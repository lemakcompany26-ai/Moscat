
import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Globe, Palette, Settings, Headset } from "lucide-react";
import InnerPage from "../components/InnerPage";
import "./DeveloperPages.css";

const plans = [
  {
    name: "Basic",
    price: "₦5,000",
    description: "For a new digital-services business.",
    features: ["Branded child website setup", "Basic website configuration", "Core service catalogue layout", "Standard onboarding"],
    action: "Request Basic setup"
  },
  {
    name: "Pro",
    price: "₦10,000",
    popular: true,
    description: "For businesses ready to grow.",
    features: ["Everything in Basic", "Enhanced brand customisation", "Custom domain connection assistance", "Business setup guidance", "Priority onboarding"],
    action: "Request Pro setup"
  },
  {
    name: "Enterprise",
    price: "₦15,000",
    coming: true,
    description: "For larger reseller operations.",
    features: ["Advanced brand requirements review", "Custom deployment discussion", "Dedicated onboarding discussion", "Expanded business configuration"],
    action: "Discuss Enterprise"
  }
];

function requestLink(plan) {
  const message = `Hello Mosco Developer, I want to discuss the MOSCAT ${plan} child-panel website package. Please send the setup requirements and confirm the current price.`;
  return "https://wa.me/2349030108446?text=" + encodeURIComponent(message);
}

export default function ChildPanel() {
  return (
    <InnerPage
      title="MOSCAT Child Panel"
      desc="Launch a separately branded digital-services website."
    >
      <div className="mchild-page">
        <section className="mchild-hero">
          <span>YOUR BRAND · YOUR WEBSITE</span>
          <h2>Build your own digital-services website.</h2>
          <p>
            A child panel is a separately branded website for your own
            customers. Choose a package and contact the MOSCAT team to
            confirm setup, domain requirements and service availability.
          </p>
          <div className="mchild-points">
            <span><Globe /> Custom domain discussion</span>
            <span><Palette /> Brand configuration</span>
            <span><Settings /> Website setup</span>
          </div>
        </section>

        <div className="mchild-plans">
          {plans.map(plan => (
            <article className={"mchild-plan " + (plan.popular ? "popular" : "")} key={plan.name}>
              {plan.popular && <span className="mchild-popular">MOST POPULAR</span>}
              {plan.coming && <span className="mchild-coming">COMING SOON</span>}
              <h3>{plan.name}</h3>
              <div className="mchild-price">{plan.price}<small>/ month</small></div>
              <p>{plan.description}</p>
              <ul>
                {plan.features.map(item => (
                  <li key={item}><Check size={16} /> {item}</li>
                ))}
              </ul>
              <a href={requestLink(plan.name)} target="_blank" rel="noreferrer">
                {plan.action} <ArrowRight size={16} />
              </a>
            </article>
          ))}
        </div>

        <section className="mchild-process">
          <h2>How child-panel setup works</h2>
          <div>
            <article><b>01</b><h3>Choose a package</h3><p>Select the level that suits your business.</p></article>
            <article><b>02</b><h3>Confirm your brand</h3><p>Discuss your business name, logo and domain.</p></article>
            <article><b>03</b><h3>Review requirements</h3><p>Confirm service access, setup costs and ongoing charges.</p></article>
            <article><b>04</b><h3>Setup and handover</h3><p>Deployment begins after the scope and payment are approved.</p></article>
          </div>
        </section>

        <div className="mchild-disclaimer">
          <Headset size={19} />
          <p>
            These are the proposed monthly package prices for discussion.
            A child website is not automatically provisioned by this page.
            Domain registration, third-party provider costs, custom features
            and any one-time setup charges must be confirmed before payment.
          </p>
        </div>

        <Link to="/services/reseller-panels" className="mchild-back">
          Explore the reseller programme
        </Link>
      </div>
    </InnerPage>
  );
}
