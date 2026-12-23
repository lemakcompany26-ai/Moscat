
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  RefreshCw, Search, ChevronRight, Smartphone, Globe, Wallet
} from "lucide-react";
import InnerPage from "../components/InnerPage";
import PlatformLogo from "../components/PlatformLogo";
import {
  otpCatalog, otpRows, otpName, otpId, otpCountryName,
  otpCountryCode, otpCountryId, otpFlag, otpPrice
} from "../lib/otpApi";
import { otpOrderAction, newOtpRequestKey } from "../lib/otpOrders";
import { supabase } from "../lib/supabase";
import "./SmsOtp.css";

const PAGE_SIZE = 20;

const money = n => "₦" + Number(n || 0).toLocaleString("en-NG", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const listingId = x =>
  x?.pool ?? x?.pool_id ?? x?.listing_id ??
  x?.provider_listing_id ?? x?.id ?? null;

function PageNav({ page, total, onChange }) {
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages <= 1) return null;

  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      marginTop: 18,
      paddingTop: 15,
      borderTop: "1px solid rgba(255,255,255,.12)"
    }}>
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        style={{
          padding: "11px 14px",
          borderRadius: 10,
          border: 0,
          background: "#33205f",
          color: "#fff",
          opacity: page <= 1 ? .4 : 1
        }}
      >
        ← Previous
      </button>

      <small style={{ textAlign: "center", opacity: .8 }}>
        Page {page} of {pages}
        <br />
        {total} listings
      </small>

      <button
        type="button"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
        style={{
          padding: "11px 14px",
          borderRadius: 10,
          border: 0,
          background: "#6d3bd1",
          color: "#fff",
          opacity: page >= pages ? .4 : 1
        }}
      >
        Next →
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

  const visibleServices = useMemo(() =>
    services.filter(x =>
      otpName(x).toLowerCase().includes(search.toLowerCase())
    ), [services, search]
  );

  const visibleCountries = useMemo(() =>
    countries.filter(x =>
      `${otpCountryName(x)} ${otpCountryCode(x)}`
        .toLowerCase().includes(search.toLowerCase())
    ), [countries, search]
  );

  async function chooseServer(key) {
    setServer(key);
    setStep("platforms");
    setServices([]);
    setCountries([]);
    setPrices([]);
    setCountry(null);
    setPlatform(null);
    setSearch("");
    setPage(1);
    setNotice("");
    setLoading(true);

    try {
      const d = await otpCatalog(key, "sms-otp");
      setServices(otpRows(d.services));

      setCountries(otpRows(d.countries).filter(x =>
        otpCountryCode(x) !== "US" &&
        !/united states/i.test(otpCountryName(x))
      ));

      if (!otpRows(d.services).length) {
        setNotice("No live platforms were returned.");
      }
    } catch (e) {
      setNotice(e.message || "Could not load live platforms.");
    } finally {
      setLoading(false);
    }
  }

  async function choosePlatform(item) {
    setPlatform(item);
    setPrices([]);
    setCountry(null);
    setSearch("");
    setPage(1);
    setNotice("");

    if (server === "server_2") {
      setStep("countries");
      return;
    }

    setStep("listings");
    setLoading(true);

    try {
      const d = await otpCatalog("server_1", "sms-otp", {
        platform_key: String(otpId(item))
      });

      setPrices(otpRows(d.prices));

      if (!otpRows(d.prices).length) {
        setNotice("No live prices or available numbers were returned for this platform.");
      }
    } catch (e) {
      setNotice(e.message || "Could not load live prices.");
    } finally {
      setLoading(false);
    }
  }

  async function chooseCountry(item) {
    setCountry(item);
    setPrices([]);
    setStep("listings");
    setSearch("");
    setPage(1);
    setNotice("");
    setLoading(true);

    try {
      const d = await otpCatalog("server_2", "sms-otp", {
        platform_key: String(otpId(platform)),
        country_id: String(otpCountryId(item)),
        country_code: otpCountryCode(item)
      });

      setPrices(otpRows(d.prices));

      if (!otpRows(d.prices).length) {
        setNotice("No live prices or available numbers were returned for this selection.");
      }
    } catch (e) {
      setNotice(e.message || "Could not load live prices.");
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
      setPrices(otpRows(d.prices));
      setPage(1);

      if (!otpRows(d.prices).length) {
        setNotice("No live prices are available right now.");
      }
    } catch (e) {
      setNotice(e.message || "Refresh failed.");
    } finally {
      setLoading(false);
    }
  }

  async function buy() {
    if (!confirmItem || buying) return;

    const amount = Number(otpPrice(confirmItem));

    if (!Number.isFinite(amount) || amount <= 0) {
      setNotice("This listing has no valid live price. Refresh it.");
      return;
    }

    if (balance !== null && balance < amount) {
      setNotice("Your wallet balance is insufficient. Please fund your wallet.");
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
        session_minutes: 10
      };

      const id = listingId(confirmItem);
      if (id != null) payload.pool = String(id);

      const d = await otpOrderAction("purchase", payload);

      setConfirmItem(null);
      await loadWallet();

      if (!d.order_id) {
        throw new Error(d.message || "The order could not be confirmed.");
      }

      navigate(`/dashboard/otp-chat/${encodeURIComponent(d.order_id)}`);
    } catch (e) {
      setNotice(e.message || "Purchase failed.");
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
    } else {
      setStep("server");
    }
  }

  return (
    <InnerPage
      title="SMS OTP"
      desc="Choose a platform and receive your verification code."
    >
      <div className="mc-sms-page">
        <div className="mc-sms-top">
          <button
            className="mc-sms-back"
            onClick={() => navigate("/dashboard/otp-orders")}
          >
            <Smartphone size={17}/> MY ORDERS
          </button>

          <div className="mc-sms-wallet">
            <Wallet size={16}/>
            <span>{balance == null ? "Wallet" : money(balance)}</span>
            <button onClick={() => navigate("/dashboard/wallet")}>
              Add funds
            </button>
          </div>
        </div>

        {notice && (
          <div className="mc-sms-notice" role="status">
            {notice}
          </div>
        )}

        {step !== "server" && (
          <button className="mc-sms-backlink" onClick={back}>
            ← Back
          </button>
        )}

        {step === "server" && (
          <section className="mc-sms-panel">
            <div className="mc-sms-title">
              <span className="mc-sms-icon"><Globe/></span>
              <div>
                <h3>Choose your server</h3>
                <p>Select where you want your SMS code.</p>
              </div>
            </div>

            <div className="mc-sms-server-grid">
              {["server_1", "server_2"].map((s, i) => (
                <button key={s} onClick={() => chooseServer(s)} disabled={loading}>
                  <span className="mc-sms-server-flag">
                    {i ? "🌍" : "🇺🇸"}
                  </span>
                  <span className="mc-sms-server-copy">
                    <b>Server {i + 1}</b>
                    <small>
                      {i ? "International countries" : "United States only"}
                    </small>
                  </span>
                  <ChevronRight/>
                </button>
              ))}
            </div>
          </section>
        )}

        {step === "platforms" && (
          <section className="mc-sms-panel">
            <div className="mc-sms-title">
              <span className="mc-sms-icon"><Smartphone/></span>
              <div>
                <h3>Select a platform</h3>
                <p>Live supported platforms.</p>
              </div>
            </div>

            <label className="mc-sms-search">
              <Search/>
              <input
                value={search}
                onChange={e => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search platforms..."
              />
            </label>

            {loading ? (
              <div className="mc-sms-loading">Loading live platforms...</div>
            ) : (
              <div className="mc-sms-list">
                {visibleServices
                  .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                  .map((x, i) => (
                    <button
                      className="mc-sms-list-row"
                      key={String(otpId(x) || i)}
                      onClick={() => choosePlatform(x)}
                    >
                      <PlatformLogo name={otpName(x)} size={43}/>
                      <span className="mc-sms-row-copy">
                        <b>{otpName(x)}</b>
                        <small>VIEW LIVE NUMBERS</small>
                      </span>
                      <ChevronRight/>
                    </button>
                  ))}
              </div>
            )}

            <PageNav
              page={page}
              total={visibleServices.length}
              onChange={setPage}
            />
          </section>
        )}

        {step === "countries" && (
          <section className="mc-sms-panel">
            <div className="mc-sms-title">
              <span className="mc-sms-icon"><Globe/></span>
              <div>
                <h3>Select a country</h3>
                <p>{otpName(platform)}</p>
              </div>
            </div>

            <label className="mc-sms-search">
              <Search/>
              <input
                value={search}
                onChange={e => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search countries..."
              />
            </label>

            {loading ? (
              <div className="mc-sms-loading">Loading countries...</div>
            ) : (
              visibleCountries
                .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                .map((x, i) => (
                  <button
                    className="mc-sms-country-row"
                    key={String(otpCountryId(x) || i)}
                    onClick={() => chooseCountry(x)}
                  >
                    <span className="mc-sms-country-flag">{otpFlag(x)}</span>
                    <span className="mc-sms-row-copy">
                      <b>{otpCountryName(x)}</b>
                      <small>{otpCountryCode(x)}</small>
                    </span>
                    <span className="mc-sms-country-price">View prices</span>
                    <ChevronRight/>
                  </button>
                ))
            )}

            <PageNav
              page={page}
              total={visibleCountries.length}
              onChange={setPage}
            />
          </section>
        )}

        {step === "listings" && (
          <section className="mc-sms-panel">
            <div className="mc-sms-title mc-sms-listing-heading">
              <PlatformLogo name={otpName(platform)} size={43}/>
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
              >
                <RefreshCw size={17}/>
              </button>
            </div>

            {loading && (
              <div className="mc-sms-loading">
                Checking live prices and availability...
              </div>
            )}

            {!loading && prices
              .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
              .map((x, i) => {
                const amount = Number(otpPrice(x));
                const ok = Number.isFinite(amount) && amount > 0;

                return (
                  <div
                    className="mc-sms-price-row"
                    key={String(listingId(x) || i)}
                  >
                    <span className="mc-sms-row-copy">
                      <b>
                        {x.name || x.service_name || x.service || otpName(platform)}
                      </b>
                      <small>
                        {x.quantity ?? x.stock
                          ? `${x.quantity ?? x.stock} available`
                          : "Live listing"}
                      </small>
                    </span>

                    <strong className="mc-sms-price">
                      {ok ? money(amount) : "Unavailable"}
                    </strong>

                    <button
                      className="mc-sms-buy"
                      disabled={!ok}
                      onClick={() => setConfirmItem(x)}
                    >
                      Buy
                    </button>
                  </div>
                );
              })}

            {!loading && !prices.length && (
              <p className="mc-sms-empty">
                No live listings were returned.
              </p>
            )}

            {!loading && (
              <PageNav
                page={page}
                total={prices.length}
                onChange={setPage}
              />
            )}
          </section>
        )}

        {confirmItem && (
          <div className="mc-sms-modal-backdrop">
            <section className="mc-sms-confirm">
              <div className="mc-sms-confirm-icon">
                <Smartphone/>
              </div>

              <h3>Confirm number purchase</h3>

              <p>
                {otpName(platform)} ·{" "}
                {server === "server_1"
                  ? "United States"
                  : otpCountryName(country)}
              </p>

              <div className="mc-sms-confirm-total">
                <span>Total</span>
                <b>{money(otpPrice(confirmItem))}</b>
              </div>

              {balance != null && (
                <div className="mc-sms-confirm-balance">
                  <span>Wallet balance</span>
                  <b>{money(balance)}</b>
                </div>
              )}

              <button
                className="mc-sms-confirm-buy"
                disabled={buying}
                onClick={buy}
              >
                {buying ? "Processing..." : "Confirm & buy"}
              </button>

              <button
                className="mc-sms-confirm-cancel"
                disabled={buying}
                onClick={() => setConfirmItem(null)}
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
