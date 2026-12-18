import React from "react";
import InnerPage from "../components/InnerPage";

export default function Terms() {
  return (
    <InnerPage
      title="Terms of Service"
      desc="Terms governing use of the MOSCAT platform."
    >
      <div className="mos-content-card">
        <h2>Using MOSCAT</h2>
        <p>
          Users must provide accurate account information and use the
          platform lawfully.
        </p>

        <h3>Services</h3>
        <p>
          Service availability, pricing, supported countries and
          fulfilment depend on provider confirmation and may change.
        </p>

        <h3>Payments</h3>
        <p>
          Payment and wallet terms, refunds and dispute procedures
          will be published before transactions are enabled.
        </p>

        <h3>Acceptable use</h3>
        <p>
          Users must not use MOSCAT to facilitate fraud, abuse,
          unlawful access or violation of third-party service rules.
        </p>

        <p>
          These are draft frontend terms and must be reviewed and
          completed before launch.
        </p>
      </div>
    </InnerPage>
  );
}
