
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, RefreshCw, Search, ChevronRight,
  Wallet, Smartphone, Globe, CheckCircle2
} from "lucide-react";
import InnerPage from "../components/InnerPage";
import {
  otpCatalog, otpRows, otpName, otpId,
  otpCountryName, otpCountryCode, otpCountryId,
  otpFlag, otpPrice
} from "../lib/otpApi";
import { otpOrderAction, newOtpRequestKey } from "../lib/otpOrders";
import { supabase } from "../lib/supabase";
import "./SmsOtp.css";

const money = n => "₦" + Number(n || 0).toLocaleString("en-NG", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const getListingId = x =>
  x?.pool ?? x?.pool_id ?? x?.listing_id ??
  x?.provider_listing_id ?? x?.id ?? null;

const getError = e => {
  const message = String(e?.message || "").toLowerCase();
  if (message.includes("insufficient")) return "Your wallet balance is too low. Please fund your wallet.";
  if (message.includes("exchange rate")) return "International pricing is temporarily unavailable.";
  if (message.includes("disabled")) return "This service is currently unavailable for your account.";
  return "We could not complete this request. Please refresh and try again.";
};

export default function SmsOtp() {
  const navigate = useNavigate();

  const [step, setStep] = useState("server");
  const [server, setServer] = useState("");
  const [services, setServices] = useState([]);
  const [countries, setCountries] = useState([]);
  const [country, setCountry] = useState(null);
  const [platform, setPlatform] = useState(null);
  const [prices, setPrices] = useState([]);

  const [balance, setBalance] = useState(null);
  const [countrySearch, setCountrySearch] = useState("");
  const [serviceSearch, setServiceSearch] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [buying, setBuying] = useState(false);
  const [notice, setNotice] = useState("");
  const [confirmItem, setConfirmItem] = useState(null);

  const pageSize = 10;
  const us = {
    name: "United States",
    country_name: "United States",
    country: "United States",
    iso: "US",
    iso2: "US",
    country_code: "US",
    code: "US",
    flag: "🇺🇸"
  };

  useEffect(() => {
    loadWallet();
  }, []);

  async function loadWallet() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("wallets")
        .select("balance")
        .eq("user_id", user.id)
        .maybeSingle();
      if (data) setBalance(Number(data.balance || 0));
    } catch {
      setBalance(null);
    }
  }

  function resetSelection() {
    setCountry(null);
    setPlatform(null);
    setCountries([]);
    setServices([]);
    setPrices([]);
    setCountrySearch("");
    setServiceSearch("");
    setPage(1);
    setConfirmItem(null);
  }

  async function chooseServer(key) {
    resetSelection();
    setServer(key);
    setNotice("");
    setLoading(true);

    try {
      const data = await otpCatalog(key, "sms-otp");
      const serviceRows = otpRows(data.services);

      if (key === "server_1") {
        // Server 1 is US-only. Fetch its live price rows for each service.
        const results = await Promise.all(
          serviceRows.map(async raw => {
            const id = otpId(raw);
            try {
              const result = await otpCatalog(key, "sms-otp", {
                platform_key: String(id)
              });
              return otpRows(result.prices).map(row => ({
                ...row,
                _platform: raw,
                _platform_id: id,
                _platform_name: otpName(raw)
              }));
            } catch {
              return [];
            }
          })
        );

        const listings = results.flat();
        setPrices(listings);
        setStep("listings");
        if (!listings.length) {
          setNotice("No live US listings are available right now. Please refresh.");
        }
      } else {
        setServices(serviceRows);
        setStep("platforms");
        if (!serviceRows.length) {
          setNotice("No international services are currently available.");
        }
      }
    } catch {
      setNotice("Could not load the live service catalogue. Please retry.");
    } finally {
      setLoading(false);
    }
  }

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    return services
      .filter(item => otpName(item).toLowerCase().includes(q))
      .sort((a, b) => otpName(a).localeCompare(otpName(b)));
  }, [services, serviceSearch]);

  async function choosePlatform(item) {
    setPlatform(item);
    setCountries([]);
    setCountry(null);
    setCountrySearch("");
    setPage(1);
    setNotice("");
    setLoading(true);

    try {
      const data = await otpCatalog("server_2", "sms-otp");
      const list = otpRows(data.countries).filter(item => {
        const code = otpCountryCode(item);
        const name = otpCountryName(item).toLowerCase();
        return code !== "US" && code !== "USA" &&
          name !== "united states" &&
          name !== "united states of america";
      });

      setCountries(list);
      setStep("countries");
      if (!list.length) setNotice("No countries are available for this service right now.");
    } catch {
      setNotice("Could not load countries. Please retry.");
    } finally {
      setLoading(false);
    }
  }

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    return countries.filter(item =>
      otpCountryName(item).toLowerCase().includes(q) ||
      otpCountryCode(item).toLowerCase().includes(q)
    );
  }, [countries, countrySearch]);

  const totalPages = Math.max(1, Math.ceil(filteredCountries.length / pageSize));
  const pageCountries = filteredCountries.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  async function chooseCountry(item) {
    setCountry(item);
    setPrices([]);
    setNotice("");
    setLoading(true);

    try {
      const data = await otpCatalog("server_2", "sms-otp", {
        platform_key: String(otpId(platform)),
        country_id: String(otpCountryId(item)),
        country_code: otpCountryCode(item)
      });

      setPrices(otpRows(data.prices));
      setStep("listings");
      if (!otpRows(data.prices).length) {
        setNotice("No live prices are available for this country and service.");
      }
    } catch {
      setNotice("Could not load live prices. Please refresh.");
      setStep("listings");
    } finally {
      setLoading(false);
    }
  }

  async function refreshListings() {
    if (server === "server_1") {
      await chooseServer("server_1");
    } else if (country) {
      await chooseCountry(country);
    }
  }

  function openConfirmation(item) {
    const amount = Number(otpPrice(item));
    if (!Number.isFinite(amount) || amount <= 0) {
      setNotice("A valid selling price is not available for this listing.");
      return;
    }

    if (balance !== null && balance < amount) {
      setNotice("Your wallet balance is insufficient. Fund your wallet to continue.");
      return;
    }

    setNotice("");
    setConfirmItem(item);
  }

  async function purchase() {
    if (!confirmItem || buying) return;

    const amount = Number(otpPrice(confirmItem));
    if (!Number.isFinite(amount) || amount <= 0) return;

    if (balance !== null && balance < amount) {
      setConfirmItem(null);
      setNotice("Your wallet balance is insufficient. Fund your wallet to continue.");
      return;
    }

    setBuying(true);
    setNotice("");

    try {
      const isUS = server === "server_1";
      const selectedPlatform = isUS
        ? confirmItem._platform
        : platform;

      const payload = {
        server_key: server,
        service_type: "sms-otp",
        request_key: newOtpRequestKey(),
        platform_key: String(otpId(selectedPlatform)),
        service_name: otpName(selectedPlatform),
        country_code: isUS ? "US" : otpCountryCode(country),
        country_name: isUS ? "United States" : otpCountryName(country),
        country_id: isUS ? undefined : String(otpCountryId(country)),
        selling_price_ngn: amount,
        session_minutes: isUS ? 3 : 10
      };

      if (server === "server_2") {
        const pool = getListingId(confirmItem);
        if (pool !== null) payload.pool = String(pool);
      } else {
        const area = confirmItem?.area_code ?? confirmItem?.areaCode;
        if (area) payload.area_code = String(area);
      }

      const result = await otpOrderAction("purchase", payload);

      if (result.order_id) {
        navigate("/dashboard/otp-orders", {
          state: { orderId: result.order_id, openChat: true }
        });
      } else {
        setNotice("Your request was received. Check MY NUMBERS for its status.");
      }

      setConfirmItem(null);
      await loadWallet();
    } catch (e) {
      setNotice(getError(e));
      await loadWallet();
    } finally {
      setBuying(false);
    }
  }

  function goBack() {
    setNotice("");
    setConfirmItem(null);

    if (step === "platforms" || step === "listings") {
      if (server === "server_1") {
        setStep("server");
      } else if (step === "listings") {
        setStep("countries");
      } else {
        setStep("server");
      }
    } else if (step === "countries") {
      setStep("platforms");
    }
  }

  const locationLabel = server === "server_1"
    ? "🇺🇸 United States"
    : `${otpFlag(country)} ${otpCountryName(country)}`;

  return (
    <InnerPage title="SMS OTP" desc="Get a number and receive your verification code.">
      <div className="mc-sms-page">
        <div className="mc-sms-top">
          <button
            type="button"
            className="mc-sms-back"
            onClick={() => navigate("/dashboard/otp-orders")}
          >
            <Smartphone size={17} /> MY NUMBERS
          </button>

          <div className="mc-sms-wallet">
            <Wallet size={16} />
            <span>{balance === null ? "Wallet" : money(balance)}</span>
            <button type="button" onClick={() => navigate("/dashboard/wallet")}>
              Add funds
            </button>
          </div>
        </div>

        {notice && (
          <div className="mc-sms-notice" role="status">
            {notice}
            {notice.toLowerCase().includes("wallet") && (
              <button type="button" onClick={() => navigate("/dashboard/wallet")}>
                Fund wallet
              </button>
            )}
          </div>
        )}

        {step !== "server" && (
          <button type="button" className="mc-sms-backlink" onClick={goBack}>
            <ArrowLeft size={17} /> Back
          </button>
        )}

        {step === "server" && (
          <section className="mc-sms-panel">
            <div className="mc-sms-title">
              <span className="mc-sms-icon"><Globe size={20} /></span>
              <div>
                <h3>Choose your server</h3>
                <p>Select where you want to receive your SMS code.</p>
              </div>
            </div>

            <div className="mc-sms-server-grid">
              <button type="button" onClick={() => chooseServer("server_1")} disabled={loading}>
                <span className="mc-sms-server-flag">🇺🇸</span>
                <span className="mc-sms-server-copy">
                  <b>Server 1</b>
                  <small>United States only</small>
                </span>
                <ChevronRight />
              </button>

              <button type="button" onClick={() => chooseServer("server_2")} disabled={loading}>
                <span className="mc-sms-server-flag">🌍</span>
                <span className="mc-sms-server-copy">
                  <b>Server 2</b>
                  <small>International countries</small>
                </span>
                <ChevronRight />
              </button>
            </div>
          </section>
        )}

        {step === "platforms" && (
          <section className="mc-sms-panel">
            <div className="mc-sms-title">
              <span className="mc-sms-icon"><Smartphone size={20} /></span>
              <div>
                <h3>Select a platform</h3>
                <p>Choose the service you want to verify.</p>
              </div>
            </div>

            <label className="mc-sms-search">
              <Search size={18} />
              <input
                value={serviceSearch}
                onChange={e => setServiceSearch(e.target.value)}
                placeholder="Search services..."
              />
            </label>

            <div className="mc-sms-list">
              {filteredServices.map((item, index) => (
                <button
                  type="button"
                  className="mc-sms-list-row"
                  key={String(otpId(item) || index)}
                  onClick={() => choosePlatform(item)}
                  disabled={loading}
                >
                  <span className="mc-sms-platform-mark">{otpName(item).slice(0, 1).toUpperCase()}</span>
                  <span className="mc-sms-row-copy">
                    <b>{otpName(item)}</b>
                    <small>COUNTRIES AVAILABLE</small>
                  </span>
                  <ChevronRight size={19} />
                </button>
              ))}
              {!filteredServices.length && !loading && (
                <p className="mc-sms-empty">No matching services found.</p>
              )}
            </div>
          </section>
        )}

        {step === "countries" && (
          <section className="mc-sms-panel">
            <div className="mc-sms-title">
              <span className="mc-sms-icon"><Globe size={20} /></span>
              <div>
                <h3>Select a country for {otpName(platform)}</h3>
                <p>Choose a country to view available numbers and prices.</p>
              </div>
            </div>

            <label className="mc-sms-search">
              <Search size={18} />
              <input
                value={countrySearch}
                onChange={e => {
                  setCountrySearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search countries..."
              />
            </label>

            <div className="mc-sms-list">
              {pageCountries.map((item, index) => (
                <button
                  type="button"
                  className="mc-sms-country-row"
                  key={String(otpCountryId(item) || index)}
                  onClick={() => chooseCountry(item)}
                  disabled={loading}
                >
                  <span className="mc-sms-country-flag">{otpFlag(item)}</span>
                  <span className="mc-sms-row-copy">
                    <b>{otpCountryName(item)}</b>
                    <small>{otpCountryCode(item) || "COUNTRY"}</small>
                  </span>
                  <span className="mc-sms-country-price">View prices</span>
                  <ChevronRight size={18} />
                </button>
              ))}
              {!pageCountries.length && !loading && (
                <p className="mc-sms-empty">No matching countries found.</p>
              )}
            </div>

            <div className="mc-sms-pagination">
              <button type="button" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>
                Previous
              </button>
              <span>{page} / {totalPages}</span>
              <button type="button" disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>
                Next
              </button>
            </div>
          </section>
        )}

        {step === "listings" && (
          <section className="mc-sms-panel">
            <div className="mc-sms-title mc-sms-listing-heading">
              <span className="mc-sms-icon"><Smartphone size={20} /></span>
              <div>
                <h3>{server === "server_1" ? "United States services" : otpName(platform)}</h3>
                <p>{server === "server_1" ? "Choose a service and buy a number." : locationLabel}</p>
              </div>
              <button type="button" className="mc-sms-refresh" onClick={refreshListings} disabled={loading}>
                <RefreshCw size={16} />
              </button>
            </div>

            {server === "server_2" && (
              <div className="mc-sms-selected">
                {otpFlag(country)} {otpCountryName(country)} · {otpName(platform)}
              </div>
            )}

            <div className="mc-sms-list">
              {prices.map((item, index) => {
                const price = Number(otpPrice(item));
                const name = server === "server_1"
                  ? item._platform_name || otpName(item._platform)
                  : item.name || item.pool_name || item.operator || "Available number";

                return (
                  <article className="mc-sms-price-row" key={String(getListingId(item) || index)}>
                    <span className="mc-sms-platform-mark">{String(name).slice(0, 1).toUpperCase()}</span>
                    <span className="mc-sms-row-copy">
                      <b>{name}</b>
                      <small>{item.quantity != null ? `${item.quantity} available` : "Live availability"}</small>
                    </span>
                    <span className="mc-sms-price">{price > 0 ? money(price) : "—"}</span>
                    <button
                      type="button"
                      className="mc-sms-buy"
                      disabled={price <= 0 || loading || buying}
                      onClick={() => openConfirmation(item)}
                    >
                      Buy
                    </button>
                  </article>
                );
              })}

              {!prices.length && !loading && (
                <div className="mc-sms-empty">
                  No live listings available. Try Refresh or choose another service.
                </div>
              )}
            </div>
          </section>
        )}

        {loading && (
          <div className="mc-sms-loading">
            <span className="mc-sms-spinner" />
            Loading live availability...
          </div>
        )}

        {confirmItem && (
          <div className="mc-sms-modal-backdrop" role="presentation">
            <section className="mc-sms-confirm" role="dialog" aria-modal="true" aria-labelledby="sms-confirm-title">
              <span className="mc-sms-confirm-icon"><CheckCircle2 size={25} /></span>
              <h3 id="sms-confirm-title">Confirm your purchase</h3>
              <p>
                {server === "server_1"
                  ? confirmItem._platform_name
                  : otpName(platform)} · {locationLabel}
              </p>
              <div className="mc-sms-confirm-total">
                <span>Total</span>
                <b>{money(otpPrice(confirmItem))}</b>
              </div>
              {balance !== null && (
                <div className="mc-sms-confirm-balance">
                  <span>Wallet balance</span>
                  <b>{money(balance)}</b>
                </div>
              )}
              <button type="button" className="mc-sms-confirm-buy" onClick={purchase} disabled={buying}>
                {buying ? "Processing..." : "CONFIRM & BUY"}
              </button>
              <button type="button" className="mc-sms-confirm-cancel" onClick={() => setConfirmItem(null)} disabled={buying}>
                Cancel
              </button>
            </section>
          </div>
        )}
      </div>
    </InnerPage>
  );
}
