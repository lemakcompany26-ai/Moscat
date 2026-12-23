
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, RefreshCw, Search, ChevronRight,
  Wallet, Smartphone, Globe
} from "lucide-react";
import InnerPage from "../components/InnerPage";
import PlatformLogo from "../components/PlatformLogo";
import {
  otpCatalog, otpRows, otpName, otpId,
  otpCountryName, otpCountryCode, otpCountryId,
  otpFlag, otpPrice
} from "../lib/otpApi";
import { otpOrderAction, newOtpRequestKey } from "../lib/otpOrders";
import { supabase } from "../lib/supabase";
import "./SmsOtp.css";

const PAGE_SIZE = 15;
const money = n => "₦" + Number(n || 0).toLocaleString("en-NG", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const listingId = x =>
  x?.pool ?? x?.pool_id ?? x?.listing_id ??
  x?.provider_listing_id ?? x?.id ?? null;

const errorText = e => {
  const m = String(e?.message || "");
  if (/429|too many requests/i.test(m)) {
    return "Service is busy. Please wait and retry. Your wallet has not been charged.";
  }
  if (/insufficient/i.test(m)) {
    return "Insufficient wallet balance. Please fund your wallet.";
  }
  return m || "Request failed. Please try again.";
};

function Pagination({ page, total, onChange }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1) return null;

  return (
    <div className="mc-sms-pagination">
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

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [buying, setBuying] = useState(false);
  const [notice, setNotice] = useState("");
  const [confirmItem, setConfirmItem] = useState(null);

  async function loadWallet() {
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth?.user) return;

      const { data, error } = await supabase
        .from("wallets")
        .select("balance")
        .eq("user_id", auth.user.id)
        .maybeSingle();

      if (error) throw error;
      setBalance(Number(data?.balance || 0));
    } catch {
      setBalance(null);
    }
  }

  useEffect(() => {
    loadWallet();
  }, []);

  function reset() {
    setServices([]);
    setCountries([]);
    setCountry(null);
    setPlatform(null);
    setPrices([]);
    setSearch("");
    setPage(1);
    setConfirmItem(null);
  }

  async function chooseServer(key) {
    reset();
    setServer(key);
    setNotice("");
    setLoading(true);

    try {
      const d = await otpCatalog(key, "sms-otp");
      const liveServices = otpRows(d.services);
      const liveCountries = otpRows(d.countries).filter(x =>
        otpCountryCode(x) !== "US" &&
        !otpCountryName(x).toLowerCase().includes("united states")
      );

      setServices(liveServices);
      setCountries(liveCountries);
      setStep("platforms");

      if (!liveServices.length) {
        setNotice("No platforms are currently available on this server.");
      }
    } catch (e) {
      setNotice(errorText(e));
    } finally {
      setLoading(false);
    }
  }

  const filteredServices = useMemo(
    () => services.filter(x =>
      otpName(x).toLowerCase().includes(search.toLowerCase())
    ),
    [services, search]
  );

  const filteredCountries = useMemo(
    () => countries.filter(x =>
      (otpCountryName(x) + " " + otpCountryCode(x))
        .toLowerCase()
        .includes(search.toLowerCase())
    ),
    [countries, search]
  );

  const pageServices = filteredServices.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  const pageCountries = filteredCountries.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  const pagePrices = prices.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  async function choosePlatform(item) {
    setPlatform(item);
    setCountry(null);
    setPrices([]);
    setSearch("");
    setPage(1);
    setNotice("");

    if (server === "server_2") {
      setStep("countries");
      if (!countries.length) {
        setNotice("No international countries are currently available.");
      }
      return;
    }

    setLoading(true);
    try {
      const d = await otpCatalog("server_1", "sms-otp", {
        platform_key: String(otpId(item))
      });

      const rows = otpRows(d.prices);
      setPrices(rows);
      setStep("listings");

      if (!rows.length) {
        setNotice("No live numbers are available for this platform right now.");
      }
    } catch (e) {
      setNotice(errorText(e));
      setStep("listings");
    } finally {
      setLoading(false);
    }
  }

  async function chooseCountry(item) {
    setCountry(item);
    setPrices([]);
    setPage(1);
    setNotice("");
    setLoading(true);

    try {
      const d = await otpCatalog("server_2", "sms-otp", {
        platform_key: String(otpId(platform)),
        country_id: String(otpCountryId(item)),
        country_code: otpCountryCode(item)
      });

      const rows = otpRows(d.prices);
      setPrices(rows);
      setStep("listings");

      if (!rows.length) {
        setNotice("No live numbers are available for this country and platform.");
      }
    } catch (e) {
      setNotice(errorText(e));
      setStep("listings");
    } finally {
      setLoading(false);
    }
  }

  async function refresh() {
    if (!platform || loading) return;

    setLoading(true);
    setNotice("");

    try {
      const args = server === "server_1"
        ? { platform_key: String(otpId(platform)) }
        : {
            platform_key: String(otpId(platform)),
            country_id: String(otpCountryId(country)),
            country_code: otpCountryCode(country)
          };

      const d = await otpCatalog(server, "sms-otp", args);
      const rows = otpRows(d.prices);
      setPrices(rows);

      if (!rows.length) {
        setNotice("No live numbers are available right now.");
      }
    } catch (e) {
      setNotice(errorText(e));
    } finally {
      setLoading(false);
    }
  }

  function openConfirm(item) {
    const amount = Number(otpPrice(item));

    if (!Number.isFinite(amount) || amount <= 0) {
      setNotice("A valid selling price is not available. Refresh the listing.");
      return;
    }

    if (balance !== null && balance < amount) {
      setNotice("Insufficient wallet balance. Please fund your wallet.");
      return;
    }

    setConfirmItem(item);
  }

  async function purchase() {
    if (!confirmItem || buying) return;

    const amount = Number(otpPrice(confirmItem));
    if (!Number.isFinite(amount) || amount <= 0) {
      setNotice("Invalid listing price.");
      return;
    }

    setBuying(true);
    setNotice("");

    try {
      const isUS = server === "server_1";
      const payload = {
        server_key: server,
        service_type: "sms-otp",
        request_key: newOtpRequestKey(),
        platform_key: String(otpId(platform)),
        service_name: otpName(platform),
        country_code: isUS ? "US" : otpCountryCode(country),
        country_name: isUS ? "United States" : otpCountryName(country),
        country_id: isUS ? undefined : String(otpCountryId(country)),
        selling_price_ngn: amount,
        session_minutes: isUS ? 3 : 10
      };

      const id = listingId(confirmItem);
      if (id !== null) payload.pool = String(id);

      const result = await otpOrderAction("purchase", payload);

      setConfirmItem(null);
      await loadWallet();

      if (result.order_id) {
        navigate(`/dashboard/otp-chat/${encodeURIComponent(result.order_id)}`);
      } else {
        setNotice(result.message || "Check your order history for the result.");
      }
    } catch (e) {
      setNotice(errorText(e));
      await loadWallet();
    } finally {
      setBuying(false);
    }
  }

  function back() {
    setNotice("");
    setSearch("");
    setPage(1);
    setConfirmItem(null);

    if (step === "listings") {
      setStep(server === "server_1" ? "platforms" : "countries");
    } else if (step === "countries") {
      setStep("platforms");
    } else if (step === "platforms") {
      setStep("server");
      reset();
    }
  }

  return (
    <InnerPage title="SMS OTP" desc="Choose a platform and receive your verification code.">
      <div className="mc-sms-page">
        <div className="mc-sms-top">
          <button
            className="mc-sms-back"
            onClick={() => navigate("/dashboard/orders")}
          >
            <Smartphone size={17} /> MY ORDERS
          </button>

          <div className="mc-sms-wallet">
            <Wallet size={16} />
            <span>{balance === null ? "Wallet" : money(balance)}</span>
            <button onClick={() => navigate("/dashboard/wallet")}>
              Add funds
            </button>
          </div>
        </div>

        {notice && (
          <div className="mc-sms-notice" role="status">
            {notice}
            {notice.toLowerCase().includes("wallet") && (
              <button onClick={() => navigate("/dashboard/wallet")}>
                Fund wallet
              </button>
            )}
          </div>
        )}

        {step !== "server" && (
          <button className="mc-sms-backlink" onClick={back}>
            <ArrowLeft size={17} /> Back
          </button>
        )}

        {step === "server" && (
          <section className="mc-sms-panel">
            <div className="mc-sms-title">
              <span className="mc-sms-icon"><Globe /></span>
              <div>
                <h3>Choose your server</h3>
                <p>Select where you want your SMS code.</p>
              </div>
            </div>

            <div className="mc-sms-server-grid">
              <button onClick={() => chooseServer("server_1")} disabled={loading}>
                <span className="mc-sms-server-flag">🇺🇸</span>
                <span className="mc-sms-server-copy">
                  <b>Server 1</b>
                  <small>United States only</small>
                </span>
                <ChevronRight />
              </button>

              <button onClick={() => chooseServer("server_2")} disabled={loading}>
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
              <span className="mc-sms-icon"><Smartphone /></span>
              <div>
                <h3>Select a platform</h3>
                <p>Live supported platforms for {server === "server_1" ? "United States" : "Server 2"}.</p>
              </div>
            </div>

            <label className="mc-sms-search">
              <Search />
              <input
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search platforms..."
              />
            </label>

            {loading ? (
              <div className="mc-sms-loading">Loading live platforms…</div>
            ) : (
              <div className="mc-sms-list">
                {pageServices.map((item, index) => {
                  const name = otpName(item);
                  return (
                    <button
                      className="mc-sms-list-row"
                      key={String(otpId(item) || index)}
                      onClick={() => choosePlatform(item)}
                    >
                      <PlatformLogo name={name} size={43} />
                      <span className="mc-sms-row-copy">
                        <b>{name}</b>
                        <small>VIEW AVAILABLE NUMBERS</small>
                      </span>
                      <ChevronRight />
                    </button>
                  );
                })}
                {!pageServices.length && !loading && (
                  <p className="mc-sms-empty">No matching platforms found.</p>
                )}
              </div>
            )}

            <Pagination page={page} total={filteredServices.length} onChange={setPage} />
          </section>
        )}

        {step === "countries" && (
          <section className="mc-sms-panel">
            <div className="mc-sms-title">
              <span className="mc-sms-icon"><Globe /></span>
              <div>
                <h3>Select a country</h3>
                <p>Choose a country for {otpName(platform)}.</p>
              </div>
            </div>

            <label className="mc-sms-search">
              <Search />
              <input
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search countries..."
              />
            </label>

            {pageCountries.map((item, index) => (
              <button
                className="mc-sms-country-row"
                key={String(otpCountryId(item) || index)}
                onClick={() => chooseCountry(item)}
              >
                <span className="mc-sms-country-flag">{otpFlag(item)}</span>
                <span className="mc-sms-row-copy">
                  <b>{otpCountryName(item)}</b>
                  <small>{otpCountryCode(item)}</small>
                </span>
                <span className="mc-sms-country-price">View prices</span>
                <ChevronRight />
              </button>
            ))}

            {!pageCountries.length && !loading && (
              <p className="mc-sms-empty">No supported countries found.</p>
            )}

            <Pagination page={page} total={filteredCountries.length} onChange={setPage} />
          </section>
        )}

        {step === "listings" && (
          <section className="mc-sms-panel">
            <div className="mc-sms-title mc-sms-listing-heading">
              <PlatformLogo name={otpName(platform)} size={43} />
              <div>
                <h3>{otpName(platform)}</h3>
                <p>
                  {server === "server_1"
                    ? "🇺🇸 United States · Server 1"
                    : `${otpFlag(country)} ${otpCountryName(country)} · Server 2`}
                </p>
              </div>
              <button
                className="mc-sms-refresh"
                onClick={refresh}
                disabled={loading}
                aria-label="Refresh listings"
              >
                <RefreshCw size={17} />
              </button>
            </div>

            {loading && <div className="mc-sms-loading">Checking live prices and availability…</div>}

            {!loading && pagePrices.map((item, index) => {
              const amount = Number(otpPrice(item));
              const valid = Number.isFinite(amount) && amount > 0;
              return (
                <div className="mc-sms-price-row" key={String(listingId(item) || index)}>
                  <span className="mc-sms-row-copy">
                    <b>{item.name || item.service_name || item.service || otpName(platform)}</b>
                    <small>{item.stock ? `${item.stock} available` : "Live listing"}</small>
                  </span>
                  <strong className="mc-sms-price">
                    {valid ? money(amount) : "Unavailable"}
                  </strong>
                  <button
                    className="mc-sms-buy"
                    disabled={!valid}
                    onClick={() => openConfirm(item)}
                  >
                    Buy
                  </button>
                </div>
              );
            })}

            {!loading && !pagePrices.length && (
              <p className="mc-sms-empty">No live numbers are available right now.</p>
            )}

            <Pagination page={page} total={prices.length} onChange={setPage} />
          </section>
        )}

        {confirmItem && (
          <div className="mc-sms-modal-backdrop">
            <section className="mc-sms-confirm">
              <div className="mc-sms-confirm-icon"><Smartphone /></div>
              <h3>Confirm number purchase</h3>
              <p>{otpName(platform)} · {server === "server_1" ? "United States" : otpCountryName(country)}</p>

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
                className="mc-sms-confirm-buy"
                disabled={buying}
                onClick={purchase}
              >
                {buying ? "Processing…" : "Confirm & buy"}
              </button>

              <button
                className="mc-sms-confirm-cancel"
                onClick={() => setConfirmItem(null)}
                disabled={buying}
              >
                Go back
              </button>
            </section>
          </div>
        )}
      </div>
    </InnerPage>
  );
}
