
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const MOSCAT_PROMO_VIDEO_URL =
  "https://lztxxxexbpxrkxdfxbgk.supabase.co/storage/v1/object/public/moscat-assets/moscat_promo_combined_muted.mp4";

const ads = [
  {
    tag: "POPULAR SERVICE",
    title: "Get SMS verification codes",
    description:
      "Choose a platform and country to explore available verification options.",
    cta: "Explore SMS OTP",
    url: "/services/sms-otp",
    icon: "✉",
    tone: "violet"
  },
  {
    tag: "STAY CONNECTED",
    title: "Rent a number for longer use",
    description:
      "Explore number rental options and manage your active rentals.",
    cta: "View number rentals",
    url: "/services/number-rentals",
    icon: "▣",
    tone: "blue"
  },
  {
    tag: "DIGITAL PAYMENTS",
    title: "Apply for a virtual card",
    description:
      "Explore available virtual card options and submit an application.",
    cta: "Explore virtual cards",
    url: "/services/virtual-usd-cards",
    icon: "▤",
    tone: "pink"
  },
  {
    tag: "EVERYDAY PAYMENTS",
    title: "Pay bills from one dashboard",
    description:
      "Access airtime, data bundles, betting funding and electricity.",
    cta: "Browse bill services",
    url: "/services/bills",
    icon: "ϟ",
    tone: "gold"
  },
  {
    tag: "SMART BROWSING",
    title: "Explore residential proxies",
    description: "View available residential proxy plans.",
    cta: "View proxy plans",
    url: "/services/residential-proxies",
    icon: "◎",
    tone: "green"
  }
];

export default function AdSlider() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActive(i => (i + 1) % ads.length);
    }, 5500);

    return () => clearInterval(timer);
  }, []);

  const ad = ads[active];

  const move = step => {
    setActive(i => (i + step + ads.length) % ads.length);
  };

  return (
    <div className="mos-ad-stack">
      <style>{`
        .mos-ad-stack {
          width: 100%;
          display: grid;
          gap: 12px;
        }

        .moscat-video-banner {
          width: 100%;
          overflow: hidden;
          border: 1px solid #5b3a83;
          border-radius: 16px;
          background: #090611;
          box-shadow: 0 10px 28px #0005;
        }

        .moscat-video-banner video {
          display: block;
          width: 100%;
          height: auto;
          aspect-ratio: 16 / 9;
          object-fit: cover;
          background: #090611;
        }

        @media (max-width: 480px) {
          .mos-ad-stack {
            gap: 10px;
          }

          .moscat-video-banner {
            border-radius: 13px;
          }
        }
      `}</style>

      {/* Existing rotating advertisements */}
      <section
        className="mos-ad-slider"
        aria-label="MOSCAT service promotions"
      >
        <div className="mos-ad-copy">
          <span className="mos-ad-tag">{ad.tag}</span>

          <h2>{ad.title}</h2>
          <p>{ad.description}</p>

          <Link className="mos-ad-cta" to={ad.url}>
            {ad.cta} <span>↗</span>
          </Link>

          <div className="mos-ad-controls">
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label="Previous promotion"
            >
              ←
            </button>

            <div className="mos-ad-dots">
              {ads.map((item, i) => (
                <button
                  key={item.tag}
                  type="button"
                  aria-label={`Show promotion ${i + 1}`}
                  aria-current={active === i ? "true" : "false"}
                  onClick={() => setActive(i)}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => move(1)}
              aria-label="Next promotion"
            >
              →
            </button>

            <small>{active + 1} / {ads.length}</small>
          </div>
        </div>

        <div
          className={`mos-ad-art tone-${ad.tone}`}
          aria-hidden="true"
        >
          <div className="mos-ad-orbit orbit-one" />
          <div className="mos-ad-orbit orbit-two" />
          <div className="mos-ad-icon">{ad.icon}</div>

          <span className="mos-ad-float float-top">
            MOSCAT
          </span>

          <span className="mos-ad-float float-bottom">
            Explore services
          </span>
        </div>
      </section>

      {/* New promotional video */}
      <section
        className="moscat-video-banner"
        aria-label="MOSCAT promotional video"
      >
        <video
          src={MOSCAT_PROMO_VIDEO_URL}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label="MOSCAT digital services promotional video"
        />
      </section>
    </div>
  );
}
