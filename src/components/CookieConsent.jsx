
import React, { useEffect, useState } from "react";

const CONSENT_KEY = "moscat_cookie_consent_v1";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CONSENT_KEY);
      if (!saved) setVisible(true);
    } catch (error) {
      // Show the consent dialog if browser storage is unavailable.
      setVisible(true);
    }
  }, []);

  function saveConsent(choice) {
    const consent = {
      choice,
      essential: true,
      analytics: choice === "all",
      marketing: choice === "all",
      savedAt: new Date().toISOString(),
    };

    try {
      window.localStorage.setItem(CONSENT_KEY, JSON.stringify(consent));
    } catch (error) {
      console.warn("Cookie preference could not be saved.");
    }

    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      className="moscat-cookie-overlay"
      role="presentation"
    >
      <section
        className="moscat-cookie-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="moscat-cookie-title"
        aria-describedby="moscat-cookie-description"
      >
        <div className="moscat-cookie-icon" aria-hidden="true">
          🍪
        </div>

        <span className="moscat-cookie-label">YOUR PRIVACY MATTERS</span>

        <h2 id="moscat-cookie-title">Cookies on MOSCAT</h2>

        <p id="moscat-cookie-description">
          We use essential cookies to keep MOSCAT working properly.
          With your permission, we may also use optional cookies to
          understand website usage and improve your experience.
          You can choose essential cookies only or accept all cookies.
        </p>

        <div className="moscat-cookie-actions">
          <button
            type="button"
            className="moscat-cookie-accept"
            onClick={() => saveConsent("all")}
          >
            Accept all
          </button>

          <button
            type="button"
            className="moscat-cookie-essential"
            onClick={() => saveConsent("essential")}
          >
            Essential only
          </button>
        </div>

        <a className="moscat-cookie-policy" href="/privacy">
          Read our Privacy Policy
        </a>
      </section>

      <style>{`
        .moscat-cookie-overlay {
          position: fixed;
          inset: 0;
          z-index: 99999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(5, 3, 10, 0.72);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
        }

        .moscat-cookie-dialog {
          width: 100%;
          max-width: 390px;
          padding: 27px 23px 23px;
          border: 1px solid rgba(167, 119, 255, 0.28);
          border-radius: 23px;
          background: #160f22;
          color: #fff;
          box-shadow: 0 25px 90px rgba(0, 0, 0, 0.48);
          text-align: center;
          animation: moscatCookieAppear 0.25s ease-out;
        }

        .moscat-cookie-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 52px;
          height: 52px;
          margin: 0 auto 15px;
          border-radius: 17px;
          background: rgba(157, 105, 255, 0.15);
          font-size: 25px;
        }

        .moscat-cookie-label {
          color: #b99aff;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .moscat-cookie-dialog h2 {
          margin: 10px 0;
          color: #fff;
          font-size: 23px;
          font-weight: 800;
        }

        .moscat-cookie-dialog p {
          margin: 0;
          color: #c4bdce;
          font-size: 13px;
          line-height: 1.7;
        }

        .moscat-cookie-actions {
          display: grid;
          gap: 10px;
          margin-top: 23px;
        }

        .moscat-cookie-actions button {
          min-height: 47px;
          border: 0;
          border-radius: 12px;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
        }

        .moscat-cookie-accept {
          color: #fff;
          background: linear-gradient(110deg, #8751ed, #a36bff);
        }

        .moscat-cookie-essential {
          color: #e6dcff;
          border: 1px solid rgba(185, 154, 255, 0.3) !important;
          background: #21172f;
        }

        .moscat-cookie-policy {
          display: inline-block;
          margin-top: 17px;
          color: #ad8aff;
          font-size: 12px;
          text-decoration: none;
        }

        .moscat-cookie-policy:hover {
          text-decoration: underline;
        }

        @keyframes moscatCookieAppear {
          from {
            opacity: 0;
            transform: translateY(8px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @media (max-width: 420px) {
          .moscat-cookie-dialog {
            padding: 24px 19px 20px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .moscat-cookie-dialog {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}
