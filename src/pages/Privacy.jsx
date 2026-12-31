
import React from "react";
import InnerPage from "../components/InnerPage";

const sections = [
  ["1. Information we collect", "We may collect your name, username, email address, phone number, country, account type, profile information and information you provide when using MOSCAT. We may also collect transaction references, service orders, wallet activity, support messages and device or technical information."],
  ["2. Account and authentication information", "We process authentication information to create accounts, verify access, manage sessions and protect accounts. Passwords should be handled by the authentication service and must never be exposed in public application code."],
  ["3. Wallet and transaction information", "Wallet deposits, withdrawals, payments, refunds and service purchases may be recorded with amounts, references, statuses and timestamps to maintain account records, investigate disputes and prevent fraud."],
  ["4. Identity and payout information", "Where a feature requires verification or payout, we may process the information you submit, such as bank account details or identity verification information. Access should be limited to authorised personnel and legitimate purposes. Do not submit identity information unless the relevant feature is ready and its security protections are in place."],
  ["5. Service and provider information", "When you request a service, necessary order details may be shared with the relevant service provider or payment processor to fulfil the request. We aim to share only information needed for that purpose."],
  ["6. Device and technical information", "We may process device type, operating system, browser, IP address, app version, diagnostic logs and security events to maintain service reliability and protect the platform."],
  ["7. Cookies and similar technologies", "MOSCAT may use essential cookies and similar storage technologies to maintain login sessions, remember security preferences, protect forms and support basic website functionality. Optional analytics or marketing technologies should only be used in accordance with applicable consent requirements."],
  ["8. Push notifications", "If you enable push notifications, the platform may process a device subscription or token to send relevant account, OTP, wallet, service and support alerts. You can disable notifications through the available app or device settings."],
  ["9. How we use information", "We use information to operate accounts, provide services, process transactions, deliver notifications, respond to support requests, improve reliability, detect abuse, comply with legal obligations and enforce our platform terms."],
  ["10. When information is shared", "Information may be shared with service providers, payment processors, hosting and infrastructure providers, security vendors, professional advisers and public authorities where required by law. We do not intend to sell personal information."],
  ["11. Data retention", "We retain information for as long as reasonably necessary for the purpose for which it was collected, including account operation, financial records, dispute resolution, fraud prevention and legal obligations. Retention periods may differ by data category."],
  ["12. Security", "We use technical and organisational safeguards intended to protect information. No online system can be guaranteed completely secure. Users should protect passwords, devices, API keys and authentication codes."],
  ["13. Your privacy rights", "Depending on applicable law, you may have rights to request access, correction, deletion, restriction or information about the processing of your personal data. Some records may need to be retained to comply with legal or financial obligations."],
  ["14. Children's privacy", "MOSCAT is not intended for children who are not legally able to use the relevant financial or digital services. We do not knowingly collect children's personal information in violation of applicable law."],
  ["15. International processing", "Some infrastructure or service providers may process information outside Nigeria. Where this occurs, appropriate safeguards should be applied in accordance with applicable data protection requirements."],
  ["16. Policy updates", "We may update this Privacy Policy when our services, technology or legal requirements change. The latest version and effective date will be shown on this page."],
  ["17. Contact", "For privacy questions or requests, contact support@moscodeveloper.com or visit https://moscodeveloper.com."]
];

export default function PrivacyPolicy() {
  return (
    <InnerPage
      title="Privacy Policy"
      desc="How MOSCAT collects, uses and protects personal information."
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
          <span>DOCUMENT · PRIVACY</span>
          <span>Effective: 20 December 2026</span>
        </div>

        <h2>Your privacy matters.</h2>

        <p>
          This Privacy Policy explains how MOSCAT handles
          personal information when you use our website,
          application, wallet and related services.
        </p>

        {sections.map(([heading, body]) => (
          <section key={heading}>
            <h3>{heading}</h3>
            <p>{body}</p>
          </section>
        ))}

        <p className="mos-legal-disclaimer">
          This policy is a working privacy notice. It should
          be reviewed against MOSCAT's actual data processing
          practices and applicable Nigerian data protection
          requirements before publication as a final legal policy.
        </p>
      </article>
    </InnerPage>
  );
}
