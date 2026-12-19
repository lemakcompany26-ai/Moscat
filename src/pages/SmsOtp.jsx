import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
  Search,
  ChevronRight,
  Wallet,
  Smartphone,
  Globe,
  CheckCircle2
} from "lucide-react";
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
import { supabase } from "../lib/supabase";
import "./SmsOtp.css";

const PAGE_SIZE = 15;

const money = value =>
  "₦" + Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const getListingId = item =>
  item?.pool ??
  item?.pool_id ??
  item?.listing_id ??
  item?.provider_listing_id ??
  item?.id ??
  null;

const getError = error => {
  const message = String(error?.message || "");
  const lower = message.toLowerCase();

  if (message.includes("429") || lower.includes("too many requests")) {
    return "Live service is temporarily rate-limited. Please wait and retry. Your wallet has not been charged.";
  }

  if (lower.includes("insufficient")) {
    return "Your wallet balance is too low. Please fund your wallet.";
  }

  if (lower.includes("exchange rate")) {
    return "International pricing is temporarily unavailable.";
  }

  if (lower.includes("disabled")) {
    return "This service is currently unavailable for your account.";
  }

  return message || "We could not complete this request. Please refresh and try again.";
};

function Pagination({ page, total, onChange }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  if (pages <= 1) return null;

  return (
    <div className="mc-sms-pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(Math.max(1, page - 1))}
      >
        Previous
      </button>

      <span>Page {page} of {pages}</span>

      <button
        type="button"
        disabled={page >= pages}
        onClick={() => onChange(Math.min(pages, page + 1))}
      >
        Next
      </button>
    </div>
  );
}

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

  useEffect(() => {
    loadWallet();
  }, []);

  async function loadWallet() {
    try {
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data, error } = await supabase
        .from("wallets")
        .select("balance")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setBalance(Number(data.balance || 0));
      }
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
      const rows = otpRows(data.services);

      setServices(rows);
      setStep("platforms");

      if (!rows.length) {
        setNotice(
          key === "server_1"
            ? "No US services are currently available."
            : "No international services are currently available."
        );
      }
    } catch (error) {
      setNotice(getError(error));
    } finally {
      setLoading(false);
    }
  }

  const filteredServices = useMemo(() => {
    const query = serviceSearch.trim().toLowerCase();

    return services
      .filter(item => otpName(item).toLowerCase().includes(query))
      .sort((a, b) => otpName(a).localeCompare(otpName(b)));
  }, [services, serviceSearch]);

  const servicePages = Math.max(
    1,
    Math.ceil(filteredServices.length / PAGE_SIZE)
  );

  const pageServices = filteredServices.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  async function choosePlatform(item) {
    setPlatform(item);
    setCountry(null);
    setCountries([]);
    setPrices([]);
    setCountrySearch("");
    setPage(1);
    setNotice("");
    setLoading(true);

    try {
      if (server === "server_1") {
        const data = await otpCatalog("server_1", "sms-otp", {
          platform_key: String(otpId(item))
        });

        const rows = otpRows(data.prices).map(row => ({
          ...row,
          _platform: item,
          _platform_id: otpId(item),
          _platform_name: otpName(item)
        }));

        setPrices(rows);
        setStep("listings");

        if (!rows.length) {
          setNotice(
            "No live US listings are available for this platform. Refresh or choose another service."
          );
        }

        return;
      }

      if (server === "server_2") {
        const data = await otpCatalog("server_2", "sms-otp");

        const rows = otpRows(data.countries).filter(countryItem => {
          const code = otpCountryCode(countryItem).toUpperCase();
          const name = otpCountryName(countryItem).toLowerCase();

          return (
            code !== "US" &&
            code !== "USA" &&
            name !== "united states" &&
            name !== "united states of america"
          );
        });

        setCountries(rows);
        setStep("countries");

        if (!rows.length) {
          setNotice(
            "No countries are available for this service right now."
          );
        }
      }
    } catch (error) {
      setNotice(getError(error));
    } finally {
      setLoading(false);
    }
  }

  const filteredCountries = useMemo(() => {
    const query = countrySearch.trim().toLowerCase();

    return countries.filter(item =>
      otpCountryName(item).toLowerCase().includes(query) ||
      otpCountryCode(item).toLowerCase().includes(query)
    );
  }, [countries, countrySearch]);

  const countryPages = Math.max(
    1,
    Math.ceil(filteredCountries.length / PAGE_SIZE)
  );

  const pageCountries = filteredCountries.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  async function chooseCountry(item) {
    setCountry(item);
    setPrices([]);
    setPage(1);
    setNotice("");
    setLoading(true);

    try {
      const data = await otpCatalog("server_2", "sms-otp", {
        platform_key: String(otpId(platform)),
        country_id: String(otpCountryId(item)),
        country_code: otpCountryCode(item)
      });

      const rows = otpRows(data.prices);

      setPrices(rows);
      setStep("listings");

      if (!rows.length) {
        setNotice(
          "No live prices are available for this country and service."
        );
      }
    } catch (error) {
      setNotice(getError(error));
      setStep("listings");
    } finally {
      setLoading(false);
    }
  }

  const listingPages = Math.max(
    1,
    Math.ceil(prices.length / PAGE_SIZE)
  );

  const pagePrices = prices.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  async function refreshListings() {
    setPage(1);
    setLoading(true);
    setNotice("");

    try {
      if (server === "server_1" && platform) {
        const data = await otpCatalog("server_1", "sms-otp", {
          platform_key: String(otpId(platform))
        });

        const rows = otpRows(data.prices).map(row => ({
          ...row,
          _platform: platform,
          _platform_id: otpId(platform),
          _platform_name: otpName(platform)
        }));

        setPrices(rows);

        if (!rows.length) {
          setNotice(
            "No live US listings are available for this platform."
          );
        }

        return;
      }

      if (server === "server_2" && country && platform) {
        const data = await otpCatalog("server_2", "sms-otp", {
          platform_key: String(otpId(platform)),
          country_id: String(otpCountryId(country)),
          country_code: otpCountryCode(country)
        });

        const rows = otpRows(data.prices);

        setPrices(rows);

        if (!rows.length) {
          setNotice(
            "No live prices are available for this country and service."
          );
        }

        return;
      }

      setNotice("Choose a platform and country before refreshing.");
    } catch (error) {
      setNotice(getError(error));
    } finally {
      setLoading(false);
    }
  }

  function openConfirmation(item) {
    const amount = Number(otpPrice(item));

    if (!Number.isFinite(amount) || amount <= 0) {
      setNotice("A valid selling price is not available for this listing.");
      return;
    }

    if (balance !== null && balance < amount) {
      setNotice(
        "Your wallet balance is insufficient. Fund your wallet to continue."
      );
      return;
    }

    setNotice("");
    setConfirmItem(item);
  }

  async function purchase() {
    if (!confirmItem || buying) return;

    const amount = Number(otpPrice(confirmItem));

    if (!Number.isFinite(amount) || amount <= 0) {
      setNotice("The selected listing has an invalid price.");
      return;
    }

    if (balance !== null && balance < amount) {
      setConfirmItem(null);
      setNotice("Your wallet balance is insufficient. Fund your wallet.");
      return;
    }

    setBuying(true);
    setNotice("");

    try {
      const isUS = server === "server_1";
      const selectedPlatform = isUS
        ? confirmItem._platform || platform
        : platform;

      const payload = {
        server_key: server,
        service_type: "sms-otp",
        request_key: newOtpRequestKey(),
        platform_key: String(otpId(selectedPlatform)),
        service_name: otpName(selectedPlatform),
        country_code: isUS ? "US" : otpCountryCode(country),
        country_name: isUS
          ? "United States"
          : otpCountryName(country),
        country_id: isUS
          ? undefined
          : String(otpCountryId(country)),
        selling_price_ngn: amount,
        session_minutes: isUS ? 3 : 10
      };

      const listingId = getListingId(confirmItem);

      if (listingId !== null && listingId !== undefined) {
        payload.pool = String(listingId);
      }

      const result = await otpOrderAction("purchase", payload);

      if (result.order_id) {
        setConfirmItem(null);

        navigate("/dashboard/otp-orders", {
          state: {
            orderId: result.order_id,
            openChat: true
          }
        });
      } else {
        setNotice(
          result.message ||
          "Your request was received. Check MY NUMBERS for its status."
        );
      }

      await loadWallet();
    } catch (error) {
      setNotice(getError(error));
      await loadWallet();
    } finally {
      setBuying(false);
    }
  }

  function goBack() {
    setPage(1);
    setNotice("");

    if (step === "listings") {
      setStep(server === "server_1" ? "platforms" : "countries");
      setConfirmItem(null);
      return;
    }

    if (step === "countries") {
      setStep("platforms");
      setCountry(null);
      setCountries([]);
      return;
    }

    if (step === "platforms") {
      setStep("server");
      resetSelection();
    }
  }

  const locationLabel = server === "server_1"
    ? "🇺🇸 United States"
    : `${otpFlag(country)} ${otpCountryName(country)}`;

  return (
    <InnerPage
      title="SMS OTP"
      desc="Get a number and receive your verification code."
    >
      <div className="mc-sms-page">
        <div className="mc-sms-top">
          <button
            type="button"
            className="mc-sms-back"
            onClick={() => navigate("/dashboard/otp-orders")}
          >
            <Smartphone size={17} />
            MY NUMBERS
          </button>

          <div className="mc-sms-wallet">
            <Wallet size={16} />
            <span>
              {balance === null ? "Wallet" : money(balance)}
            </span>

            <button
              type="button"
              onClick={() => navigate("/dashboard/wallet")}
            >
              Add funds
            </button>
          </div>
        </div>

        {notice && (
          <div className="mc-sms-notice" role="status">
            {notice}

            {notice.toLowerCase().includes("wallet") && (
              <button
                type="button"
                onClick={() => navigate("/dashboard/wallet")}
              >
                Fund wallet
              </button>
            )}
          </div>
        )}

        {step !== "server" && (
          <button
            type="button"
            className="mc-sms-backlink"
            onClick={goBack}
          >
            <ArrowLeft size={17} />
            Back
          </button>
        )}

        {step === "server" && (
          <section className="mc-sms-panel">
            <div className="mc-sms-title">
              <span className="mc-sms-icon">
                <Globe size={20} />
              </span>

              <div>
                <h3>Choose your server</h3>
                <p>Select where you want to receive your SMS code.</p>
              </div>
            </div>

            <div className="mc-sms-server-grid">
              <button
                type="button"
                onClick={() => chooseServer("server_1")}
                disabled={loading}
              >
                <span className="mc-sms-server-flag">🇺🇸</span>
                <span className="mc-sms-server-copy">
                  <b>Server 1</b>
                  <small>United States only</small>
                </span>
                <ChevronRight />
              </button>

              <button
                type="button"
                onClick={() => chooseServer("server_2")}
                disabled={loading}
              >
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
              <span className="mc-sms-icon">
                <Smartphone size={20} />
              </span>

              <div>
                <h3>Select a platform</h3>
                <p>Choose the service you want to verify.</p>
              </div>
            </div>

            <label className="mc-sms-search">
              <Search size={18} />
              <input
                value={serviceSearch}
                onChange={event => {
                  setServiceSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search services..."
              />
            </label>

            <div className="mc-sms-list">
              {pageServices.map((item, index) => (
                <button
                  type="button"
                  className="mc-sms-list-row"
                  key={String(otpId(item) || index)}
                  onClick={() => choosePlatform(item)}
                  disabled={loading}
                >
                  <span className="mc-sms-platform-mark">
                    {otpName(item).slice(0, 1).toUpperCase()}
                  </span>

                  <span className="mc-sms-row-copy">
                    <b>{otpName(item)}</b>
                    <small>COUNTRIES AVAILABLE</small>
                  </span>

                  <ChevronRight size={19} />
                </button>
              ))}

              {!filteredServices.length && !loading && (
                <p className="mc-sms-empty">
                  No matching services found.
                </p>
              )}
            </div>

            <Pagination
              page={page}
              total={servicePages}
              onChange={setPage}
            />

            <p className="mc-sms-count">
              Showing {pageServices.length} of {filteredServices.length} platforms
            </p>
          </section>
        )}

        {step === "countries" && (
          <section className="mc-sms-panel">
            <div className="mc-sms-title">
              <span className="mc-sms-icon">
                <Globe size={20} />
              </span>

              <div>
                <h3>Select a country for {otpName(platform)}</h3>
                <p>Choose a country to view available numbers and prices.</p>
              </div>
            </div>

            <label className="mc-sms-search">
              <Search size={18} />
              <input
                value={countrySearch}
                onChange={event => {
                  setCountrySearch(event.target.value);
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
                  <span className="mc-sms-country-flag">
                    {otpFlag(item)}
                  </span>

                  <span className="mc-sms-row-copy">
                    <b>{otpCountryName(item)}</b>
                    <small>{otpCountryCode(item) || "COUNTRY"}</small>
                  </span>

                  <span className="mc-sms-country-price">
                    View prices
                  </span>

                  <ChevronRight size={18} />
                </button>
              ))}

              {!filteredCountries.length && !loading && (
                <p className="mc-sms-empty">
                  No matching countries found.
                </p>
              )}
            </div>

            <Pagination
              page={page}
              total={countryPages}
              onChange={setPage}
            />

            <p className="mc-sms-count">
              Showing {pageCountries.length} of {filteredCountries.length} countries
            </p>
          </section>
        )}

        {step === "listings" && (
          <section className="mc-sms-panel">
            <div className="mc-sms-title mc-sms-listing-heading">
              <span className="mc-sms-icon">
                <Smartphone size={20} />
              </span>

              <div>
                <h3>
                  {server === "server_1"
                    ? otpName(platform)
                    : otpName(platform)}
                </h3>

                <p>
                  {server === "server_1"
                    ? "United States · Choose an available listing."
                    : locationLabel}
                </p>
              </div>

              <button
                type="button"
                className="mc-sms-refresh"
                onClick={refreshListings}
                disabled={loading}
              >
                <RefreshCw size={16} />
              </button>
            </div>

            {server === "server_2" && (
              <div className="mc-sms-selected">
                {otpFlag(country)} {otpCountryName(country)} · {otpName(platform)}
              </div>
            )}

            <div className="mc-sms-list">
              {pagePrices.map((item, index) => {
                const price = Number(otpPrice(item));
                const name =
                  item.name ||
                  item.pool_name ||
                  item.operator ||
                  item.service_name ||
                  otpName(platform) ||
                  "Available number";

                return (
                  <article
                    className="mc-sms-price-row"
                    key={String(getListingId(item) || index)}
                  >
                    <span className="mc-sms-platform-mark">
                      {String(name).slice(0, 1).toUpperCase()}
                    </span>

                    <span className="mc-sms-row-copy">
                      <b>{name}</b>
                      <small>
                        {item.quantity != null
                          ? `${item.quantity} available`
                          : "Live availability"}
                      </small>
                    </span>

                    <span className="mc-sms-price">
                      {price > 0 ? money(price) : "—"}
                    </span>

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

            <Pagination
              page={page}
              total={listingPages}
              onChange={setPage}
            />

            <p className="mc-sms-count">
              Showing {pagePrices.length} of {prices.length} listings
            </p>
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
            <section
              className="mc-sms-confirm"
              role="dialog"
              aria-modal="true"
              aria-labelledby="sms-confirm-title"
            >
              <span className="mc-sms-confirm-icon">
                <CheckCircle2 size={25} />
              </span>

              <h3 id="sms-confirm-title">Confirm your purchase</h3>

              <p>
                {otpName(platform)} · {locationLabel}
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

              <button
                type="button"
                className="mc-sms-confirm-buy"
                onClick={purchase}
                disabled={buying}
              >
                {buying ? "Processing..." : "CONFIRM & BUY"}
              </button>

              <button
                type="button"
                className="mc-sms-confirm-cancel"
                onClick={() => setConfirmItem(null)}
                disabled={buying}
              >
                Cancel
              </button>
            </section>
          </div>
        )}
      </div>
    </InnerPage>
  );
}
