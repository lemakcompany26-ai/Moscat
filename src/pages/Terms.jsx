
import React from "react";
import InnerPage from "../components/InnerPage";

const sections = [
  ["1. Agreement", "By accessing or using MOSCAT, you agree to these Terms, our Privacy Policy and our Cookies Policy. If you do not agree, do not use the platform. Additional terms displayed by a provider, payment processor or service may also apply."],
  ["2. Eligibility and account information", "You must be legally able to enter into a binding agreement and must provide accurate, current account information. You are responsible for protecting your login credentials, API secrets and devices."],
  ["3. MOSCAT services", "MOSCAT may make SMS OTP, email OTP, number rentals, residential proxies, bills and airtime, virtual USD cards, travel eSIM, developer API access, reseller and child-panel services available. Availability, supported countries, features, prices and limits may change."],
  ["4. Third-party providers", "Some services are fulfilled by independent providers. Provider acceptance, stock, network coverage, activation, delivery and cancellation rules may affect an order. Catalogue availability does not guarantee that every request will be completed."],
  ["5. Lawful and acceptable use", "You must use MOSCAT only for lawful purposes. You must not use the platform for fraud, impersonation, harassment, spam, unauthorised access, unlawful surveillance, account takeover or violating another person's privacy or rights."],
  ["6. Wallet and payments", "Wallet balances are platform transaction balances and are not a bank deposit or a promise of interest. A deposit is credited only after payment or manual-deposit review is confirmed. A payment screenshot or pending checkout is not proof of a completed credit."],
  ["7. Pricing and currency", "Prices displayed at checkout are the prices applicable to the order at confirmation, subject to provider acceptance and clearly disclosed fees. Prices, exchange rates, markups and taxes may change. Review the final amount before confirming an order."],
  ["8. Orders, fulfilment and refunds", "Orders may be pending, processing, successful, expired, cancelled or failed. Cancellation and refunds are subject to applicable service rules and provider confirmation. Approved refunds will be processed through the corresponding wallet adjustment and transaction record."],
  ["9. SMS OTP and email OTP", "You are responsible for selecting the correct country, platform, service and destination. Delivery depends on external networks and providers. Do not use OTP services to access accounts you do not own or have permission to access."],
  ["10. Number rentals and proxies", "Rental periods, usage limits, countries, network availability and cancellation terms may vary. Proxy access must not be used to attack systems, commit fraud or violate third-party terms."],
  ["11. Bills and airtime", "Before confirming a bill, airtime, data, electricity, cable or betting-funding request, verify the recipient number, account or meter details, network, plan and amount. Third-party billers may reject, delay or be unable to reverse a completed transaction."],
  ["12. Virtual USD cards and travel eSIM", "Virtual card issuance, funding, limits, authorisation and refunds are subject to card issuer and programme rules. Travel eSIM coverage, compatibility, activation and validity depend on the selected destination and plan."],
  ["13. Developer API", "API keys are confidential credentials. Keep them on a trusted server, do not expose them in browser code or public repositories, and revoke compromised keys. API access is subject to published rate limits and endpoint documentation."],
  ["14. Reseller and child panels", "Reseller discounts, panel packages, onboarding, branding, domain setup and support are subject to package confirmation and any separate written agreement. A displayed package does not mean a child panel has already been provisioned."],
  ["15. Reviews and user content", "You must not submit fabricated, defamatory, unlawful, misleading or confidential content. MOSCAT may moderate, reject, remove or restrict content that violates these Terms or applicable law."],
  ["16. Service interruption and account restrictions", "We may suspend or restrict access where reasonably necessary to investigate suspected fraud, protect users, comply with law, address security risks, enforce provider restrictions or prevent harm."],
  ["17. Intellectual property", "MOSCAT names, branding, interface elements, software and platform materials are owned by or licensed to their respective rights holders. You may not copy, resell, reverse engineer or exploit protected materials except where applicable law permits."],
  ["18. Disclaimers and liability", "MOSCAT is provided subject to availability. We do not guarantee uninterrupted access, provider availability, network delivery, merchant acceptance or error-free operation. Nothing in these Terms excludes liability that cannot lawfully be excluded."],
  ["19. Complaints and disputes", "Contact MOSCAT support first so we can review the order, payment reference and relevant provider status. These Terms are governed by the laws of the Federal Republic of Nigeria, subject to mandatory legal rights that apply."],
  ["20. Changes and contact", "We may update these Terms when services, providers or legal requirements change. The latest version and effective date will appear on this page. Questions can be sent to support@moscodeveloper.com."]
];

export default function Terms() {
  return (
    <InnerPage
      title="Terms of Service"
      desc="The rules and conditions for using MOSCAT products and services."
    >
      <style>{`
        .mos-global-bottom-nav {
          display: none !important;
        }

        .mos-inner-content {
          padding-bottom: 24px !important;
        }

        .mos-legal-document {
          margin-bottom: 20px;
        }
      `}</style>

      <article className="mos-content-card mos-legal-document">
        <div className="mos-legal-meta">
          <span>DOCUMENT · TERMS</span>
          <span>Effective: 20 December 2026</span>
        </div>

        <h2>Welcome to MOSCAT.</h2>

        <p>
          These Terms govern your access to and use of MOSCAT.
          They apply to customers, developers and users of our
          reseller and child-panel services.
        </p>

        {sections.map(([heading, body]) => (
          <section key={heading}>
            <h3>{heading}</h3>
            <p>{body}</p>
          </section>
        ))}

        <p className="mos-legal-disclaimer">
          These Terms are a working platform agreement and should
          be reviewed by qualified Nigerian legal counsel before
          being relied upon as a final legal document.
        </p>
      </article>
    </InnerPage>
  );
}
