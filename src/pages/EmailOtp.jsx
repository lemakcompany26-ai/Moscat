
import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mail, Search, RefreshCw, CheckCircle2,
  ShieldCheck, ArrowRight, Inbox, Loader2
} from "lucide-react";
import InnerPage from "../components/InnerPage";
import PlatformLogo from "../components/PlatformLogo";
import { otpCatalog, otpRows, otpName } from "../lib/otpApi";
import { otpOrderAction, newOtpRequestKey } from "../lib/otpOrders";
import "./EmailOtp.css";

const PAGE = 15;

const platforms = [
  "WhatsApp", "TikTok", "Telegram", "Facebook", "Instagram",
  "Google", "YouTube", "X", "Discord", "Snapchat", "LinkedIn",
  "Reddit", "Pinterest", "Microsoft", "Apple", "Amazon",
  "Steam", "Netflix", "Spotify", "Uber", "Yahoo", "Outlook",
  "Gmail", "GitHub", "Vercel", "Notion", "Canva", "OpenAI",
  "ChatGPT", "PayPal", "Binance", "Twitch", "Roblox", "LINE",
  "WeChat", "Signal", "KakaoTalk", "Airbnb", "Booking.com",
  "Bolt", "Grab", "Wise", "eBay", "AliExpress", "Dropbox",
  "Zoom", "Adobe", "Quora", "Other"
];

const money = v => "₦" + Number(v || 0).toLocaleString("en-NG", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const name = x => typeof x === "string"
  ? x
  : x?.site || x?.name || x?.platform || x?.service || x?.title || otpName(x);

const listing = x => typeof x === "string"
  ? x
  : x?.domain || x?.email || x?.email_address ||
    x?.address || x?.name || x?.title || otpName(x);

const price = x => {
  const n = Number(
    x?.selling_price_ngn ??
    x?.selling_price ??
    x?.price_ngn ??
    x?.price ??
    x?.amount
  );
  return Number.isFinite(n) && n > 0 ? n : null;
};

function Pagination({ page, total, onChange }) {
  const pages = Math.max(1, Math.ceil(total / PAGE));
  if (pages <= 1) return null;

  return (
    <div className="mc-email-pagination">
      <button disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span>Page {page} of {pages}</span>
      <button disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </div>
  );
}

export default function EmailOtp() {
  const navigate = useNavigate();

  const [platform, setPlatform] = useState("");
  const [custom, setCustom] = useState("");
  const [search, setSearch] = useState("");
  const [listingSearch, setListingSearch] = useState("");
  const [domains, setDomains] = useState([]);
  const [selected, setSelected] = useState(null);
  const [page, setPage] = useState(1);
  const [listPage, setListPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [buying, setBuying] = useState(false);
  const [notice, setNotice] = useState("");
  const [bad, setBad] = useState(false);

  const chosen = custom.trim() || platform;

  const notify = (message, isBad = false) => {
    setNotice(message);
    setBad(isBad);
  };

  const visible = useMemo(
    () => platforms.filter(x =>
      x.toLowerCase().includes(search.trim().toLowerCase())
    ),
    [search]
  );

  const filtered = useMemo(
    () => domains.filter(x =>
      !listingSearch ||
      String(listing(x)).toLowerCase().includes(listingSearch.toLowerCase())
    ),
    [domains, listingSearch]
  );

  const items = filtered.slice((listPage - 1) * PAGE, listPage * PAGE);
  const selectedPrice = selected ? price(selected) : null;

  function choose(value) {
    setPlatform(value);
    setCustom("");
    setDomains([]);
    setSelected(null);
    setListPage(1);
    setListingSearch("");
    notify("");
  }

  async function loadListings() {
    const site = chosen.trim();
    if (!site || loading) return;

    setLoading(true);
    setDomains([]);
    setSelected(null);
    setListPage(1);
    notify("");

    try {
      const d = await otpCatalog("server_1", "email-otp", { site });
      const rows = otpRows(d.domains || d.products || d.items || d.data || d);
      setDomains(rows);

      if (!rows.length) {
        notify("No live email listings are available for this platform right now.");
      }
    } catch (e) {
      notify(e?.message || "Could not load email listings.", true);
    } finally {
      setLoading(false);
    }
  }

  async function buy() {
    if (!selected || buying) return;

    const domain = typeof selected === "string"
      ? selected
      : selected.domain || selected.email ||
        selected.email_address || selected.address || selected.name;

    if (!domain || selectedPrice === null) {
      notify("This listing has no valid email address or selling price. Refresh the listings.", true);
      return;
    }

    if (!chosen.trim()) {
      notify("Choose a platform first.", true);
      return;
    }

    setBuying(true);
    notify("");

    try {
      const result = await otpOrderAction("purchase", {
        server_key: "server_1",
        service_type: "email-otp",
        request_key: newOtpRequestKey(),
        site: chosen.trim(),
        platform_key: chosen.trim(),
        service_name: chosen.trim(),
        domain
      });

      if (result.order_id) {
        navigate(`/dashboard/otp-chat/${encodeURIComponent(result.order_id)}`);
      } else {
        notify(result.message || "Order was not confirmed. Check your orders.", true);
      }
    } catch (e) {
      notify(e?.message || "Email purchase failed. Please refresh and try again.", true);
    } finally {
      setBuying(false);
    }
  }

  return (
    <InnerPage
      title="Email OTP"
      desc="Choose a platform, reserve an email inbox and receive your verification code."
    >
      <div className="mc-email-page">
        {notice && (
          <div className={`mc-email-notice ${bad ? "error" : ""}`} role="status">
            {notice}
          </div>
        )}

        <section className="mc-email-panel">
          <div className="mc-email-heading">
            <h3><Mail size={19} /> CHOOSE YOUR PLATFORM</h3>
            <span>SERVER 1</span>
          </div>

          <label className="mc-email-search">
            <Search size={17} />
            <input
              value={custom}
              onChange={e => {
                setCustom(e.target.value);
                setPlatform("");
                setDomains([]);
                setSelected(null);
              }}
              placeholder="Enter another platform name..."
            />
          </label>

          <label className="mc-email-search">
            <Search size={17} />
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search platforms..."
            />
          </label>

          <div className="mc-email-platform-grid">
            {visible.slice((page - 1) * PAGE, page * PAGE).map(value => (
              <button
                type="button"
                key={value}
                className={!custom && platform === value ? "chosen" : ""}
                onClick={() => choose(value)}
              >
                <PlatformLogo name={value} size={34} />
                <span>{value}</span>
              </button>
            ))}
          </div>

          {!visible.length && (
            <div className="mc-email-empty">No platforms match your search.</div>
          )}

          <Pagination page={page} total={visible.length} onChange={setPage} />

          <button
            type="button"
            className="mc-email-primary"
            disabled={!chosen.trim() || loading}
            onClick={loadListings}
          >
            {loading ? "Loading listings…" : "Show live email listings"}
            <ArrowRight size={17} />
          </button>
        </section>

        <section className="mc-email-panel">
          <div className="mc-email-heading">
            <h3><Inbox size={19} /> LIVE EMAIL LISTINGS</h3>
            <button
              type="button"
              className="mc-email-refresh"
              onClick={loadListings}
              disabled={!chosen.trim() || loading}
            >
              <RefreshCw size={15} /> Refresh
            </button>
          </div>

          <p className="mc-email-muted">
            Platform: <b>{chosen || "Not selected"}</b>
          </p>

          {!!domains.length && (
            <label className="mc-email-search">
              <Search size={17} />
              <input
                value={listingSearch}
                onChange={e => {
                  setListingSearch(e.target.value);
                  setListPage(1);
                  setSelected(null);
                }}
                placeholder="Search email listings..."
              />
            </label>
          )}

          {loading && (
            <div className="mc-email-loading">
              <Loader2 size={23} /> Checking live listings and prices…
            </div>
          )}

          {!loading && items.map((item, index) => {
            const amount = price(item);
            const active = selected === item;

            return (
              <button
                type="button"
                key={item.id || item.domain || item.email || index}
                className={`mc-email-listing ${active ? "chosen" : ""}`}
                onClick={() => setSelected(item)}
              >
                <span className="mc-email-listing-icon"><Mail size={19} /></span>
                <span className="mc-email-listing-main">
                  <b>{listing(item)}</b>
                  <small>{item.status || item.availability || "Available listing"}</small>
                </span>
                <span className="mc-email-listing-price">
                  <strong>{amount !== null ? money(amount) : "Unavailable"}</strong>
                  {active && <CheckCircle2 size={18} />}
                </span>
              </button>
            );
          })}

          {!loading && !domains.length && (
            <div className="mc-email-empty">
              <Inbox size={27} />
              <b>No listings loaded</b>
              <p>Select a platform and load its live email listings.</p>
            </div>
          )}

          {!loading && domains.length > 0 && !filtered.length && (
            <div className="mc-email-empty">No listings match your search.</div>
          )}

          {!loading && (
            <Pagination page={listPage} total={filtered.length} onChange={setListPage} />
          )}
        </section>

        {selected && (
          <section className="mc-email-panel mc-email-confirm">
            <h3>CONFIRM EMAIL PURCHASE</h3>
            <p><span>Platform</span><b>{chosen}</b></p>
            <p><span>Email listing</span><b>{listing(selected)}</b></p>
            <p className="mc-email-total">
              <span>You pay</span>
              <b>{selectedPrice !== null ? money(selectedPrice) : "Unavailable"}</b>
            </p>

            <button
              type="button"
              className="mc-email-primary"
              disabled={buying || selectedPrice === null}
              onClick={buy}
            >
              {buying ? "Reserving inbox…" : "Buy now"}
              <ArrowRight size={18} />
            </button>

            <small>
              The backend checks the current listing and final selling price before purchase.
            </small>
          </section>
        )}

        <section className="mc-email-security">
          <ShieldCheck size={21} />
          <div>
            <b>Secure email verification</b>
            <p>Your purchased inbox and incoming messages appear in My Orders.</p>
          </div>
        </section>
      </div>
    </InnerPage>
  );
}
