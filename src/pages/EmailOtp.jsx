
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import InnerPage from "../components/InnerPage";
import { fleexa, getProviderRows } from "../lib/providerApi";
import { otpOrderAction, newOtpRequestKey } from "../lib/otpOrders";

const suggestions = [
  "WhatsApp", "TikTok", "Telegram", "Facebook", "Instagram", "Google",
  "YouTube", "X / Twitter", "Discord", "Snapchat", "LinkedIn", "Reddit",
  "Pinterest", "Twitch", "Microsoft", "Apple", "Amazon", "Steam",
  "Roblox", "Netflix", "Spotify", "Uber", "Bolt", "Airbnb", "Yahoo",
  "Outlook", "Gmail", "Fiverr", "Upwork", "GitHub", "Vercel", "GitLab",
  "Notion", "Canva", "OpenAI", "ChatGPT", "Claude", "Dropbox",
  "Tinder", "Bumble", "Zan", "Temu", "Shein", "eBay", "Other"
];

const nameOf = x => typeof x === "string"
  ? x : x?.domain || x?.email || x?.address || x?.name || x?.title || "Email listing";

export default function EmailOtp() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [platform, setPlatform] = useState("WhatsApp");
  const [customPlatform, setCustomPlatform] = useState("");
  const [search, setSearch] = useState("");
  const [domains, setDomains] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingDomains, setLoadingDomains] = useState(false);
  const [buying, setBuying] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let live = true;
    fleexa.emailProducts().then(data => {
      if (live) setProducts(getProviderRows(data));
    }).catch(e => {
      if (live) setNotice(e.message || "Email products could not be loaded.");
    }).finally(() => {
      if (live) setLoading(false);
    });
    return () => { live = false; };
  }, []);

  const visiblePlatforms = useMemo(() =>
    suggestions.filter(x => x.toLowerCase().includes(search.toLowerCase())),
    [search]
  );

  const chosenPlatform = customPlatform.trim() || platform;

  async function loadDomains(value = chosenPlatform) {
    if (!value.trim()) {
      setNotice("Enter or select the platform first.");
      return;
    }
    setPlatform(value);
    setCustomPlatform("");
    setSelected(null);
    setDomains([]);
    setLoadingDomains(true);
    setNotice("");
    try {
      const result = await fleexa.emailDomains(value.trim());
      const rows = getProviderRows(result);
      setDomains(rows);
      if (!rows.length) setNotice("No live email listings are available for this platform.");
    } catch (e) {
      setNotice(e.message || "Could not load live email listings.");
    } finally {
      setLoadingDomains(false);
    }
  }

  async function buy() {
    if (!selected || !chosenPlatform || buying) return;
    const domain = typeof selected === "string"
      ? selected : selected.domain || selected.email || selected.address || selected.name;
    if (!domain) {
      setNotice("The selected listing does not contain a valid domain.");
      return;
    }
    setBuying(true);
    setNotice("");
    try {
      const result = await otpOrderAction("purchase", {
        server_key: "server_1",
        service_type: "email-otp",
        request_key: newOtpRequestKey(),
        site: chosenPlatform,
        platform_key: chosenPlatform,
        service_name: chosenPlatform,
        domain
      });
      if (result.order_id) {
        navigate("/dashboard/otp-orders", {
          state: { orderId: result.order_id, openChat: true }
        });
      } else {
        setNotice(result.message || "Email order submitted.");
      }
    } catch (e) {
      setNotice(e.message || "Email purchase failed.");
    } finally {
      setBuying(false);
    }
  }

  return (
    <InnerPage title="Email OTP" desc="Choose a platform and reserve a live email inbox.">
      <div className="mc-otp-page">
        {notice && <p className="mos-message">{notice}</p>}

        <section className="mc-otp-panel">
          <h3>1. ENTER OR SELECT A PLATFORM</h3>
          <input
            className="mc-platform-search"
            value={customPlatform}
            onChange={e => setCustomPlatform(e.target.value)}
            placeholder="Type a platform name..."
          />
          <div className="mc-platform-grid">
            {visiblePlatforms.map(item => (
              <button
                type="button"
                key={item}
                className={!customPlatform && platform === item ? "chosen" : ""}
                onClick={() => {
                  setCustomPlatform("");
                  setPlatform(item);
                }}
              >
                {/whatsapp/i.test(item) ? "🟢 " : ""}{item}
              </button>
            ))}
          </div>
          <button
            className="mos-primary-btn"
            disabled={!chosenPlatform.trim() || loadingDomains}
            onClick={() => loadDomains()}
          >
            {loadingDomains ? "Loading listings..." : "Show live listings"}
          </button>
        </section>

        <section className="mc-otp-panel">
          <div className="mc-otp-heading">
            <h3>2. LIVE EMAIL LISTINGS</h3>
            <span>{loading ? "Loading products..." : `${domains.length} listings`}</span>
          </div>
          <div className="mc-email-selected-platform">
            <span>Selected platform</span>
            <b>{chosenPlatform}</b>
          </div>

          {loading && <p className="mc-muted">Connecting to email catalogue...</p>}

          {!loading && products.length > 0 && (
            <p className="mc-muted">
              {products.length} provider product records loaded. Select a platform to retrieve its available domains.
            </p>
          )}

          {loadingDomains && <p className="mc-muted">Checking live availability...</p>}

          {!loadingDomains && domains.map((item, i) => {
            const key = item.id || item.domain || item.email || i;
            const chosen = selected === item;
            return (
              <button
                type="button"
                className={`mc-live-row mc-email-listing ${chosen ? "chosen" : ""}`}
                key={key}
                onClick={() => setSelected(item)}
              >
                <span>
                  <b>{nameOf(item)}</b>
                  <small>{item.status || item.availability || "Available listing"}</small>
                </span>
                <strong>{chosen ? "Selected ✓" : "Select"}</strong>
              </button>
            );
          })}

          {!loading && !loadingDomains && !domains.length && (
            <p className="mc-muted">Enter or select a platform, then tap Show live listings.</p>
          )}
        </section>

        {selected && (
          <section className="mc-otp-panel">
            <h3>3. CONFIRM EMAIL ORDER</h3>
            <div className="mc-rental-summary">
              <p><span>Platform</span><b>{chosenPlatform}</b></p>
              <p><span>Email listing</span><b>{nameOf(selected)}</b></p>
              <p><span>Provider</span><b>Server 1</b></p>
            </div>
            <button className="mos-primary-btn" disabled={buying} onClick={buy}>
              {buying ? "Reserving email..." : "Buy now"}
            </button>
            <small className="mc-muted">
              The secure backend checks the current provider price, applies your admin markup and debits your wallet only for a confirmed order.
            </small>
          </section>
        )}

        <section className="mc-otp-panel">
          <h3>EMAIL OTP INBOX</h3>
          <p className="mc-muted">
            After purchase, your email address and incoming verification messages will appear in your private OTP chat.
          </p>
        </section>
      </div>
    </InnerPage>
  );
}
