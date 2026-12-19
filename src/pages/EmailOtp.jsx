import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  Search,
  RefreshCw,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Inbox,
  Loader2,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import InnerPage from "../components/InnerPage";
import {
  otpCatalog,
  otpRows,
  otpName
} from "../lib/otpApi";
import {
  otpOrderAction,
  newOtpRequestKey
} from "../lib/otpOrders";
import "./EmailOtp.css";

const PAGE_SIZE = 15;

const money = value =>
  "₦" + Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const suggestions = [
  "WhatsApp",
  "TikTok",
  "Telegram",
  "Facebook",
  "Instagram",
  "Google",
  "YouTube",
  "X",
  "Discord",
  "Snapchat",
  "LinkedIn",
  "Reddit",
  "Pinterest",
  "Microsoft",
  "Apple",
  "Amazon",
  "Steam",
  "Netflix",
  "Spotify",
  "Uber",
  "Yahoo",
  "Outlook",
  "Gmail",
  "GitHub",
  "Vercel",
  "Notion",
  "Canva",
  "OpenAI",
  "ChatGPT",
  "Other"
];

const platformName = item =>
  typeof item === "string"
    ? item
    : item?.site ||
      item?.name ||
      item?.platform ||
      item?.service ||
      item?.title ||
      otpName(item);

const listingName = item =>
  typeof item === "string"
    ? item
    : item?.domain ||
      item?.email ||
      item?.email_address ||
      item?.address ||
      item?.name ||
      item?.title ||
      otpName(item);

const finalPrice = item => {
  const value = Number(
    item?.selling_price_ngn ??
    item?.selling_price ??
    item?.price_ngn ??
    item?.price ??
    item?.amount
  );

  return Number.isFinite(value) && value > 0
    ? value
    : null;
};

const getError = error => {
  const message = String(error?.message || "");
  const lower = message.toLowerCase();

  if (message.includes("429") || lower.includes("too many requests")) {
    return "The live email service is temporarily rate-limited. Please wait before refreshing. Your wallet has not been charged.";
  }

  if (lower.includes("insufficient")) {
    return "Your wallet balance is insufficient. Please fund your wallet.";
  }

  if (lower.includes("disabled")) {
    return "Email OTP is currently unavailable for your account.";
  }

  return message || "The request could not be completed. Please try again.";
};

function Pagination({ page, total, onChange }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  if (pages <= 1) return null;

  return (
    <div className="mc-email-pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(p => Math.max(1, p - 1))}
      >
        <ChevronLeft size={17} />
        Previous
      </button>

      <span>
        Page {page} of {pages}
        <small>{total} items</small>
      </span>

      <button
        type="button"
        disabled={page >= pages}
        onClick={() => onChange(p => Math.min(pages, p + 1))}
      >
        Next
        <ChevronRight size={17} />
      </button>
    </div>
  );
}

export default function EmailOtp() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [platform, setPlatform] = useState("");
  const [custom, setCustom] = useState("");

  const [platformSearch, setPlatformSearch] = useState("");
  const [listingSearch, setListingSearch] = useState("");

  const [domains, setDomains] = useState([]);
  const [selected, setSelected] = useState(null);

  const [platformPage, setPlatformPage] = useState(1);
  const [listingPage, setListingPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [loadingDomains, setLoadingDomains] = useState(false);
  const [buying, setBuying] = useState(false);

  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);

  const chosenPlatform = custom.trim() || platform;

  function showNotice(message, error = false) {
    setNotice(message);
    setNoticeError(error);
  }

  async function loadProducts() {
    setLoading(true);
    showNotice("");

    try {
      const data = await otpCatalog("server_1", "email-otp");

      const rows = otpRows(
        data.products ||
        data.items ||
        data.services ||
        data.data ||
        data
      );

      setProducts(rows);
      setPlatformPage(1);
    } catch (error) {
      showNotice(
        getError(error),
        true
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  const visiblePlatforms = useMemo(() => {
    const live = products
      .map(platformName)
      .filter(Boolean);

    const all = [...new Set([...live, ...suggestions])];

    return all.filter(item =>
      String(item)
        .toLowerCase()
        .includes(platformSearch.trim().toLowerCase())
    );
  }, [products, platformSearch]);

  const platformTotalPages = Math.max(
    1,
    Math.ceil(visiblePlatforms.length / PAGE_SIZE)
  );

  const pagePlatforms = visiblePlatforms.slice(
    (platformPage - 1) * PAGE_SIZE,
    platformPage * PAGE_SIZE
  );

  const filteredDomains = useMemo(() => {
    const query = listingSearch.trim().toLowerCase();

    return domains.filter(item => {
      const name = listingName(item);

      return (
        !query ||
        String(name).toLowerCase().includes(query)
      );
    });
  }, [domains, listingSearch]);

  const listingTotalPages = Math.max(
    1,
    Math.ceil(filteredDomains.length / PAGE_SIZE)
  );

  const pageItems = filteredDomains.slice(
    (listingPage - 1) * PAGE_SIZE,
    listingPage * PAGE_SIZE
  );

  async function loadListings() {
    const site = chosenPlatform.trim();

    if (!site) {
      showNotice("Enter or select a platform first.", true);
      return;
    }

    if (loadingDomains) return;

    setLoadingDomains(true);
    setDomains([]);
    setSelected(null);
    setListingPage(1);
    setListingSearch("");
    showNotice("");

    try {
      const data = await otpCatalog(
        "server_1",
        "email-otp",
        { site }
      );

      const rows = otpRows(
        data.domains ||
        data.products ||
        data.items ||
        data.data ||
        data
      );

      setDomains(rows);

      if (!rows.length) {
        showNotice(
          "No live email listings are available for this platform right now."
        );
      }
    } catch (error) {
      showNotice(getError(error), true);
    } finally {
      setLoadingDomains(false);
    }
  }

  function choosePlatform(item) {
    setCustom("");
    setPlatform(item);
    setSelected(null);
    setDomains([]);
    setListingPage(1);
    setListingSearch("");
    showNotice("");
  }

  function updateCustom(value) {
    setCustom(value);
    setSelected(null);
    setDomains([]);
    setListingPage(1);
    showNotice("");
  }

  async function buy() {
    if (!selected || buying) return;

    const domain =
      typeof selected === "string"
        ? selected
        : selected.domain ||
          selected.email ||
          selected.email_address ||
          selected.address ||
          selected.name;

    const price = finalPrice(selected);

    if (!domain) {
      showNotice(
        "The selected email listing does not contain a valid domain or address.",
        true
      );
      return;
    }

    if (price === null) {
      showNotice(
        "This listing does not have a valid selling price. Refresh the listings.",
        true
      );
      return;
    }

    const site = chosenPlatform.trim();

    if (!site) {
      showNotice("Choose a platform before purchasing.", true);
      return;
    }

    setBuying(true);
    showNotice("");

    try {
      const result = await otpOrderAction("purchase", {
        server_key: "server_1",
        service_type: "email-otp",
        request_key: newOtpRequestKey(),
        site,
        platform_key: site,
        service_name: site,
        domain
      });

      if (result.order_id) {
        navigate("/dashboard/otp-orders", {
          state: {
            orderId: result.order_id,
            openChat: true
          }
        });
      } else {
        showNotice(
          result.message ||
          "The order was not confirmed. Check MY NUMBERS for its status.",
          true
        );
      }
    } catch (error) {
      showNotice(getError(error), true);
    } finally {
      setBuying(false);
    }
  }

  const selectedPrice = selected
    ? finalPrice(selected)
    : null;

  return (
    <InnerPage
      title="Email OTP"
      desc="Choose a platform, reserve an email inbox and receive your verification code."
    >
      <div className="mc-email-page">
        {notice && (
          <div
            className={`mc-email-notice ${noticeError ? "error" : ""}`}
            role="status"
          >
            {notice}
          </div>
        )}

        <section className="mc-email-panel">
          <div className="mc-email-heading">
            <h3>
              <Mail size={19} />
              CHOOSE YOUR PLATFORM
            </h3>

            <span>SERVER 1</span>
          </div>

          <label className="mc-email-search">
            <Search size={17} />

            <input
              value={custom}
              onChange={event => updateCustom(event.target.value)}
              placeholder="Enter platform name..."
            />
          </label>

          <label className="mc-email-search">
            <Search size={17} />

            <input
              value={platformSearch}
              onChange={event => {
                setPlatformSearch(event.target.value);
                setPlatformPage(1);
              }}
              placeholder="Search platforms..."
            />
          </label>

          {loading ? (
            <p className="mc-email-muted">
              <Loader2 size={15} />
              Loading available platforms...
            </p>
          ) : (
            <>
              <div className="mc-email-platform-grid">
                {pagePlatforms.map(item => (
                  <button
                    type="button"
                    key={item}
                    className={
                      !custom && platform === item
                        ? "chosen"
                        : ""
                    }
                    onClick={() => choosePlatform(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>

              {!visiblePlatforms.length && (
                <div className="mc-email-empty">
                  No platforms match your search.
                </div>
              )}

              <Pagination
                page={Math.min(
                  platformPage,
                  platformTotalPages
                )}
                total={visiblePlatforms.length}
                onChange={setPlatformPage}
              />
            </>
          )}

          <button
            type="button"
            className="mc-email-primary"
            disabled={!chosenPlatform.trim() || loadingDomains}
            onClick={loadListings}
          >
            {loadingDomains
              ? "Loading listings..."
              : "Show live email listings"}

            <ArrowRight size={17} />
          </button>
        </section>

        <section className="mc-email-panel">
          <div className="mc-email-heading">
            <h3>
              <Inbox size={19} />
              LIVE EMAIL LISTINGS
            </h3>

            <button
              type="button"
              className="mc-email-refresh"
              onClick={loadListings}
              disabled={!chosenPlatform.trim() || loadingDomains}
            >
              <RefreshCw size={15} />
              Refresh
            </button>
          </div>

          <p className="mc-email-muted">
            Platform: <b>{chosenPlatform || "Not selected"}</b>
          </p>

          {domains.length > 0 && (
            <label className="mc-email-search">
              <Search size={17} />

              <input
                value={listingSearch}
                onChange={event => {
                  setListingSearch(event.target.value);
                  setListingPage(1);
                  setSelected(null);
                }}
                placeholder="Search email listings..."
              />
            </label>
          )}

          {loadingDomains && (
            <div className="mc-email-loading">
              <Loader2 size={23} />
              Checking live listings and prices...
            </div>
          )}

          {!loadingDomains && pageItems.map((item, index) => {
            const price = finalPrice(item);
            const chosen = selected === item;

            return (
              <button
                type="button"
                key={
                  item.id ||
                  item.domain ||
                  item.email ||
                  index
                }
                className={
                  `mc-email-listing ${chosen ? "chosen" : ""}`
                }
                onClick={() => setSelected(item)}
              >
                <span className="mc-email-listing-icon">
                  <Mail size={19} />
                </span>

                <span className="mc-email-listing-main">
                  <b>{listingName(item)}</b>

                  <small>
                    {item.status ||
                      item.availability ||
                      "Available listing"}
                  </small>
                </span>

                <span className="mc-email-listing-price">
                  <strong>
                    {price !== null
                      ? money(price)
                      : "Unavailable"}
                  </strong>

                  {chosen && <CheckCircle2 size={18} />}
                </span>
              </button>
            );
          })}

          {!loadingDomains &&
            domains.length > 0 &&
            !filteredDomains.length && (
              <div className="mc-email-empty">
                No listings match your search.
              </div>
            )}

          {!loadingDomains && !domains.length && (
            <div className="mc-email-empty">
              <Inbox size={27} />
              <b>No listings loaded</b>

              <p>
                Select a platform and load its live email listings.
              </p>
            </div>
          )}

          {!loadingDomains && (
            <Pagination
              page={Math.min(
                listingPage,
                listingTotalPages
              )}
              total={filteredDomains.length}
              onChange={setListingPage}
            />
          )}

          {!!filteredDomains.length && (
            <p className="mc-email-count">
              Showing {pageItems.length} of {filteredDomains.length} listings
            </p>
          )}
        </section>

        {selected && (
          <section className="mc-email-panel mc-email-confirm">
            <h3>CONFIRM EMAIL PURCHASE</h3>

            <p>
              <span>Platform</span>
              <b>{chosenPlatform}</b>
            </p>

            <p>
              <span>Email listing</span>
              <b>{listingName(selected)}</b>
            </p>

            <p className="mc-email-total">
              <span>You pay</span>

              <b>
                {selectedPrice !== null
                  ? money(selectedPrice)
                  : "Unavailable"}
              </b>
            </p>

            <button
              type="button"
              className="mc-email-primary"
              disabled={buying || selectedPrice === null}
              onClick={buy}
            >
              {buying ? "Reserving inbox..." : "Buy now"}
              <ArrowRight size={18} />
            </button>

            <small>
              Your wallet is checked and charged securely by the backend.
              Successful purchases open your private OTP chat.
            </small>
          </section>
        )}

        <section className="mc-email-security">
          <ShieldCheck size={21} />

          <div>
            <b>Secure email verification</b>

            <p>
              Your purchased inbox and incoming verification messages
              appear in OTP Orders. If no mailbox is created, the backend
              must process the eligible refund.
            </p>
          </div>
        </section>
      </div>
    </InnerPage>
  );
}
