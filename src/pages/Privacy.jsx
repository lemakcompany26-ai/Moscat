import React from "react";
import InnerPage from "../components/InnerPage";

export default function Privacy() {
  return (
    <InnerPage
      title="Privacy Policy"
      desc="How MOSCAT handles account and service information."
    >
      <div className="mos-content-card">
        <h2>Privacy and information</h2>
        <p>
          MOSCAT will collect information needed to create accounts,
          provide requested services, maintain security and support
          transactions.
        </p>

        <h3>Information use</h3>
        <p>
          Account information will be used to operate the platform,
          provide customer support and meet applicable legal obligations.
        </p>

        <h3>Security</h3>
        <p>
          Appropriate safeguards will be implemented to protect account
          information. Final data-retention and privacy terms will be
          published before launch.
        </p>

        <h3>Contact</h3>
        <p>
          Official privacy contact details will be published here
          before public launch.
        </p>
      </div>
    </InnerPage>
  );
}
