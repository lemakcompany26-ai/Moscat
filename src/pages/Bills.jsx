import React from "react";
import { Link } from "react-router-dom";
import InnerPage from "../components/InnerPage";

const bills = [
  {
    icon: "📞",
    name: "Airtime",
    desc: "Recharge supported Nigerian mobile networks.",
    slug: "airtime",
    tag: "Mobile"
  },
  {
    icon: "📶",
    name: "Data Bundles",
    desc: "Browse available data plans and network bundles.",
    slug: "data-bundles",
    tag: "Internet"
  },
  {
    icon: "🎯",
    name: "Betting Funding",
    desc: "Fund supported betting accounts using your account ID.",
    slug: "betting-funding",
    tag: "Betting"
  },
  {
    icon: "💡",
    name: "Electricity",
    desc: "Pay supported electricity distribution companies.",
    slug: "electricity",
    tag: "Utilities"
  }
];

export default function Bills() {
  return (
    <InnerPage
      title="Bills & Payments"
      desc="Manage everyday payments from your MOSCAT account."
    >
      <div className="mc-bills-hero">
        <span>EVERYDAY PAYMENTS</span>
        <h2>Pay bills in one place.</h2>
        <p>Choose a service to view its available options.</p>
      </div>

      <div className="mc-bills-heading">
        <h3>AVAILABLE SERVICES</h3>
        <small>4 categories</small>
      </div>

      <div className="mc-bills-grid">
        {bills.map(item => (
          <Link
            to={`/services/${item.slug}`}
            className="mc-bill-card"
            key={item.slug}
          >
            <div className="mc-bill-card-top">
              <span className="mc-bill-icon">{item.icon}</span>
              <span className="mc-bill-tag">{item.tag}</span>
            </div>

            <h3>{item.name}</h3>
            <p>{item.desc}</p>

            <span className="mc-bill-open">
              Open service <b>↗</b>
            </span>
          </Link>
        ))}
      </div>

      <div className="mc-bills-note">
        <b>Secure payments</b>
        <p>
          Check the service details and recipient information carefully
          before confirming a payment. Transactions will only be enabled
          after secure provider and wallet verification are connected.
        </p>
      </div>
    </InnerPage>
  );
}
