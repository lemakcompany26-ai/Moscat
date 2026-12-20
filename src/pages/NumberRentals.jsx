
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  Clock,
  Smartphone
} from "lucide-react";
import InnerPage from "../components/InnerPage";
import { otpCatalog, otpRows, otpName } from "../lib/otpApi";
import { otpOrderAction, newOtpRequestKey } from "../lib/otpOrders";
import "./NumberRentals.css";

const PAGE_SIZE = 15;
const DURATIONS = [1, 2, 3, 4, 5, 6];

const money = value =>
  "₦" + Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

function Pagination({ page, total, onChange }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  if (pages <= 1) return null;

  return (
    <div className="nr-pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(p => Math.max(1, p - 1))}
      >
        ← Previous
      </button>

      <span>
        Page <b>{page}</b> of <b>{pages}</b>
        <small>{total} items</small>
      </span>

      <button
        type="button"
        disabled={page >= pages}
        onClick={() => onChange(p => Math.min(pages, p + 1))}
      >
        Next →
      </button>
    </div>
  );
}

export default function NumberRentals() {
  const navigate = useNavigate();

  const [step, setStep] = useState("country");
  const [platforms, setPlatforms] = useState([]);
  const [platform, setPlatform] = useState("");
  const [areas, setAreas] = useState([]);
  const [area, setArea] = useState(null);
  const [duration, setDuration] = useState(1);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [notice, setNotice] = useState("");

  const [platformPage, setPlatformPage] = useState(1);
  const [areaPage, setAreaPage] = useState(1);

  useEffect(() => {
    let active = true;

    async function loadPlatforms() {
      setLoading(true);
      setNotice("");

      try {
        const data = await otpCatalog(
          "server_1",
          "number-rentals"
        );

        if (!active) return;

        const rows = otpRows(
          data.apps || data.services || data.platforms
        );

        setPlatforms(rows);
        setPlatformPage(1);

        if (!rows.length) {
          setNotice(
            data.catalog_warnings?.join(" ") ||
            "Fleexa has no rental platforms available right now."
          );
        }
      } catch (error) {
        if (active) {
          setNotice(
            error?.message ||
            "Rental platforms could not be loaded."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPlatforms();

    return () => {
      active = false;
    };
  }, []);

  const visiblePlatforms = useMemo(() => {
    const query = search.trim().toLowerCase();

    return platforms.filter(item =>
      otpName(item).toLowerCase().includes(query)
    );
  }, [platforms, search]);

  const platformPages = Math.max(
    1,
    Math.ceil(visiblePlatforms.length / PAGE_SIZE)
  );

  const paginatedPlatforms = visiblePlatforms.slice(
    (platformPage - 1) * PAGE_SIZE,
    platformPage * PAGE_SIZE
  );

  const areaPages = Math.max(
    1,
    Math.ceil(areas.length / PAGE_SIZE)
  );

  const paginatedAreas = areas.slice(
    (areaPage - 1) * PAGE_SIZE,
    areaPage * PAGE_SIZE
  );

  const durationRows = Array.isArray(area?.duration_prices)
    ? area.duration_prices
    : [];

  const selectedDuration = durationRows.find(item =>
    Number(item.months ?? item.time ?? item.duration) ===
    Number(duration)
  );

  function updateSearch(value) {
    setSearch(value);
    setPlatformPage(1);
  }

  async function loadAreas() {
    if (!platform) return;

    setLoading(true);
    setNotice("");
    setAreas([]);
    setArea(null);
    setAreaPage(1);

    try {
      const result = await otpCatalog(
        "server_1",
        "number-rentals",
        { app_name: platform }
      );

      const rows = otpRows(result.areas);

      setAreas(rows);

      if (!rows.length) {
        setNotice(
          result.catalog_warnings?.join(" ") ||
          "No live rental areas are available right now."
        );
      } else if (
        !rows.some(item =>
          Number(item.selling_price_ngn) > 0 ||
          (Array.isArray(item.duration_prices) &&
            item.duration_prices.some(
              duration => Number(duration.selling_price_ngn) > 0
            ))
        )
      ) {
        setNotice(
          "Fleexa returned rental areas but no valid live prices. Please refresh later."
        );
      }
    } catch (error) {
      setNotice(
        error?.message ||
        "Live rental prices could not be loaded."
      );
    } finally {
      setLoading(false);
    }
  }

  async function choosePlatform(item) {
    const name = otpName(item);

    if (!name || name === "Service") {
      setNotice("This platform does not have a valid name.");
      return;
    }

    setPlatform(name);
    setArea(null);
    setAreas([]);
    setAreaPage(1);
    setDuration(1);
    setNotice("");
    setStep("listings");

    await loadAreas();
  }

  async function refresh() {
    if (!platform || loading) return;
    await loadAreas();
  }

  function chooseArea(item) {
    setArea(item);
    setDuration(1);
    setNotice("");
  }

  async function purchase() {
    if (!platform || !area || !selectedDuration || buying) {
      return;
    }

    const price = Number(
      selectedDuration.selling_price_ngn
    );

    if (!Number.isFinite(price) || price <= 0) {
      setNotice(
        "A valid live price is not available for this duration."
      );
      return;
    }

    const areaCode =
      area.area_code ??
      area.areaCode ??
      area.code ??
      area.id;

    if (
      areaCode === null ||
      areaCode === undefined ||
      areaCode === ""
    ) {
      setNotice(
        "The selected rental area does not have a valid area code."
      );
      return;
    }

    setBuying(true);
    setNotice("");

    try {
      const result = await otpOrderAction("purchase", {
        server_key: "server_1",
        service_type: "number-rentals",
        request_key: newOtpRequestKey(),
        app_name: platform,
        service_name: platform,
        duration_months: Number(duration),
        area_code: String(areaCode)
      });

      if (result.order_id) {
        navigate("/dashboard/otp-orders", {
          state: {
            orderId: result.order_id,
            openChat: true
          }
        });

        return;
      }

      setNotice(
        result.message ||
        "Your rental request was submitted. Check MY NUMBERS."
      );
    } catch (error) {
      setNotice(
        error?.message ||
        "Rental purchase failed. Please refresh and try again."
      );
    } finally {
      setBuying(false);
    }
  }

  return (
    <InnerPage
      title="Number Rentals"
      desc="Rent a number for your selected platform."
    >
      <div className="nr-page">
        {notice && (
          <div className="nr-notice" role="status">
            {notice}
          </div>
        )}

        <div className="nr-progress">
          <div className={step === "country" ? "active" : ""}>
            01 <span>Country</span>
          </div>

          <div className={step === "platform" ? "active" : ""}>
            02 <span>Platform</span>
          </div>

          <div className={step === "listings" ? "active" : ""}>
            03 <span>Rental</span>
          </div>
        </div>

        {step === "country" && (
          <section className="nr-panel">
            <div className="nr-panel-title">
              <span className="nr-icon">
                <Smartphone size={19} />
              </span>

              <div>
                <h3>Select country</h3>
                <p>Choose the available rental region.</p>
              </div>
            </div>

            <button
              type="button"
              className="nr-country"
              onClick={() => setStep("platform")}
            >
              <span className="nr-flag">🇺🇸</span>

              <span>
                <b>United States</b>
                <small>Available rental region</small>
              </span>

              <strong>Continue →</strong>
            </button>
          </section>
        )}

        {step === "platform" && (
          <section className="nr-panel">
            <button
              type="button"
              className="nr-back"
              onClick={() => setStep("country")}
            >
              <ArrowLeft size={16} />
              Country
            </button>

            <div className="nr-panel-title">
              <span className="nr-icon">
                <Smartphone size={19} />
              </span>

              <div>
                <h3>Select platform</h3>
                <p>Choose the service you want to use.</p>
              </div>
            </div>

            <input
              className="nr-search"
              value={search}
              onChange={event =>
                updateSearch(event.target.value)
              }
              placeholder="Search WhatsApp, Telegram, TikTok..."
            />

            {loading ? (
              <p className="nr-muted">
                Loading live platforms...
              </p>
            ) : (
              <>
                <div className="nr-platform-list">
                  {paginatedPlatforms.map((item, index) => (
                    <button
                      type="button"
                      key={item.id || otpName(item) || index}
                      className="nr-list-row"
                      onClick={() => choosePlatform(item)}
                      disabled={loading}
                    >
                      <span>{otpName(item)}</span>
                      <strong>Select →</strong>
                    </button>
                  ))}
                </div>

                {!visiblePlatforms.length && (
                  <p className="nr-muted">
                    No live platforms found.
                  </p>
                )}

                <Pagination
                  page={Math.min(platformPage, platformPages)}
                  total={visiblePlatforms.length}
                  onChange={setPlatformPage}
                />
              </>
            )}
          </section>
        )}

        {step === "listings" && (
          <>
            <section className="nr-panel">
              <button
                type="button"
                className="nr-back"
                onClick={() => {
                  setStep("platform");
                  setArea(null);
                }}
              >
                <ArrowLeft size={16} />
                Platforms
              </button>

              <div className="nr-heading">
                <div>
                  <h3>Available rental areas</h3>
                  <p>United States · {platform}</p>
                </div>

                <button
                  type="button"
                  className="nr-refresh"
                  onClick={refresh}
                  disabled={loading}
                >
                  <RefreshCw size={15} />
                  Refresh
                </button>
              </div>

              {loading ? (
                <p className="nr-muted">
                  Loading live areas and prices...
                </p>
              ) : (
                <>
                  {paginatedAreas.map((item, index) => {
                    const monthlyPrice = Number(
                      item.selling_price_ngn
                    );

                    const hasMonthlyPrice =
                      Number.isFinite(monthlyPrice) &&
                      monthlyPrice > 0;

                    const hasDurationPrice =
                      Array.isArray(item.duration_prices) &&
                      item.duration_prices.some(
                        row => Number(row.selling_price_ngn) > 0
                      );

                    return (
                      <button
                        type="button"
                        key={item.id || item.area_code || index}
                        className={
                          "nr-list-row nr-area " +
                          (area === item ? "selected" : "")
                        }
                        disabled={
                          !hasMonthlyPrice && !hasDurationPrice
                        }
                        onClick={() => chooseArea(item)}
                      >
                        <span>
                          <b>{otpName(item)}</b>
                          <small>
                            United States · {platform} · Rental area
                          </small>
                        </span>

                        <strong>
                          {hasMonthlyPrice
                            ? money(monthlyPrice) + " / month"
                            : hasDurationPrice
                              ? "View duration prices"
                              : "Price unavailable"}
                        </strong>
                      </button>
                    );
                  })}

                  {!areas.length && (
                    <p className="nr-muted">
                      No rental areas are currently available.
                    </p>
                  )}

                  <Pagination
                    page={Math.min(areaPage, areaPages)}
                    total={areas.length}
                    onChange={setAreaPage}
                  />
                </>
              )}
            </section>

            {area && (
              <section className="nr-panel">
                <div className="nr-panel-title">
                  <span className="nr-icon">
                    <Clock size={19} />
                  </span>

                  <div>
                    <h3>Choose duration</h3>
                    <p>Select an available rental period.</p>
                  </div>
                </div>

                <div className="nr-duration-grid">
                  {DURATIONS.map(months => {
                    const row = durationRows.find(item =>
                      Number(
                        item.months ??
                        item.time ??
                        item.duration
                      ) === months
                    );

                    const price = Number(
                      row?.selling_price_ngn
                    );

                    const valid =
                      Boolean(row) &&
                      Number.isFinite(price) &&
                      price > 0;

                    return (
                      <button
                        type="button"
                        key={months}
                        disabled={!valid}
                        className={
                          "nr-duration " +
                          (duration === months ? "selected" : "")
                        }
                        onClick={() => setDuration(months)}
                      >
                        <span>
                          {months} {months === 1 ? "Month" : "Months"}
                        </span>

                        <b>
                          {valid ? money(price) : "Unavailable"}
                        </b>

                        {duration === months && valid && (
                          <CheckCircle2 size={15} />
                        )}
                      </button>
                    );
                  })}
                </div>

                <p className="nr-muted nr-small">
                  Only durations with a live provider price can be purchased.
                </p>
              </section>
            )}

            {area && (
              <section className="nr-panel nr-summary">
                <h3>Rental summary</h3>

                <div>
                  <span>Country</span>
                  <b>🇺🇸 United States</b>
                </div>

                <div>
                  <span>Platform</span>
                  <b>{platform}</b>
                </div>

                <div>
                  <span>Area</span>
                  <b>{otpName(area)}</b>
                </div>

                <div>
                  <span>Duration</span>
                  <b>
                    {duration} month{duration === 1 ? "" : "s"}
                  </b>
                </div>

                <div className="nr-total">
                  <span>Total</span>

                  <strong>
                    {selectedDuration
                      ? money(selectedDuration.selling_price_ngn)
                      : "Unavailable"}
                  </strong>
                </div>

                <button
                  type="button"
                  className="nr-buy"
                  onClick={purchase}
                  disabled={!selectedDuration || buying}
                >
                  {buying ? "Processing..." : "Rent number"}
                </button>

                <p className="nr-muted nr-small">
                  MOSCAT validates the current provider price and wallet balance before purchase.
                </p>
              </section>
            )}
          </>
        )}
      </div>
    </InnerPage>
  );
}
