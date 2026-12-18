import React from "react";
import InnerPage from "../components/InnerPage";

export default function ApiDocs() {
  return (
    <InnerPage
      title="Developer API"
      desc="Build applications with supported MOSCAT services."
    >
      <div className="mos-content-card">
        <h2>API access</h2>

        <p>
          API credentials, endpoint documentation, usage limits and
          integration examples will be published after backend setup.
        </p>

        <h3>Planned API modules</h3>

        <ul>
          <li>Account and authentication</li>
          <li>Wallet and transaction history</li>
          <li>SMS and email verification</li>
          <li>Number rentals and supported services</li>
          <li>Order status and webhooks</li>
        </ul>

        <p>
          <strong>API status:</strong> Not connected yet.
        </p>
      </div>
    </InnerPage>
  );
}
