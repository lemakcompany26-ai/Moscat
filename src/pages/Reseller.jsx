
import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Store, Users, Wallet, Globe, ShieldCheck } from "lucide-react";
import InnerPage from "../components/InnerPage";
import "./DeveloperPages.css";

const contact = "https://wa.me/2349030108446?text=" +
  encodeURIComponent("Hello Mosco Developer, I want to apply for the MOSCAT reseller programme.");

export default function Reseller() {
  return (
    <InnerPage
      title="MOSCAT Reseller Programme"
      desc="Build a digital-services business with MOSCAT."
    >
      <div className="mres-page">
        <section className="mres-hero">
          <span className="mres-tag">MOSCAT BUSINESS</span>
          <h2>Grow your business with <em>MOSCAT.</em></h2>
          <p>
            Apply to resell supported MOSCAT services, manage your customers
            and build a business around digital products.
          </p>
          <a href={contact} target="_blank" rel="noreferrer" className="mres-primary">
            Apply through WhatsApp <ArrowRight size={17} />
          </a>
        </section>

        <div className="mres-grid">
          <article><Store /><h3>Reseller workspace</h3><p>Business onboarding and access to supported reseller services.</p></article>
          <article><Users /><h3>Customer management</h3><p>Organise your customer relationships and support requests.</p></article>
          <article><Wallet /><h3>Business pricing</h3><p>Review approved reseller pricing and your own selling margins.</p></article>
          <article><Globe /><h3>Child website option</h3><p>Request a separately branded digital-services website through our child-panel service.</p></article>
        </div>

        <section className="mres-child">
          <div>
            <small>BUILD YOUR OWN BRAND</small>
            <h2>Want your own MOSCAT-powered website?</h2>
            <p>
              Explore child-panel packages for a branded website, domain
              connection and business setup.
            </p>
          </div>
          <Link to="/child-panel">View child-panel pricing <ArrowRight size={17} /></Link>
        </section>

        <div className="mres-note">
          <ShieldCheck size={19} />
          <p>
            Reseller access is subject to review and written approval.
            Applying does not automatically activate a reseller account.
            Pricing, service access and settlement arrangements are confirmed
            during onboarding.
          </p>
        </div>
      </div>
    </InnerPage>
  );
}
