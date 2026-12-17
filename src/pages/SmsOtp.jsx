
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import InnerPage from "../components/InnerPage";
import {
  otpCatalog, otpRows, otpName, otpId,
  otpCountryName, otpCountryCode, otpCountryId,
  otpFlag
} from "../lib/otpApi";
import { otpOrderAction, newOtpRequestKey } from "../lib/otpOrders";

const money = n => "₦" + Number(n || 0).toLocaleString("en-NG");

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

  const serverName = server === "server_1" ? "Fleexa" : "SMSPool";

  async function loadServer(key) {
    setLoading(true);
    setNotice("");
    setCountries([]);
    setServices([]);
    setPrices([]);
    setCountry(null);
    setPlatform(null);

    try {
      const data = await otpCatalog(key, "sms-otp");

      let list = otpRows(data.countries);
      if (key === "server_2") {
        list = list.filter(c => otpCountryCode(c) !== "US");
      } else {
        setCountry({ name: "United States", code: "US", flag: "🇺🇸" });
      }

      setCountries(list);
      setServices(otpRows(data.services));
      setFxReady(key === "server_1" || Boolean(data.fx_rate_configured));

      if (data.secret_configured === false) {
        setNotice("This provider connection is not configured. Contact the administrator.");
      }
    } catch (e) {
      setNotice(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function selectServer(key) {
    setServer(key);
    await loadServer(key);
  }

  async function selectCountry(item) {
    setCountry(item);
    setPrices([]);
    setPlatform(null);
  }

  async function selectPlatform(item) {
    setPlatform(item);
    setPrices([]);
    setLoading(true);
    setNotice("");

    try {
      const params = {
        platform_key: String(otpId(item))
      };

      if (server === "server_2") {
        if (!country) throw new Error("Select a country first.");
        params.country_id = String(otpCountryId(country));
        params.country_code = otpCountryCode(country);
      }

      const data = await otpCatalog(server, "sms-otp", params);
      setPrices(otpRows(data.prices));
      setFxReady(server === "server_1" || Boolean(data.fx_rate_configured));

      if (!otpRows(data.prices).length) {
        setNotice("No live prices are currently available for this selection.");
      }
    } catch (e) {
      setNotice(e.message);
    } finally {
      setLoading(false);
    }
  }

  const visibleCountries = useMemo(() => countries.filter(c =>
    otpCountryName(c).toLowerCase().includes(countrySearch.toLowerCase()) ||
    otpCountryCode(c).toLowerCase().includes(countrySearch.toLowerCase())
  ), [countries, countrySearch]);

  const visiblePlatforms = useMemo(() => {
    const list = services.map(s => ({
      raw: s,
      id: otpId(s),
      name: otpName(s)
    })).filter(s => s.name && s.name !== "Service");

    list.sort((a, b) => {
      if (/whatsapp/i.test(a.name)) return -1;
      if (/whatsapp/i.test(b.name)) return 1;
      return a.name.localeCompare(b.name);
    });

    return list.filter(s =>
      s.name.toLowerCase().includes(platformSearch.toLowerCase())
    );
  }, [services, platformSearch]);

  async function buyNumber(row) {
    if (!platform || buying) return;
    const price = Number(row.selling_price_ngn);

    if (!Number.isFinite(price) || price <= 0) {
      setNotice("This listing has no valid Naira selling price.");
      return;
    }

    if (server === "server_2" && !fxReady) {
      setNotice("Server 2 needs an exchange rate configured by the administrator.");
      return;
    }

    setBuying(String(otpId(row)));
    setNotice("");

    try {
      const result = await otpOrderAction("purchase", {
        server_key: server,
        service_type: "sms-otp",
        request_key: newOtpRequestKey(),
        platform_key: server === "server_1"
          ? String(otpId(platform))
          : String(otpId(platform)),
        service_name: otpName(platform),
        country_id: server === "server_2" ? String(otpCountryId(country)) : undefined,
        country_code: server === "server_1" ? "US" : otpCountryCode(country),
        country_name: server === "server_1" ? "United States" : otpCountryName(country)
      });

      if (result.order_id) {
        navigate("/dashboard/otp-orders", {
          state: { orderId: result.order_id, openChat: true }
        });
      } else {
        setNotice(result.message || "Order submitted. Check your OTP orders.");
      }
    } catch (e) {
      setNotice(e.message || "Could not purchase this number.");
    } finally {
      setBuying("");
    }
  }

  return (
    <InnerPage title="SMS OTP" desc="Choose a server, country and platform to view live numbers.">
      <div className="mc-otp-page">
        {notice && <p className="mos-message">{notice}</p>}

        <section className="mc-otp-panel">
          <h3>1. SELECT SERVER</h3>
          <div className="mc-server-grid">
            <button
              type="button"
              className={server === "server_1" ? "active" : ""}
              onClick={() => selectServer("server_1")}
            >
              <b>SERVER 1</b>
              <span>🇺🇸 United States</span>
              <small>3-minute SMS session</small>
            </button>

            <button
              type="button"
              className={server === "server_2" ? "active" : ""}
              onClick={() => selectServer("server_2")}
            >
              <b>SERVER 2</b>
              <span>🌍 International countries</span>
              <small>10-minute SMS session</small>
            </button>
          </div>
        </section>

        {server && (
          <>
            {server === "server_1" ? (
              <section className="mc-otp-panel">
                <h3>2. COUNTRY</h3>
                <div className="mc-us-country">
                  <span>🇺🇸</span>
                  <b>United States</b>
                  <small>Server 1</small>
                </div>
              </section>
            ) : (
              <section className="mc-otp-panel">
                <h3>2. SELECT COUNTRY</h3>
                <input
                  className="mc-platform-search"
                  placeholder="Search country..."
                  value={countrySearch}
                  onChange={e => setCountrySearch(e.target.value)}
                />
                <div className="mc-country-grid">
                  {visibleCountries.map((c, i) => (
                    <button
                      type="button"
                      key={otpCountryId(c) || i}
                      className={
                        String(otpCountryId(country)) === String(otpCountryId(c))
                          ? "chosen" : ""
                      }
                      onClick={() => selectCountry(c)}
                    >
                      <span className="mc-country-flag">{otpFlag(c)}</span>
                      <b>{otpCountryName(c)}</b>
                      <small>{otpCountryCode(c)}</small>
                    </button>
                  ))}
                </div>
                {!visibleCountries.length && (
                  <p className="mc-muted">No matching countries found.</p>
                )}
              </section>
            )}

            {(server === "server_1" || country) && (
              <section className="mc-otp-panel">
                <h3>3. SELECT PLATFORM</h3>
                <input
                  className="mc-platform-search"
                  placeholder="Search platforms..."
                  value={platformSearch}
                  onChange={e => setPlatformSearch(e.target.value)}
                />
                <div className="mc-platform-grid">
                  {visiblePlatforms.map(s => (
                    <button
                      type="button"
                      key={s.id}
                      className={String(platform?.id) === String(s.id) ? "chosen" : ""}
                      onClick={() => selectPlatform(s.raw)}
                    >
                      {/whatsapp/i.test(s.name) ? "🟢 " : ""}
                      {s.name}
                    </button>
                  ))}
                </div>
                {!visiblePlatforms.length && !loading && (
                  <p className="mc-muted">No platforms returned by this provider.</p>
                )}
              </section>
            )}

            {platform && (
              <section className="mc-otp-panel">
                <div className="mc-otp-heading">
                  <h3>4. AVAILABLE NUMBERS</h3>
                  <span>{loading ? "Updating..." : `${prices.length} listings`}</span>
                </div>

                {server === "server_2" && !fxReady && (
                  <p className="mc-muted">
                    Admin must configure the Server 2 USD/NGN exchange rate before checkout.
                  </p>
                )}

                {prices.map((p, i) => (
                  <article className="mc-live-row" key={p.id || i}>
                    <div>
                      <b>{otpName(p) || otpName(platform)}</b>
                      <small>
                        {server === "server_1"
                          ? "🇺🇸 United States"
                          : `${otpFlag(country)} ${otpCountryName(country)}`}
                      </small>
                    </div>
                    <div className="mc-live-price">
                      <b>
                        {p.selling_price_ngn != null
                          ? money(p.selling_price_ngn)
                          : "Price unavailable"}
                      </b>
                      <button
                        type="button"
                        disabled={
                          Boolean(buying) ||
                          p.selling_price_ngn == null ||
                          (server === "server_2" && !fxReady)
                        }
                        onClick={() => buyNumber(p)}
                      >
                        {buying === String(otpId(p)) ? "Processing..." : "Buy now"}
                      </button>
                    </div>
                  </article>
                ))}

                {!prices.length && (
                  <p className="mc-muted">
                    {loading ? "Loading live prices..." : "Select a platform to load its live prices."}
                  </p>
                )}
              </section>
            )}
          </>
        )}

        {!server && (
          <p className="mc-muted">Select a server to load its countries and platforms.</p>
        )}

        <section className="mc-rental-note">
          <b>Live provider listings</b>
          <p>Prices are checked by the secure order service before wallet debit. If a provider rejects an order, the backend processes the refund.</p>
          <p>Provider names and API credentials remain hidden from customers.</p>
        </section>
      </div>
    </InnerPage>
  );
}
