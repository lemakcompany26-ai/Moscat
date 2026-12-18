
import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import InnerPage from "../components/InnerPage";
import {
  otpCatalog,
  otpRows,
  otpName,
  otpId,
  otpCountryName,
  otpCountryCode,
  otpCountryId,
  otpFlag,
  otpPrice
} from "../lib/otpApi";
import {
  otpOrderAction,
  newOtpRequestKey
} from "../lib/otpOrders";

const money = value =>
  "₦" + Number(value || 0).toLocaleString("en-NG");

const getListingId = row =>
  row?.listing_id ??
  row?.provider_listing_id ??
  row?.id ??
  row?.activation_id ??
  null;

export default function SmsOtp() {
  const navigate = useNavigate();

  const [server, setServer] = useState("");
  const [countries, setCountries] = useState([]);
  const [country, setCountry] = useState(null);
  const [services, setServices] = useState([]);
  const [prices, setPrices] = useState([]);
  const [platform, setPlatform] = useState(null);

  const [countrySearch, setCountrySearch] = useState("");
  const [platformSearch, setPlatformSearch] = useState("");

  const [loading, setLoading] = useState(false);
  const [buying, setBuying] = useState("");
  const [notice, setNotice] = useState("");
  const [fxReady, setFxReady] = useState(true);

  const sessionMinutes = server === "server_1" ? 3 : 10;

  const serverCountry = {
    name: "United States",
    country_name: "United States",
    code: "US",
    iso: "US",
    flag: "🇺🇸"
  };

  async function loadServer(key) {
    setServer(key);
    setLoading(true);
    setNotice("");

    setCountries([]);
    setServices([]);
    setPrices([]);
    setPlatform(null);
    setCountry(key === "server_1" ? serverCountry : null);

    try {
      const data = await otpCatalog(key, "sms-otp");

      let countryList = otpRows(data.countries);

      if (key === "server_2") {
        countryList = countryList.filter(
          item => otpCountryCode(item) !== "US"
        );
      }

      setCountries(countryList);
      setServices(otpRows(data.services));

      setFxReady(
        key === "server_1" ||
        Boolean(data.fx_rate_configured)
      );

      if (data.secret_configured === false) {
        setNotice(
          "This service is temporarily unavailable. Please try again later."
        );
      }

      if (key === "server_2" && !countryList.length) {
        setNotice("No international countries are currently available.");
      }
    } catch (error) {
      setNotice(error.message || "Could not load SMS services.");
    } finally {
      setLoading(false);
    }
  }

  function selectCountry(item) {
    setCountry(item);
    setPlatform(null);
    setPrices([]);
    setNotice("");
  }

  async function selectPlatform(item) {
    if (!server) return;

    if (server === "server_2" && !country) {
      setNotice("Please select a country first.");
      return;
    }

    setPlatform(item);
    setPrices([]);
    setLoading(true);
    setNotice("");

    try {
      const params = {
        platform_key: String(otpId(item))
      };

      if (server === "server_2") {
        params.country_id = String(otpCountryId(country));
        params.country_code = otpCountryCode(country);
      }

      if (server === "server_1") {
        params.country_code = "US";
        params.country_name = "United States";
      }

      const data = await otpCatalog(
        server,
        "sms-otp",
        params
      );

      const listings = otpRows(data.prices);

      setPrices(listings);

      setFxReady(
        server === "server_1" ||
        Boolean(data.fx_rate_configured)
      );

      if (!listings.length) {
        setNotice("No live numbers available for this platform right now.");
      }
    } catch (error) {
      setNotice(error.message || "Unable to load live prices.");
    } finally {
      setLoading(false);
    }
  }

  const visibleCountries = useMemo(() => {
    const query = countrySearch.trim().toLowerCase();

    return countries.filter(item =>
      otpCountryName(item).toLowerCase().includes(query) ||
      otpCountryCode(item).toLowerCase().includes(query)
    );
  }, [countries, countrySearch]);

  const visiblePlatforms = useMemo(() => {
    const query = platformSearch.trim().toLowerCase();

    const list = services
      .map(item => ({
        raw: item,
        id: otpId(item),
        name: otpName(item)
      }))
      .filter(item =>
        item.name &&
        item.name !== "Service"
      );

    list.sort((a, b) => {
      const aWhatsApp = /whatsapp/i.test(a.name);
      const bWhatsApp = /whatsapp/i.test(b.name);

      if (aWhatsApp && !bWhatsApp) return -1;
      if (!aWhatsApp && bWhatsApp) return 1;

      return a.name.localeCompare(b.name);
    });

    return list.filter(item =>
      item.name.toLowerCase().includes(query)
    );
  }, [services, platformSearch]);

  async function refreshPrices() {
    if (platform) {
      await selectPlatform(platform);
    }
  }

  async function buyNumber(row) {
    if (!platform || !server || buying || loading) return;

    if (server === "server_2" && !country) {
      setNotice("Select a country first.");
      return;
    }

    const price = Number(otpPrice(row));

    if (!Number.isFinite(price) || price <= 0) {
      setNotice("This listing does not have a valid Naira price.");
      return;
    }

    if (server === "server_2" && !fxReady) {
      setNotice("International exchange pricing is not configured.");
      return;
    }

    const listingId = getListingId(row);

    setBuying(String(listingId || otpId(row)));
    setNotice("");

    try {
      const payload = {
        server_key: server,
        service_type: "sms-otp",
        request_key: newOtpRequestKey(),

        platform_key: String(otpId(platform)),
        service_name: otpName(platform),

        country_code:
          server === "server_1"
            ? "US"
            : otpCountryCode(country),

        country_name:
          server === "server_1"
            ? "United States"
            : otpCountryName(country),

        country_id:
          server === "server_2"
            ? String(otpCountryId(country))
            : undefined,

        // Selected live listing information.
        listing_id: listingId,
        provider_listing_id: listingId,
        selling_price_ngn: price,

        // Backend should enforce the corresponding session duration.
        session_minutes: sessionMinutes
      };

      const result = await otpOrderAction(
        "purchase",
        payload
      );

      if (result.order_id) {
        navigate("/dashboard/otp-orders", {
          state: {
            orderId: result.order_id,
            openChat: true
          }
        });
      } else {
        setNotice(
          result.message ||
          "Order submitted. Check your OTP orders."
        );
      }
    } catch (error) {
      setNotice(
        error.message ||
        "Purchase failed. Please try again."
      );
    } finally {
      setBuying("");
    }
  }

  return (
    <InnerPage
      title="SMS OTP"
      desc="Choose your server, country and platform to get a number."
    >
      <div className="mc-otp-page">

        {notice && (
          <div className="mos-message">
            {notice}
          </div>
        )}

        {/* SERVER SELECTION */}
        <section className="mc-otp-panel">
          <h3>1. SELECT SERVER</h3>

          <div className="mc-server-grid">

            <button
              type="button"
              className={server === "server_1" ? "active chosen" : ""}
              onClick={() => loadServer("server_1")}
              disabled={loading}
            >
              <b>SERVER 1</b>
              <span>🇺🇸 United States</span>
              <small>3-minute SMS session</small>
            </button>

            <button
              type="button"
              className={server === "server_2" ? "active chosen" : ""}
              onClick={() => loadServer("server_2")}
              disabled={loading}
            >
              <b>SERVER 2</b>
              <span>🌍 International</span>
              <small>10-minute SMS session</small>
            </button>

          </div>
        </section>

        {/* COUNTRY SELECTION */}
        {server === "server_1" && (
          <section className="mc-otp-panel">
            <h3>2. SELECTED COUNTRY</h3>

            <div className="mc-live-row mc-us-country">
              <div>
                <span className="mc-country-flag">🇺🇸</span>
                <b>United States</b>
              </div>
              <small>SERVER 1</small>
            </div>
          </section>
        )}

        {server === "server_2" && (
          <section className="mc-otp-panel">
            <h3>2. SELECT COUNTRY</h3>

            <input
              className="mc-platform-search"
              placeholder="Search countries..."
              value={countrySearch}
              onChange={event =>
                setCountrySearch(event.target.value)
              }
            />

            <div className="mc-country-grid">
              {visibleCountries.map((item, index) => {
                const selected =
                  String(otpCountryId(country)) ===
                  String(otpCountryId(item));

                return (
                  <button
                    type="button"
                    key={otpCountryId(item) || index}
                    className={selected ? "chosen active" : ""}
                    onClick={() => selectCountry(item)}
                  >
                    <span className="mc-country-flag">
                      {otpFlag(item)}
                    </span>

                    <b>{otpCountryName(item)}</b>

                    <small>
                      {otpCountryCode(item)}
                    </small>
                  </button>
                );
              })}
            </div>

            {!visibleCountries.length && !loading && (
              <p className="mc-muted">
                No matching countries found.
              </p>
            )}
          </section>
        )}

        {/* PLATFORM SELECTION */}
        {server && (server === "server_1" || country) && (
          <section className="mc-otp-panel">
            <div className="mc-otp-heading">
              <h3>3. SELECT PLATFORM</h3>
              <span>
                {visiblePlatforms.length} available
              </span>
            </div>

            <input
              className="mc-platform-search"
              placeholder="Search WhatsApp, Facebook, TikTok..."
              value={platformSearch}
              onChange={event =>
                setPlatformSearch(event.target.value)
              }
            />

            <div className="mc-platform-grid">
              {visiblePlatforms.map(item => (
                <button
                  type="button"
                  key={String(item.id)}
                  className={
                    String(otpId(platform)) === String(item.id)
                      ? "chosen active"
                      : ""
                  }
                  onClick={() => selectPlatform(item.raw)}
                  disabled={loading}
                >
                  {/whatsapp/i.test(item.name) && "🟢 "}
                  {item.name}
                </button>
              ))}
            </div>

            {!visiblePlatforms.length && !loading && (
              <p className="mc-muted">
                No platforms are currently available.
              </p>
            )}
          </section>
        )}

        {/* LIVE NUMBER LISTINGS */}
        {platform && (
          <section className="mc-otp-panel">

            <div className="mc-otp-heading">
              <div>
                <h3>4. LIVE AVAILABLE NUMBERS</h3>
                <small>
                  {otpName(platform)} ·{" "}
                  {server === "server_1"
                    ? "🇺🇸 United States"
                    : `${otpFlag(country)} ${otpCountryName(country)}`}
                </small>
              </div>

              <button
                type="button"
                onClick={refreshPrices}
                disabled={loading || Boolean(buying)}
              >
                {loading ? "Loading..." : "↻ Refresh"}
              </button>
            </div>

            <div className="mc-live-summary">
              <span>
                {prices.length} live listings
              </span>
              <span>
                {sessionMinutes}-minute session
              </span>
            </div>

            {server === "server_2" && !fxReady && (
              <p className="mc-muted">
                International pricing is not configured.
                Please contact the administrator.
              </p>
            )}

            {prices.map((row, index) => {
              const rowPrice = otpPrice(row);
              const rowId = getListingId(row) || otpId(row);
              const validPrice =
                Number.isFinite(Number(rowPrice)) &&
                Number(rowPrice) > 0;

              return (
                <article
                  className="mc-live-row"
                  key={String(rowId || index)}
                >
                  <div className="mc-live-info">
                    <b>
                      {otpName(row) || otpName(platform)}
                    </b>

                    <small>
                      {server === "server_1"
                        ? "🇺🇸 United States"
                        : `${otpFlag(country)} ${otpCountryName(country)}`}
                    </small>

                    {row.available != null && (
                      <small>
                        {row.available} available
                      </small>
                    )}
                  </div>

                  <div className="mc-live-price">
                    <b>
                      {validPrice
                        ? money(rowPrice)
                        : "Price unavailable"}
                    </b>

                    <button
                      type="button"
                      disabled={
                        Boolean(buying) ||
                        loading ||
                        !validPrice ||
                        (server === "server_2" && !fxReady)
                      }
                      onClick={() => buyNumber(row)}
                    >
                      {buying === String(rowId)
                        ? "Processing..."
                        : "Buy now"}
                    </button>
                  </div>
                </article>
              );
            })}

            {!prices.length && (
              <p className="mc-muted">
                {loading
                  ? "Loading live provider prices..."
                  : "No numbers currently available for this platform."}
              </p>
            )}

          </section>
        )}

        {!server && (
          <section className="mc-otp-panel">
            <p className="mc-muted">
              Select Server 1 or Server 2 to begin.
            </p>
          </section>
        )}

        {/* INFORMATION */}
        <section className="mc-otp-panel mc-rental-note">
          <b>How SMS OTP works</b>

          <p>
            1. Select your preferred server.
          </p>

          <p>
            2. Select a country where required.
          </p>

          <p>
            3. Choose a platform and view its live prices.
          </p>

          <p>
            4. Purchase an available number and continue
            to your OTP chat.
          </p>

          <p>
            Your provider details remain private.
            Prices and availability are subject to live checks.
          </p>
        </section>

      </div>
    </InnerPage>
  );
}
