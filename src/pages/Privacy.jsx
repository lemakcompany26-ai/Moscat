
import React from "react";
import InnerPage from "../components/InnerPage";

const sections = [
  {
    title: "1. Who this policy applies to",
    body: "This Privacy Policy explains how MOSCAT handles personal information when you visit our website, create an account, use our applications, contact support, or access our developer and reseller services. It applies to the MOSCAT website, dashboard, API, and services made available through the platform."
  },
  {
    title: "2. Information we collect",
    body: "Depending on how you use MOSCAT, we may process your name, username, email address, phone number, account identifiers, profile details, referral information, login and security events, support messages and attachments, and information you submit when requesting a service. We also process transaction references, wallet ledger entries, payment status, service orders, provider responses and relevant fraud-prevention records. We do not request or store your device fingerprint or face biometric template through the passkey feature; biometric verification is performed by your device."
  },
  {
    title: "3. Service information",
    body: "When you use SMS OTP, email OTP, number rentals, residential proxies, bills and airtime, virtual USD cards, travel eSIM or other services, we process the information required to fulfil the request. This can include the selected service, country, platform, destination or recipient details, order status, provider reference, usage and support history. Avoid submitting information that is not necessary for the service."
  },
  {
    title: "4. Payments and wallet records",
    body: "MOSCAT processes wallet credits, debits, refunds and transaction records. Where you choose a third-party payment method, the relevant payment provider may collect and process payment information under its own privacy policy. MOSCAT may receive payment references, amounts, payment status and other information needed to reconcile your transaction. We do not need your full card credentials to display your MOSCAT wallet balance."
  },
  {
    title: "5. Developer API and reseller information",
    body: "Developer API keys are generated for your MOSCAT account. The gateway stores a cryptographic hash and a short key prefix rather than the full secret key. The full key is shown only when created. We record API key creation, revocation, last-use information and request timestamps for security, rate limiting and service operation. Reseller and child-panel enquiries may include business contact details, requested package, domain information and onboarding communications."
  },
  {
    title: "6. Why we use information",
    body: "We use information to create and maintain accounts, authenticate users, deliver services, process wallet and payment activity, prevent abuse, secure API access, investigate disputes, respond to support requests, improve reliability, communicate important account or service updates, and comply with applicable legal obligations. We do not use account information for a purpose incompatible with the reason it was collected without an appropriate legal basis or notice."
  },
  {
    title: "7. Providers and other recipients",
    body: "Some services depend on external providers, payment processors, hosting infrastructure, email delivery providers and technical service partners. Information necessary to complete a requested transaction may be shared with the relevant provider. We do not authorise providers to use information for unrelated purposes on our behalf. Each independent provider may also have its own terms and privacy policy. We may disclose information where required by law or where reasonably necessary to protect users, MOSCAT or the public."
  },
  {
    title: "8. International processing",
    body: "Some infrastructure and service providers may process information outside Nigeria or your country of residence. Where personal information is transferred internationally, MOSCAT will take steps required by applicable data-protection law to protect that information and use appropriate safeguards where required."
  },
  {
    title: "9. Cookies and similar technologies",
    body: "MOSCAT may use essential cookies or browser storage to support authentication, session security, preferences and core website functions. Where analytics or optional technologies are enabled, they may help us understand website performance and improve the experience. See the Cookies Policy for details and ways to manage browser storage."
  },
  {
    title: "10. Security",
    body: "We use technical and organisational safeguards designed to protect information, including access controls, authentication, restricted server-side credentials, API-key hashing and transaction records. No internet service can guarantee absolute security. Keep your password and API secrets private, use a unique password, and contact support promptly if you suspect unauthorised access."
  },
  {
    title: "11. Retention",
    body: "We retain information for as long as reasonably necessary to provide the service, maintain accurate financial and security records, resolve disputes, enforce our terms and meet legal obligations. Retention periods may differ for account records, transaction records, support communications, API request logs and provider records. We do not promise that all information is deleted immediately when an account is closed."
  },
  {
    title: "12. Your privacy rights",
    body: "Subject to applicable law, you may have rights to request access to your personal information, correct inaccurate information, request deletion, object to or restrict certain processing, withdraw consent where consent is the legal basis, and lodge a complaint with the relevant data-protection authority. We may need to verify your identity and may retain records where the law permits or requires it."
  },
  {
    title: "13. Children",
    body: "MOSCAT is not designed for children who are not legally able to enter into the relevant service agreements. Do not create an account or submit another person's personal information without appropriate authority."
  },
  {
    title: "14. Changes to this policy",
    body: "We may update this policy when our services, providers, security practices or legal requirements change. The latest version and effective date will be displayed on this page. Material changes may also be communicated through the platform where appropriate."
  }
];

export default function Privacy() {
  return (
    <InnerPage
      title="Privacy Policy"
      desc="How MOSCAT collects, uses, protects and shares personal information."
    >
      <article className="mos-content-card mos-legal-document">
        <div className="mos-legal-meta">
          <span>DOCUMENT · PRIVACY</span>
          <span>Effective: 20 December 2026</span>
        </div>

        <h2>Your privacy matters at MOSCAT.</h2>
        <p>
          This policy describes how MOSCAT handles personal information
          when you use our platform. Please read it together with our
          Terms of Service and Cookies Policy.
        </p>

        {sections.map(section => (
          <section key={section.title}>
            <h3>{section.title}</h3>
            <p>{section.body}</p>
          </section>
        ))}

        <section>
          <h3>15. Contact and privacy requests</h3>
          <p>
            For privacy questions, access or correction requests, or
            concerns about how your information is handled, contact
            MOSCAT support at{" "}
            <a href="mailto:Support@moscat.com.ng">
              Support@moscat.com.ng
            </a>.
            You can also contact our support team through the MOSCAT
            dashboard.
          </p>
        </section>

        <p className="mos-legal-disclaimer">
          This policy is a platform privacy notice, not a guarantee
          that every third-party provider follows identical practices.
          It should be reviewed by qualified Nigerian data-protection
          counsel before being treated as a final legal compliance
          assessment.
        </p>
      </article>
    </InnerPage>
  );
}
