
import React from "react";
import InnerPage from "../components/InnerPage";

const sections = [
  ["1. Agreement", "By accessing or using MOSCAT, you agree to these Terms, our Privacy Policy and our Cookies Policy. If you do not agree, do not use the platform. Additional terms displayed by a particular provider, payment processor or service may also apply to that transaction."],
  ["2. Eligibility and account information", "You must be legally able to enter into a binding agreement and must provide accurate, current account information. You are responsible for protecting your login credentials, API secrets and devices. Do not share an account or allow another person to use it in a way that violates these Terms."],
  ["3. MOSCAT services", "MOSCAT may make SMS OTP, email OTP, number rentals, residential proxies, bills and airtime, virtual USD cards, travel eSIM, developer API access, reseller and child-panel services available. Availability, supported countries, platforms, features, prices, fulfilment times and limits may change. A service may be temporarily unavailable, restricted or withdrawn."],
  ["4. Third-party providers", "Some services are fulfilled by independent providers. Provider acceptance, stock, network coverage, activation, delivery and cancellation rules may affect an order. MOSCAT may display a service only when it is available in the platform catalogue, but catalogue availability does not guarantee that a provider will accept or complete every request."],
  ["5. Lawful and acceptable use", "You must use MOSCAT only for lawful purposes and in accordance with the rules of the relevant service providers. You must not use the platform for fraud, impersonation, harassment, spam, unauthorised access, bypassing security controls, unlawful surveillance, account takeover, evading sanctions, or violating another person's privacy or rights. You must not use OTP, rental-number, proxy, eSIM or card services to facilitate prohibited activity."],
  ["6. Wallet and payments", "Wallet balances are platform transaction balances and are not a bank deposit or a promise of interest. You must fund your wallet using an available payment method and provide accurate payment details. A deposit is credited only after the payment or manual-deposit review is confirmed. Do not treat a payment screenshot or pending checkout as proof of a completed credit. Displayed balances and transaction history may be subject to reconciliation and correction of genuine errors."],
  ["7. Pricing and currency", "Prices displayed at checkout are the prices applicable to the order at the time of confirmation, subject to provider acceptance and any clearly disclosed fees. Prices, exchange rates, service markups, taxes and provider costs may change. The final amount displayed before you confirm an order is the amount you should review. Provider source prices and internal pricing arrangements may not be displayed."],
  ["8. Orders, fulfilment and refunds", "An order may be pending, processing, successful, expired, cancelled or failed. A request to cancel does not itself prove that a provider has cancelled an order or returned funds. Refunds are subject to the applicable service rules and provider confirmation. Where a refund is approved, MOSCAT will process the corresponding wallet adjustment and transaction record. Do not submit repeated purchase requests while an earlier request is still processing."],
  ["9. SMS OTP and email OTP", "You are responsible for selecting the correct country, platform, service and destination. Delivery depends on external networks and providers. A number or inbox may not receive a code, and a provider may mark an order unavailable. Do not use OTP services to access accounts you do not own or have permission to access."],
  ["10. Number rentals and proxies", "Rental periods, usage limits, countries, network availability, session rules and cancellation terms may vary by offer. Proxy access must not be used to attack systems, evade lawful restrictions, commit fraud or violate third-party terms. You are responsible for securing credentials and using the service within the permitted scope."],
  ["11. Bills and airtime", "Before confirming a bill, airtime, data, electricity, cable or betting-funding request, verify the recipient number, account or meter details, network, plan and amount. Third-party billers may reject, delay or be unable to reverse a completed transaction. A successful debit does not by itself prove that a third-party account has received value; check the order status and contact support if it is unclear."],
  ["12. Virtual USD cards and travel eSIM", "Virtual card issuance, funding, limits, authorisation, card usage and refunds are subject to card issuer and programme rules. Travel eSIM availability, device compatibility, supported destinations, activation and data validity depend on the relevant provider and plan. Review the offer and provider restrictions before purchase. MOSCAT does not guarantee that every device, merchant, country or network will support a particular product."],
  ["13. Developer API", "API keys are confidential credentials associated with your MOSCAT account. Keep them on a trusted server, do not expose them in browser code or public repositories, and revoke compromised keys. API access is subject to published rate limits and endpoint documentation. Only endpoints expressly listed as available in the current documentation may be used. The current API catalogue and account endpoints do not constitute permission to make purchases or wallet debits through undocumented routes."],
  ["14. Reseller and child panels", "Reseller discounts, panel packages, onboarding, branding, domain setup, automation, payment arrangements and support are subject to the package confirmation and any separate written agreement. A displayed package or enquiry does not mean that a child panel has already been provisioned. Third-party infrastructure, domain registration and other external charges may be separate."],
  ["15. Reviews and user content", "You must not submit fabricated, defamatory, unlawful, misleading or confidential content. MOSCAT may moderate, reject, remove or restrict content that violates these Terms or applicable law. A verified label is applied only where MOSCAT has a reasonable basis for verification; it is not a guarantee of every statement in a review."],
  ["16. Service interruption and account restrictions", "We may suspend or restrict access where reasonably necessary to investigate suspected fraud, protect users, comply with law, address security risks, enforce provider restrictions or prevent harm. Where appropriate and legally permitted, we will provide a reason or a route to contact support."],
  ["17. Intellectual property", "MOSCAT names, branding, interface elements, software and platform materials are owned by or licensed to their respective rights holders. You may use the platform as permitted by these Terms, but may not copy, resell, reverse engineer or exploit protected materials except where applicable law expressly permits."],
  ["18. Disclaimers and liability", "MOSCAT is provided subject to availability. To the extent permitted by applicable law, we do not guarantee uninterrupted access, provider availability, network delivery, merchant acceptance or error-free operation. Nothing in these Terms excludes liability that cannot lawfully be excluded, including applicable consumer rights or liability for fraud or deliberate misconduct. Subject to that limitation, MOSCAT is not responsible for indirect losses caused by external networks, providers or payment processors beyond its reasonable control."],
  ["19. Complaints and disputes", "Contact MOSCAT support first so we can review the order, payment reference and relevant provider status. These Terms are governed by the laws of the Federal Republic of Nigeria, subject to any mandatory consumer-protection or other legal rights that apply. Disputes will be handled by a court or other forum with proper jurisdiction."],
  ["20. Changes and contact", "We may update these Terms when services, providers or legal requirements change. The latest version and effective date will appear on this page. Questions can be sent to Support@moscat.com.ng or raised through the MOSCAT support centre."]
];

export default function Terms() {
  return (
    <InnerPage
      title="Terms of Service"
      desc="The rules and conditions for using MOSCAT products and services."
    >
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
          These Terms are a working platform agreement and should be
          reviewed by qualified Nigerian legal counsel before being
          relied upon as a final legal document.
        </p>
      </article>
    </InnerPage>
  );
}
