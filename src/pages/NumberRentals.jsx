
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  RefreshCw, Smartphone, Globe2, Clock, ShieldCheck,
  CheckCircle2, AlertCircle, Loader2, ArrowLeft
} from "lucide-react";
import InnerPage from "../components/InnerPage";
import {
  otpCatalog, otpRows, otpName, otpCountryName,
  otpCountryCode, otpCountryId, otpFlag
} from "../lib/otpApi";
import { otpOrderAction, newOtpRequestKey } from "../lib/otpOrders";
import "./NumberRentals.css";

const PAGE_SIZE = 20;
const MONTHS = [1, 2, 3, 4, 5, 6];

const money = n => "₦" + Number(n || 0).toLocaleString("en-NG", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const num = v => {
  const n = Number(String(v ?? "").replace(/,/g, "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

const monthOf = x => Number(String(
  x?.months ?? x?.time ?? x?.duration ?? x?.label ?? x?.name ?? x?.id ?? ""
).match(/\d+/)?.[0] || 0);

const priceOf = x => num(
  x?.selling_price_ngn ?? x?.selling_price ?? x?.price_ngn ??
  x?.price ?? x?.amount_ngn ?? x?.amount ?? x?.cost
);

const areaCode = x => String(
  x?.area_code ?? x?.areaCode ?? x?.code ?? x?.id ?? x?.name ?? ""
);

const rentalId = x => String(
  x?.rental_id ?? x?.ID ?? x?.id ?? x?.country_id ?? x?.code ?? ""
);

const codeOf = x => String(
  x?.country_code ?? x?.iso ?? x?.iso2 ?? x?.short_name ?? x?.code ?? ""
).toUpperCase();

const durationRows = x =>
  Array.isArray(x?.duration_prices) ? x.duration_prices : [];

const durationRow = (x, m) =>
  durationRows(x).find(r => monthOf(r) === m);

const available = r =>
  !!r &&
  priceOf(r) > 0 &&
  r.available !== false &&
  (r.stock == null || Number(r.stock) > 0);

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
        <br/>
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

export default function NumberRentals() {
  const navigate = useNavigate();

  const [server, setServer] = useState("server_1");
  const [step, setStep] = useState("platform");
  const [platforms, setPlatforms] = useState([]);
  const [areas, setAreas] = useState([]);
  const [countries, setCountries] = useState([]);
  const [platform, setPlatform] = useState("");
  const [area, setArea] = useState(null);
  const [country, setCountry] = useState(null);
  const [duration, setDuration] = useState(1);
  const [terms, setTerms] = useState([]);
  const [policyVersion, setPolicyVersion] = useState("");
  const [accepted, setAccepted] = useState([]);
  const [loading, setLoading] = useState(false);
  const [buying, setBuying] = useState(false);
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const selected = server === "server_1" ? area : country;
  const selectedDuration = durationRow(selected, duration);
  const required = terms.filter(t => t.required !== false);
  const allAccepted =
    required.length > 0 && required.every(t => accepted.includes(t.id));

  const visiblePlatforms = useMemo(() =>
    platforms.filter(x =>
      otpName(x).toLowerCase().includes(search.toLowerCase())
    ), [platforms, search]
  );

  const visibleAreas = useMemo(() =>
    areas.filter(x =>
      otpName(x).toLowerCase().includes(search.toLowerCase())
    ), [areas, search]
  );

  const visibleCountries = useMemo(() =>
    countries.filter(x =>
      otpCountryName(x).toLowerCase().includes(search.toLowerCase())
    ), [countries, search]
  );

  const visibleListings =
    step === "platform"
      ? visiblePlatforms
      : step === "areas"
      ? visibleAreas
      : visibleCountries;

  async function loadTerms() {
    try {
      const d = await otpOrderAction("rental_terms");
      setTerms(Array.isArray(d.regulations) ? d.regulations : []);
      setPolicyVersion(d.policy_version || "");
    } catch {
      setTerms([]);
      setPolicyVersion("");
    }
  }

  async function loadServer(key) {
    setLoading(true);
    setNotice("");
    setSearch("");
    setPage(1);
    setAccepted([]);

    try {
      const d = await otpCatalog(key, "number-rentals");

      if (key === "server_1") {
        setPlatforms(otpRows(d.apps || d.services));
        setAreas([]);
        setStep("platform");
      } else {
        setCountries(otpRows(d.countries || d.areas));
        setStep("country");

        if (d.fx_rate_configured === false) {
          setNotice(
            "International rental pricing is not configured. Please contact support."
          );
        }
      }
    } catch (e) {
      setNotice(e.message || "Could not load live rental listings.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTerms();
  }, []);

  useEffect(() => {
    loadServer(server);
  }, [server]);

  async function choosePlatform(item) {
    const name = otpName(item);

    setPlatform(name);
    setArea(null);
    setDuration(1);
    setStep("areas");
    setLoading(true);
    setNotice("");
    setSearch("");
    setPage(1);

    try {
      const d = await otpCatalog("server_1", "number-rentals", {
        app_name: name,
        platform_key: String(
          item?.serviceName ||
          item?.service_name ||
          item?.id ||
          name
        )
      });

      setAreas(otpRows(d.areas));

      if (!otpRows(d.areas).length) {
        setNotice(
          (d.catalog_warnings || []).join(" ") ||
          "No live rental areas or prices were returned."
        );
      }
    } catch (e) {
      setNotice(
        e.message || "Could not load this platform's live rental prices."
      );
    } finally {
      setLoading(false);
    }
  }

  function chooseArea(item) {
    setArea(item);
    setDuration(1);
    setAccepted([]);
    setPage(1);
    setStep("duration");
  }

  function chooseCountry(item) {
    if (!rentalId(item)) {
      setNotice("This country has no valid rental ID.");
      return;
    }

    if (
      ["US", "USA"].includes(codeOf(item)) ||
      /united states/i.test(otpCountryName(item))
    ) {
      setNotice("Choose Server 1 for United States rentals.");
      return;
    }

    setCountry(item);
    setDuration(1);
    setAccepted([]);
    setPage(1);
    setStep("duration");
  }

  function toggleTerm(id, checked) {
    setAccepted(old =>
      checked
        ? [...new Set([...old, id])]
        : old.filter(x => x !== id)
    );
  }

  async function buy() {
    if (buying) return;

    if (!selected || !available(selectedDuration)) {
      setNotice("Choose a duration with a live price and available stock.");
      return;
    }

    if (!policyVersion || !required.length || !allAccepted) {
      setNotice("Read and accept all required rental terms before purchasing.");
      return;
    }

    const common = {
      service_type: "number-rentals",
      request_key: newOtpRequestKey(),
      duration_months: duration,
      terms_accepted: true,
      policy_version: policyVersion,
      accepted_policy_ids: required.map(t => t.id)
    };

    const payload = server === "server_1"
      ? {
          ...common,
          server_key: "server_1",
          app_name: platform,
          service_name: platform,
          area_code: areaCode(area)
        }
      : {
          ...common,
          server_key: "server_2",
          rental_id: rentalId(country),
          country_id: rentalId(country),
          country_code: codeOf(country),
          country_name: otpCountryName(country)
        };

    setBuying(true);
    setNotice("");

    try {
      const d = await otpOrderAction("purchase", payload);

      if (!d.order_id) {
        throw new Error(
          d.message || "The rental could not be confirmed."
        );
      }

      navigate(
        `/dashboard/otp-chat/${encodeURIComponent(d.order_id)}`
      );
    } catch (e) {
      setNotice(e.message || "Purchase could not be completed.");
    } finally {
      setBuying(false);
    }
  }

  function back() {
    setNotice("");
    setAccepted([]);
    setSearch("");
    setPage(1);

    if (step === "duration") {
      setStep(server === "server_1" ? "areas" : "country");
    } else if (step === "areas") {
      setStep("platform");
    }
  }

  return (
    <InnerPage
      title="Number Rentals"
      desc="Choose a platform or country, then select a live rental duration."
    >
      <div className="nr-page">
        {notice && (
          <div className="nr-notice nr-notice-error">
            <AlertCircle size={17}/>
            {notice}
          </div>
        )}

        <section className="nr-panel">
          <div className="nr-heading">
            <div>
              <h3>Choose rental server</h3>
              <p>United States or international numbers.</p>
            </div>

            <button
              className="nr-refresh"
              onClick={() => loadServer(server)}
              disabled={loading}
            >
              <RefreshCw size={15}/> Refresh
            </button>
          </div>

          <div className="nr-server-grid">
            {["server_1", "server_2"].map((s, i) => (
              <button
                key={s}
                className={`nr-server-card ${server === s ? "selected" : ""}`}
                onClick={() => {
                  if (server !== s) setServer(s);
                }}
              >
                <span className="nr-server-icon">
                  {i ? <Globe2/> : "🇺🇸"}
                </span>

                <span className="nr-server-copy">
                  <b>SERVER {i + 1}</b>
                  <small>
                    {i
                      ? "Supported countries worldwide"
                      : "United States only"}
                  </small>
                </span>

                {server === s && <CheckCircle2 size={19}/>}
              </button>
            ))}
          </div>
        </section>

        {step !== "platform" && (
          <button className="nr-back" onClick={back}>
            <ArrowLeft size={16}/> Back
          </button>
        )}

        {(step === "platform" || step === "areas" || step === "country") && (
          <section className="nr-panel">
            <div className="nr-panel-title">
              <span className="nr-icon"><Smartphone/></span>

              <div>
                <h3>
                  {step === "platform"
                    ? "Select platform"
                    : step === "areas"
                    ? "Live rental areas"
                    : "Select country"}
                </h3>

                <p>
                  {step === "areas"
                    ? `United States · ${platform}`
                    : "Live supported listings"}
                </p>
              </div>
            </div>

            <label className="nr-search-wrap">
              <span>⌕</span>
              <input
                value={search}
                onChange={e => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search..."
              />
            </label>

            {loading ? (
              <div className="nr-loading">
                <Loader2/> Loading live listings...
              </div>
            ) : (
              <div className="nr-list">
                {visibleListings
                  .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                  .map((x, i) => {
                    const areaPrice =
                      priceOf(x) || priceOf(durationRow(x, 1));

                    const name =
                      step === "country"
                        ? otpCountryName(x)
                        : otpName(x);

                    return (
                      <button
                        key={String(
                          x.id || x.ID || x.area_code || name || i
                        )}
                        className="nr-list-row"
                        onClick={() =>
                          step === "platform"
                            ? choosePlatform(x)
                            : step === "areas"
                            ? chooseArea(x)
                            : chooseCountry(x)
                        }
                      >
                        <span className="nr-row-icon">
                          {step === "country"
                            ? otpFlag(x)
                            : <Smartphone size={17}/>}
                        </span>

                        <span className="nr-row-main">
                          <b>{name}</b>
                          <small>
                            {step === "areas"
                              ? `United States · ${platform}`
                              : step === "country"
                              ? codeOf(x)
                              : "View live rental areas"}
                          </small>
                        </span>

                        <strong>
                          {step === "areas" && areaPrice > 0
                            ? `${money(areaPrice)} / month`
                            : "View →"}
                        </strong>
                      </button>
                    );
                  })}
              </div>
            )}

            <PageNav
              page={page}
              total={visibleListings.length}
              onChange={setPage}
            />
          </section>
        )}

        {step === "duration" && selected && (
          <>
            <section className="nr-panel">
              <div className="nr-panel-title">
                <span className="nr-icon"><Clock/></span>

                <div>
                  <h3>Choose rental duration</h3>
                  <p>
                    {server === "server_1"
                      ? `🇺🇸 ${platform} · ${otpName(area)}`
                      : `${otpFlag(country)} ${otpCountryName(country)}`}
                  </p>
                </div>
              </div>

              <div className="nr-duration-grid">
                {MONTHS.map(m => {
                  const row = durationRow(selected, m);
                  const ok = available(row);

                  return (
                    <button
                      key={m}
                      disabled={!ok}
                      className={`nr-duration-card ${
                        duration === m && ok ? "selected" : ""
                      }`}
                      onClick={() => {
                        setDuration(m);
                        setAccepted([]);
                      }}
                    >
                      <span className="nr-duration-name">
                        {m} {m === 1 ? "Month" : "Months"}
                      </span>

                      <b>
                        {ok ? money(priceOf(row)) : "Unavailable"}
                      </b>

                      {row?.derived && (
                        <small>
                          Estimated from live monthly price
                        </small>
                      )}

                      {row?.stock != null && (
                        <small>{Number(row.stock)} available</small>
                      )}
                    </button>
                  );
                })}
              </div>

              <p className="nr-muted nr-small">
                Prices are checked again by the backend before your wallet is charged.
              </p>
            </section>

            <section className="nr-panel nr-terms-panel">
              <div className="nr-panel-title">
                <span className="nr-icon"><ShieldCheck/></span>

                <div>
                  <h3>Rental regulations and terms</h3>
                  <p>Read and accept each required item.</p>
                </div>
              </div>

              {!terms.length || !policyVersion ? (
                <div className="nr-empty nr-empty-error">
                  Rental terms could not be loaded. Refresh and try again.
                </div>
              ) : (
                <div className="nr-terms-list">
                  {terms.map((t, i) => (
                    <label key={t.id} className="nr-term-row">
                      <input
                        type="checkbox"
                        checked={accepted.includes(t.id)}
                        onChange={e =>
                          toggleTerm(t.id, e.target.checked)
                        }
                      />

                      <span>
                        <b>{i + 1}.</b> {t.text}
                      </span>
                    </label>
                  ))}
                </div>
              )}

              <button
                className="nr-buy-button"
                disabled={
                  buying ||
                  !available(selectedDuration) ||
                  !allAccepted
                }
                onClick={buy}
              >
                {buying ? (
                  <><Loader2/> Processing...</>
                ) : (
                  <><ShieldCheck/> Accept terms & Rent Now</>
                )}
              </button>
            </section>
          </>
        )}
      </div>
    </InnerPage>
  );
}
