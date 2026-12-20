
import React from "react";
import InnerPage from "../components/InnerPage";

export default function Cookies() {
  return (
    <InnerPage
      title="Cookies Policy"
      desc="How MOSCAT uses cookies and browser storage."
    >
      <article className="mos-content-card mos-legal-document">
        <div className="mos-legal-meta">
          <span>DOCUMENT · COOKIES</span>
          <span>Effective: 20 December 2026</span>
        </div>

        <h2>Cookies and browser storage</h2>
        <p>
          This policy explains how MOSCAT may use cookies and similar
          technologies when you visit our website or use the dashboard.
          A cookie is a small text file stored by your browser. Similar
          technologies include local storage and session storage.
        </p>

        <section>
          <h3>1. Essential technologies</h3>
          <p>
            Essential cookies or browser storage may be used to support
            authentication, session continuity, security, navigation,
            fraud prevention and basic platform functions. These
            technologies are necessary for the service you request.
            Blocking them may prevent login or dashboard features from
            working correctly.
          </p>
        </section>

        <section>
          <h3>2. Preference technologies</h3>
          <p>
            MOSCAT may store settings such as interface preferences,
            selected options or dismissed notices so that the platform
            can remember your choices. These technologies are used
            where the relevant feature is enabled.
          </p>
        </section>

        <section>
          <h3>3. Analytics and performance</h3>
          <p>
            Where analytics tools are enabled, they may collect
            aggregated information about page visits, navigation,
            device type, performance and errors. Optional analytics
            should be used only in accordance with applicable consent
            requirements. MOSCAT does not represent that every
            analytics or advertising technology is currently active.
          </p>
        </section>

        <section>
          <h3>4. Third-party services</h3>
          <p>
            Embedded or linked third-party services, including payment
            checkout, authentication, support or provider pages, may
            set their own cookies or use similar technologies. Those
            providers control their own technologies and policies.
            Review their privacy and cookie notices before using them.
          </p>
        </section>

        <section>
          <h3>5. Managing cookies</h3>
          <p>
            You can view, block or delete cookies through your browser
            settings. Most browsers allow you to block third-party
            cookies, delete stored cookies or clear site data for a
            specific website. If you clear essential MOSCAT storage,
            you may be signed out and may need to authenticate again.
          </p>
        </section>

        <section>
          <h3>6. Mobile devices</h3>
          <p>
            When using MOSCAT on a mobile browser, you can manage
            website storage through the browser's privacy and site
            settings. Device-level controls may also affect certain
            storage and authentication features.
          </p>
        </section>

        <section>
          <h3>7. Changes to this policy</h3>
          <p>
            We may update this policy when the website or its
            technologies change. The latest version and effective
            date will be displayed on this page.
          </p>
        </section>

        <section>
          <h3>8. Contact</h3>
          <p>
            For questions about cookies or privacy, contact{" "}
            <a href="mailto:Support@moscat.com.ng">
              Support@moscat.com.ng
            </a>.
          </p>
        </section>

        <p className="mos-legal-disclaimer">
          This page describes the cookie categories MOSCAT may use.
          The actual cookies and storage keys active on the production
          website should be confirmed with a browser audit before
          publishing a detailed cookie inventory.
        </p>
      </article>
    </InnerPage>
  );
}
