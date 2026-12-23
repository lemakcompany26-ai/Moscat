import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  Clock,
  Smartphone,
  ShieldCheck,
  Globe2,
  Loader2,
  ChevronLeft,
  ChevronRight,
  FileText,
  AlertCircle
} from "lucide-react";

import InnerPage from "../components/InnerPage";
import {
  otpCatalog,
  otpRows,
  otpName,
  otpCountryName,
  otpCountryCode,
  otpFlag,
  otpCountryId
} from "../lib/otpApi";
import {
  otpOrderAction,
  newOtpRequestKey
} from "../lib/otpOrders";

import "./NumberRentals.css";

const PAGE_SIZE = 15;
const DURATIONS = [1, 2, 3, 4, 5, 6];

const money = value =>
  "₦" + Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const numberValue = value => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  const parsed = Number(
    String(value ?? "")
      .replace(/,/g, "")
      .replace(/[^0-9.-]/g, "")
  );

  return Number.isFinite(parsed) ? parsed : 0;
};

const getMonths = item => {
  const value =
    item?.months ??
    item?.time ??
    item?.duration ??
    item?.id ??
    item?.name ??
    item?.label;

  return Number(String(value ?? "").match(/\d+/)?.[0] || 0);
};

const getPrice = item => {
  if (!item) return 0;

  return numberValue(
    item.selling_price_ngn ??
    item.selling_price ??
    item.price_ngn ??
    item.price ??
    item.amount
  );
};

const getAreaCode = item => {
  const value =
    item?.area_code ??
    item?.areaCode ??
    item?.code ??
    item?.id ??
    item?.name;

  return value === undefined || value === null ? "" : String(value);
};

const getCountryId = item => {
  const value =
    item?.rental_id ??
    item?.ID ??
    item?.id ??
    item?.country_id ??
    item?.code;

  return value === undefined || value === null ? "" : String(value);
};

const getCountryCode = item =>
  String(
    item?.country_code ??
    item?.iso ??
    item?.iso2 ??
    item?.short_name ??
    item?.code ??
    ""
  ).toUpperCase();

const getDurationRows = item =>
  Array.isArray(item?.duration_prices)
    ? item.duration_prices
    : [];

const getDurationRow = (item, months) =>
  getDurationRows(item).find(
    row => getMonths(row) === Number(months)
  );

const durationAvailable = row => {
  if (!row || getPrice(row) <= 0) return false;
  if (row.available === false) return false;

  if (
    row.stock !== undefined &&
    Number(row.stock) <= 0
  ) {
    return false;
  }

  return true;
};

const getErrorMessage = error => {
  const message = String(error?.message || "");

  if (
    message.toLowerCase().includes("insufficient") ||
    message.toLowerCase().includes("wallet balance")
  ) {
    return "Your wallet balance is insufficient. Please fund your wallet and try again.";
  }

  if (
    message.includes("429") ||
    message.toLowerCase().includes("too many requests")
  ) {
    return "The service is temporarily busy. Please wait a moment and refresh.";
  }

  return message || "Something went wrong. Please try again.";
};

function Pagination({ page, total, onChange }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  if (pages <= 1) return null;

  return (
    <div className="nr-pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(Math.max(1, page - 1))}
      >
        <ChevronLeft size={15} />
        Previous
      </button>

      <span>
        Page <b>{page}</b> of <b>{pages}</b>
        <small>{total} items</small>
      </span>

      <button
        type="button"
        disabled={page >= pages}
        onClick={() => onChange(Math.min(pages, page + 1))}
      >
        Next
        <ChevronRight size={15} />
      </button>
    </div>
  );
}

export default function NumberRentals() {
  const navigate = useNavigate();

  const [server, setServer] = useState("server_1");
  const [step, setStep] = useState("platform");

  const [platforms, setPlatforms] = useState([]);
  const [countries, setCountries] = useState([]);
  const [areas, setAreas] = useState([]);

  const [platform, setPlatform] = useState("");
  const [selectedArea, setSelectedArea] = useState(null);
  const [country, setCountry] = useState(null);

  const [duration, setDuration] = useState(1);

  const [terms, setTerms] = useState([]);
  const [policyVersion, setPolicyVersion] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState([]);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [buying, setBuying] = useState(false);
  const [termsLoading, setTermsLoading] = useState(true);

  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("info");

  const notify = (message, type = "info") => {
    setNotice(message || "");
    setNoticeType(type);
  };

  const selectedRental =
    server === "server_1" ? selectedArea : country;

  const selectedDuration = getDurationRow(
    selectedRental,
    duration
  );

  const selectedPrice = getPrice(selectedDuration);

  const requiredTerms = useMemo(
    () => terms.filter(item => item.required !== false),
    [terms]
  );

  const allTermsAccepted =
    requiredTerms.length > 0 &&
    requiredTerms.every(item =>
      acceptedTerms.includes(item.id)
    );

  const visiblePlatforms = useMemo(
    () =>
      platforms.filter(item =>
        otpName(item)
          .toLowerCase()
          .includes(search.trim().toLowerCase())
      ),
    [platforms, search]
  );

  const visibleCountries = useMemo(
    () =>
      countries.filter(item =>
        otpCountryName(item)
          .toLowerCase()
          .includes(search.trim().toLowerCase())
      ),
    [countries, search]
  );

  const visibleAreas = useMemo(
    () =>
      areas.filter(item =>
        otpName(item)
          .toLowerCase()
          .includes(search.trim().toLowerCase())
      ),
    [areas, search]
  );

  const currentRows =
    server === "server_2"
      ? visibleCountries
      : step === "platform"
        ? visiblePlatforms
        : visibleAreas;

  const pageRows = currentRows.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  const loadRentalTerms = useCallback(async () => {
    setTermsLoading(true);

    try {
      const result = await otpOrderAction("rental_terms");

      const rows = Array.isArray(result.regulations)
        ? result.regulations
        : [];

      setTerms(rows);
      setPolicyVersion(result.policy_version || "");
      setAcceptedTerms([]);

      if (!rows.length || !result.policy_version) {
        notify(
          "The current rental terms could not be loaded. Please refresh before purchasing.",
          "error"
        );
      }
    } catch (error) {
      setTerms([]);
      setPolicyVersion("");
      notify(getErrorMessage(error), "error");
    } finally {
      setTermsLoading(false);
    }
  }, []);

  const loadServer1 = useCallback(async () => {
    setLoading(true);
    notify("");

    setPlatforms([]);
    setAreas([]);
    setSelectedArea(null);

    try {
      const result = await otpCatalog(
        "server_1",
        "number-rentals"
      );

      const rows = otpRows(
        result.apps ||
        result.services ||
        result.platforms
      );

      setPlatforms(rows);

      if (!rows.length) {
        notify(
          result.catalog_warnings?.join(" ") ||
          "No United States rental platforms are available right now.",
          "error"
        );
      }
    } catch (error) {
      notify(getErrorMessage(error), "error");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadServer2 = useCallback(async () => {
    setLoading(true);
    notify("");

    setCountries([]);
    setCountry(null);

    try {
      const result = await otpCatalog(
        "server_2",
        "number-rentals"
      );

      const rows = otpRows(
        result.countries || result.areas
      );

      setCountries(rows);

      if (result.fx_rate_configured === false) {
        notify(
          "International rental pricing is not configured yet. Please contact support.",
          "error"
        );
      } else if (!rows.length) {
        notify(
          result.message ||
          "No international rental countries are available right now.",
          "error"
        );
      }
    } catch (error) {
      notify(getErrorMessage(error), "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRentalTerms();
  }, [loadRentalTerms]);

  useEffect(() => {
    setSearch("");
    setPage(1);
    setSelectedArea(null);
    setCountry(null);
    setAreas([]);
    setAcceptedTerms([]);

    if (server === "server_1") {
      setStep("platform");
      loadServer1();
    } else {
      setStep("country");
      loadServer2();
    }
  }, [server, loadServer1, loadServer2]);

  async function choosePlatform(item) {
    const name = otpName(item);

    if (!name || name === "Service") {
      notify("This platform is not valid. Please choose another.", "error");
      return;
    }

    setPlatform(name);
    setSelectedArea(null);
    setAreas([]);
    setDuration(1);
    setAcceptedTerms([]);
    setSearch("");
    setPage(1);
    setStep("areas");

    setLoading(true);
    notify("");

    try {
      const result = await otpCatalog(
        "server_1",
        "number-rentals",
        { app_name: name }
      );

      const rows = otpRows(result.areas);

      setAreas(rows);

      if (!rows.length) {
        notify(
          result.catalog_warnings?.join(" ") ||
          "No rental areas or prices are available for this platform.",
          "error"
        );
      }
    } catch (error) {
      notify(getErrorMessage(error), "error");
    } finally {
      setLoading(false);
    }
  }

  function chooseCountry(item) {
    const id = getCountryId(item);

    if (!id) {
      notify(
        "This country does not have a valid rental ID. Please select another country.",
        "error"
      );
      return;
    }

    setCountry(item);
    setSelectedArea(null);
    setDuration(1);
    setAcceptedTerms([]);
    setSearch("");
    setPage(1);
    setStep("duration");
    notify("");
  }

  function chooseArea(item) {
    const code = getAreaCode(item);

    if (!code) {
      notify(
        "This rental area does not have a valid area code.",
        "error"
      );
      return;
    }

    setSelectedArea(item);
    setDuration(1);
    setAcceptedTerms([]);
    setStep("duration");
    notify("");
  }

  function toggleTerm(id, checked) {
    setAcceptedTerms(current => {
      if (checked) {
        return current.includes(id)
          ? current
          : [...current, id];
      }

      return current.filter(value => value !== id);
    });
  }

  async function refresh() {
    if (loading || buying) return;

    setSearch("");
    setPage(1);
    notify("");

    if (server === "server_2") {
      await loadServer2();
      return;
    }

    if (step === "areas" && platform) {
      setLoading(true);
      setAreas([]);
      setSelectedArea(null);

      try {
        const result = await otpCatalog(
          "server_1",
          "number-rentals",
          { app_name: platform }
        );

        const rows = otpRows(result.areas);
        setAreas(rows);

        if (!rows.length) {
          notify(
            result.catalog_warnings?.join(" ") ||
            "No rental areas are currently available.",
            "error"
          );
        }
      } catch (error) {
        notify(getErrorMessage(error), "error");
      } finally {
        setLoading(false);
      }

      return;
    }

    await loadServer1();
  }

  function goBack() {
    notify("");
    setAcceptedTerms([]);

    if (step === "duration") {
      if (server === "server_1") {
        setSelectedArea(null);
        setStep("areas");
      } else {
        setCountry(null);
        setStep("country");
      }
      return;
    }

    if (server === "server_1" && step === "areas") {
      setSelectedArea(null);
      setStep("platform");
      return;
    }

    if (server === "server_2") {
      setStep("country");
    }
  }

  async function purchaseRental() {
    if (buying) return;

    if (!selectedRental) {
      notify("Choose a rental country or area first.", "error");
      return;
    }

    if (!selectedDuration || selectedPrice <= 0) {
      notify(
        "This rental duration has no valid selling price. Refresh the listings.",
        "error"
      );
      return;
    }

    if (!policyVersion || !requiredTerms.length) {
      notify(
        "The current rental terms are not available. Please refresh the page.",
        "error"
      );
      return;
    }

    if (!allTermsAccepted) {
      notify(
        "Please accept every required rental term before continuing.",
        "error"
      );
      return;
    }

    const acceptedPolicyIds = requiredTerms.map(item => item.id);

    const commonPayload = {
      service_type: "number-rentals",
      request_key: newOtpRequestKey(),
      duration_months: Number(duration),
      terms_accepted: true,
      policy_version: policyVersion,
      accepted_policy_ids: acceptedPolicyIds
    };

    let payload;

    if (server === "server_1") {
      const areaCode = getAreaCode(selectedArea);

      if (!platform || !areaCode) {
        notify(
          "The selected platform or rental area is missing required information.",
          "error"
        );
        return;
      }

      payload = {
        ...commonPayload,
        server_key: "server_1",
        app_name: platform,
        service_name: platform,
        area_code: areaCode
      };
    } else {
      const rentalId = getCountryId(country);
      const countryCode = getCountryCode(country);

      if (!rentalId) {
        notify(
          "The selected country does not have a valid rental ID.",
          "error"
        );
        return;
      }

      if (
        countryCode === "US" ||
        countryCode === "USA" ||
        /^united states( of america)?$/i.test(otpCountryName(country))
      ) {
        notify(
          "United States rentals must be selected from Server 1.",
          "error"
        );
        return;
      }

      payload = {
        ...commonPayload,
        server_key: "server_2",
        rental_id: rentalId,
        country_id: rentalId,
        country_code: countryCode,
        country_name: otpCountryName(country)
      };
    }

    setBuying(true);
    notify("");

    try {
      const result = await otpOrderAction("purchase", payload);

      if (!result.order_id) {
        notify(
          result.message ||
          "The rental could not be confirmed. Check your OTP Orders before trying again.",
          "error"
        );
        return;
      }

      navigate("/dashboard/otp-orders", {
        state: {
          orderId: result.order_id,
          openChat: true
        }
      });
    } catch (error) {
      notify(getErrorMessage(error), "error");
    } finally {
      setBuying(false);
    }
  }

  const serverTitle =
    server === "server_1"
      ? "United States"
      : "International countries";

  return (
    <InnerPage
      title="Number Rentals"
      desc="Rent a number for 1 to 6 months with live availability and clear Naira pricing."
    >
      <div className="nr-page">

        {notice && (
          <div
            className={`nr-notice ${noticeType === "error" ? "nr-notice-error" : ""}`}
            role="status"
          >
            {noticeType === "error" ? (
              <AlertCircle size={17} />
            ) : (
              <CheckCircle2 size={17} />
            )}
            <span>{notice}</span>
          </div>
        )}

        {/* SERVER SELECTOR */}
        <section className="nr-panel">
          <div className="nr-heading">
            <div>
              <h3>Choose rental server</h3>
              <p>Select the region where you want to rent a number.</p>
            </div>
            <button
              type="button"
              className="nr-refresh"
              onClick={refresh}
              disabled={loading || buying}
            >
              <RefreshCw size={15} />
              Refresh
            </button>
          </div>

          <div className="nr-server-grid">
            <button
              type="button"
              className={`nr-server-card ${server === "server_1" ? "selected" : ""}`}
              onClick={() => {
                if (server !== "server_1") setServer("server_1");
              }}
            >
              <span className="nr-server-icon">🇺🇸</span>
              <span className="nr-server-copy">
                <b>SERVER 1</b>
                <small>United States only</small>
              </span>
              {server === "server_1" && (
                <CheckCircle2 size={19} />
              )}
            </button>

            <button
              type="button"
              className={`nr-server-card ${server === "server_2" ? "selected" : ""}`}
              onClick={() => {
                if (server !== "server_2") setServer("server_2");
              }}
            >
              <span className="nr-server-icon">
                <Globe2 size={23} />
              </span>
              <span className="nr-server-copy">
                <b>SERVER 2</b>
                <small>Supported countries worldwide</small>
              </span>
              {server === "server_2" && (
                <CheckCircle2 size={19} />
              )}
            </button>
          </div>
        </section>

        {/* SERVER 1 PLATFORM LIST */}
        {server === "server_1" && step === "platform" && (
          <section className="nr-panel">
            <div className="nr-panel-title">
              <span className="nr-icon">
                <Smartphone size={19} />
              </span>
              <div>
                <h3>Select platform</h3>
                <p>United States rental platforms.</p>
              </div>
            </div>

            <label className="nr-search-wrap">
              <span>⌕</span>
              <input
                value={search}
                onChange={event => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search platforms..."
              />
            </label>

            {loading ? (
              <div className="nr-loading">
                <Loader2 size={23} />
                Loading available platforms...
              </div>
            ) : (
              <div className="nr-list">
                {pageRows.map((item, index) => (
                  <button
                    type="button"
                    className="nr-list-row"
                    key={
                      item.id ||
                      item.service_id ||
                      otpName(item) ||
                      index
                    }
                    onClick={() => choosePlatform(item)}
                  >
                    <span className="nr-row-icon">
                      <Smartphone size={17} />
                    </span>
                    <span className="nr-row-main">
                      <b>{otpName(item)}</b>
                      <small>United States rental</small>
                    </span>
                    <strong>Select →</strong>
                  </button>
                ))}
              </div>
            )}

            {!loading && !currentRows.length && (
              <div className="nr-empty">
                No platforms are available for this search.
              </div>
            )}

            <Pagination
              page={page}
              total={currentRows.length}
              onChange={setPage}
            />
          </section>
        )}

        {/* SERVER 1 RENTAL AREAS */}
        {server === "server_1" && step === "areas" && (
          <section className="nr-panel">
            <button
              type="button"
              className="nr-back"
              onClick={goBack}
            >
              <ArrowLeft size={16} />
              Back to platforms
            </button>

            <div className="nr-panel-title">
              <span className="nr-icon">
                <Globe2 size={19} />
              </span>
              <div>
                <h3>Available rental areas</h3>
                <p>🇺🇸 United States · {platform}</p>
              </div>
            </div>

            <label className="nr-search-wrap">
              <span>⌕</span>
              <input
                value={search}
                onChange={event => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search rental areas..."
              />
            </label>

            {loading ? (
              <div className="nr-loading">
                <Loader2 size={23} />
                Loading live rental areas and prices...
              </div>
            ) : (
              <div className="nr-list">
                {pageRows.map((item, index) => {
                  const durationRows = getDurationRows(item);
                  const hasPrice = durationRows.some(
                    row => durationAvailable(row)
                  );

                  const basePrice =
                    getPrice(item) ||
                    getPrice(
                      durationRows.find(
                        row => getMonths(row) === 1
                      )
                    );

                  return (
                    <button
                      type="button"
                      className={`nr-list-row nr-area-row ${
                        selectedArea === item ? "selected" : ""
                      }`}
                      key={
                        item.id ||
                        item.area_code ||
                        item.areaCode ||
                        index
                      }
                      disabled={!hasPrice && basePrice <= 0}
                      onClick={() => chooseArea(item)}
                    >
                      <span className="nr-row-icon">
                        <Smartphone size={17} />
                      </span>
                      <span className="nr-row-main">
                        <b>{otpName(item)}</b>
                        <small>🇺🇸 United States · {platform}</small>
                      </span>
                      <strong>
                        {basePrice > 0
                          ? `${money(basePrice)} / month`
                          : hasPrice
                            ? "View prices"
                            : "Unavailable"}
                      </strong>
                    </button>
                  );
                })}
              </div>
            )}

            {!loading && !currentRows.length && (
              <div className="nr-empty">
                No rental areas are currently available.
              </div>
            )}

            <Pagination
              page={page}
              total={currentRows.length}
              onChange={setPage}
            />
          </section>
        )}

        {/* SERVER 2 COUNTRY LIST */}
        {server === "server_2" && step === "country" && (
          <section className="nr-panel">
            <div className="nr-panel-title">
              <span className="nr-icon">
                <Globe2 size={19} />
              </span>
              <div>
                <h3>Select rental country</h3>
                <p>Choose from the currently supported countries.</p>
              </div>
            </div>

            <label className="nr-search-wrap">
              <span>⌕</span>
              <input
                value={search}
                onChange={event => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search countries..."
              />
            </label>

            {loading ? (
              <div className="nr-loading">
                <Loader2 size={23} />
                Loading countries and live rental prices...
              </div>
            ) : (
              <div className="nr-list">
                {pageRows.map((item, index) => {
                  const countryCode = getCountryCode(item);
                  const isUS =
                    countryCode === "US" ||
                    countryCode === "USA" ||
                    /^united states( of america)?$/i.test(
                      otpCountryName(item)
                    );

                  return (
                    <button
                      type="button"
                      className="nr-list-row nr-country-row"
                      key={getCountryId(item) || index}
                      disabled={isUS}
                      onClick={() => chooseCountry(item)}
                    >
                      <span className="nr-country-flag">
                        {otpFlag(item)}
                      </span>
                      <span className="nr-row-main">
                        <b>{otpCountryName(item)}</b>
                        <small>
                          {isUS
                            ? "Select Server 1 for this country"
                            : "View available rental durations"}
                        </small>
                      </span>
                      <strong>
                        {isUS ? "Server 1" : "Choose →"}
                      </strong>
                    </button>
                  );
                })}
              </div>
            )}

            {!loading && !currentRows.length && (
              <div className="nr-empty">
                No supported countries found.
              </div>
            )}

            <Pagination
              page={page}
              total={currentRows.length}
              onChange={setPage}
            />
          </section>
        )}

        {/* DURATION AND PURCHASE */}
        {step === "duration" && selectedRental && (
          <>
            <section className="nr-panel">
              <button
                type="button"
                className="nr-back"
                onClick={goBack}
              >
                <ArrowLeft size={16} />
                {server === "server_1"
                  ? "Back to rental areas"
                  : "Back to countries"}
              </button>

              <div className="nr-panel-title">
                <span className="nr-icon">
                  <Clock size={19} />
                </span>
                <div>
                  <h3>Choose rental duration</h3>
                  <p>
                    {server === "server_1"
                      ? `🇺🇸 United States · ${platform} · ${otpName(selectedArea)}`
                      : `${otpFlag(country)} ${otpCountryName(country)}`}
                  </p>
                </div>
              </div>

              <div className="nr-duration-grid">
                {DURATIONS.map(months => {
                  const row = getDurationRow(
                    selectedRental,
                    months
                  );

                  const available = durationAvailable(row);
                  const price = getPrice(row);
                  const selected = Number(duration) === months;

                  return (
                    <button
                      type="button"
                      key={months}
                      disabled={!available}
                      className={`nr-duration-card ${
                        selected && available ? "selected" : ""
                      }`}
                      onClick={() => {
                        setDuration(months);
                        setAcceptedTerms([]);
                        notify("");
                      }}
                    >
                      <span className="nr-duration-name">
                        {months} {months === 1 ? "Month" : "Months"}
                      </span>

                      <b>
                        {available ? money(price) : "Unavailable"}
                      </b>

                      {row?.derived && (
                        <small>Estimated duration price</small>
                      )}

                      {row?.stock !== undefined && (
                        <small>
                          {Number(row.stock) > 0
                            ? `${row.stock} available`
                            : "No stock"}
                        </small>
                      )}

                      {selected && available && (
                        <CheckCircle2
                          className="nr-duration-check"
                          size={17}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <p className="nr-muted nr-small">
                Prices are displayed in Naira. A duration is selectable
                only when the live catalogue provides a valid price and
                availability.
              </p>
            </section>

            <section className="nr-panel nr-summary-panel">
              <div className="nr-panel-title">
                <span className="nr-icon">
                  <FileText size={19} />
                </span>
                <div>
                  <h3>Rental summary</h3>
                  <p>Review your selection before checkout.</p>
                </div>
              </div>

              <div className="nr-summary">
                <div>
                  <span>Server</span>
                  <b>
                    {server === "server_1" ? "Server 1" : "Server 2"}
                  </b>
                </div>

                <div>
                  <span>Country</span>
                  <b>
                    {server === "server_1"
                      ? "🇺🇸 United States"
                      : `${otpFlag(country)} ${otpCountryName(country)}`}
                  </b>
                </div>

                {server === "server_1" && (
                  <>
                    <div>
                      <span>Platform</span>
                      <b>{platform}</b>
                    </div>
                    <div>
                      <span>Rental area</span>
                      <b>{otpName(selectedArea)}</b>
                    </div>
                  </>
                )}

                <div>
                  <span>Duration</span>
                  <b>
                    {duration} month{duration === 1 ? "" : "s"}
                  </b>
                </div>

                <div className="nr-total">
                  <span>Total price</span>
                  <strong>
                    {selectedDuration && selectedPrice > 0
                      ? money(selectedPrice)
                      : "Unavailable"}
                  </strong>
                </div>
              </div>
            </section>

            {/* TERMS ACCEPTANCE */}
            <section className="nr-panel nr-terms-panel">
              <div className="nr-panel-title">
                <span className="nr-icon">
                  <ShieldCheck size={20} />
                </span>
                <div>
                  <h3>Rental terms and conditions</h3>
                  <p>
                    Read and accept every required term before renting.
                  </p>
                </div>
              </div>

              {termsLoading ? (
                <div className="nr-loading">
                  <Loader2 size={22} />
                  Loading current rental terms...
                </div>
              ) : !terms.length || !policyVersion ? (
                <div className="nr-empty nr-empty-error">
                  The current rental terms could not be loaded.
                  Refresh the page before purchasing.
                </div>
              ) : (
                <>
                  <div className="nr-terms-version">
                    Terms version: {policyVersion}
                  </div>

                  <div className="nr-terms-list">
                    {terms.map((item, index) => {
                      const checked = acceptedTerms.includes(item.id);

                      return (
                        <label
                          className={`nr-term-item ${
                            checked ? "checked" : ""
                          }`}
                          key={item.id || index}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={event =>
                              toggleTerm(item.id, event.target.checked)
                            }
                          />

                          <span className="nr-custom-check">
                            {checked && <CheckCircle2 size={15} />}
                          </span>

                          <span className="nr-term-copy">
                            <b>
                              {item.text}
                              {item.required !== false && (
                                <i>Required</i>
                              )}
                            </b>
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  <div className="nr-accept-status">
                    {allTermsAccepted ? (
                      <>
                        <CheckCircle2 size={17} />
                        All required terms accepted.
                      </>
                    ) : (
                      <>
                        <AlertCircle size={17} />
                        {acceptedTerms.length} of {requiredTerms.length}
                        {" "}required terms accepted.
                      </>
                    )}
                  </div>
                </>
              )}

              <button
                type="button"
                className="nr-buy"
                disabled={
                  buying ||
                  loading ||
                  termsLoading ||
                  !allTermsAccepted ||
                  !policyVersion ||
                  !selectedDuration ||
                  selectedPrice <= 0
                }
                onClick={purchaseRental}
              >
                {buying ? (
                  <>
                    <Loader2 size={18} className="nr-spin" />
                    Confirming rental...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={18} />
                    Accept terms & rent number
                  </>
                )}
              </button>

              <p className="nr-secure-note">
                <ShieldCheck size={15} />
                Your final price and available stock are checked again
                by the secure backend before your wallet is charged.
              </p>
            </section>
          </>
        )}

        <section className="nr-security-note">
          <ShieldCheck size={21} />
          <div>
            <b>Secure number rental</b>
            <p>
              Your rental order and incoming messages are managed
              through your Moscat OTP Orders. Closing the inbox does
              not cancel an active rental.
            </p>
          </div>
        </section>

        <div className="nr-footer-note">
          Current selection: {serverTitle}
        </div>

      </div>
    </InnerPage>
  );
}
