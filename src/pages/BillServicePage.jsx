
import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import InnerPage from "../components/InnerPage";
import BillServicePanel from "../components/BillServicePanel";
import BettingFundingPanel from "../components/BettingFundingPanel";

const services = {
  "/services/airtime": {
    slug: "airtime",
    title: "Buy Airtime",
    desc: "Recharge any supported Nigerian mobile network directly from your Moscat wallet."
  },

  "/services/data-bundles": {
    slug: "data-bundles",
    title: "Buy Data",
    desc: "Choose your network, browse available data plans and recharge a phone number."
  },

  "/services/electricity": {
    slug: "electricity",
    title: "Electricity Payment",
    desc: "Verify your meter details and purchase electricity securely."
  },

  "/services/cable-tv": {
    slug: "cable-tv",
    title: "Cable TV Subscription",
    desc: "Verify your decoder and select a subscription package."
  },

  "/services/betting-funding": {
    slug: "betting-funding",
    title: "Betting Account Funding",
    desc: "Verify your betting account and fund it using your Moscat wallet."
  },

  "/services/education-pins": {
    slug: "education-pins",
    title: "Education PINs",
    desc: "Select an examination product, quantity and delivery email."
  }
};

export default function BillServicePage() {
  const location = useLocation();
  const service = services[location.pathname];

  if (!service) {
    return <Navigate to="/services/bills" replace />;
  }

  return (
    <InnerPage
      title={service.title}
      desc={service.desc}
    >
      {service.slug === "betting-funding" ? (
        <BettingFundingPanel />
      ) : (
        <BillServicePanel service={service.slug} />
      )}
    </InnerPage>
  );
}
