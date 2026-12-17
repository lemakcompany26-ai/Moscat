
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import InnerPage from "../components/InnerPage";
import { fleexa, getProviderRows } from "../lib/providerApi";
import { otpCatalog, otpRows, otpName, otpPrice } from "../lib/otpApi";
import { otpOrderAction, newOtpRequestKey } from "../lib/otpOrders";

const money = n => "₦" + Number(n || 0).toLocaleString("en-NG");
const months = [1, 2, 3, 4, 5, 6];

export default function NumberRentals() {
  const navigate = useNavigate();
  const [areas, setAreas] = useState([]);
  const [durations, setDurations] = useState([]);
  const [platforms, setPlatforms] = useState([]);
  const [area, setArea] = useState(null);
  const [platform, setPlatform] = useState("");
  const [duration, setDuration] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let live = true;
    Promise.all([
      otpCatalog("server_1", "number-rentals"),
      fleexa.usApps()
    ]).then(([catalog, apps]) => {
      if (!live) return;
      const a = otpRows(catalog.areas);
      setAreas(a);
      setDurations(otpRows(catalog.durations));
      setArea(a[0] || null);
      setPlatforms(getProviderRows(apps));
    }).catch(e => {
      if (live) setNotice(e.message || "Rental catalogue unavailable.");
    }).finally(() => {
      if (live) setLoading(false);
    });
    return () => { live = false; };
  }, []);

  const visiblePlatforms = useMemo(() =>
    platforms.filter(p => otpName(p).toLowerCase().includes(search.toLowerCase())),
    [platforms, search]
  );

  const providerMonths = n => durations.find(d =>
    Number(d.months ?? d.time ?? d.duration ?? d.id) === n
  );

  const monthlyPrice = area ? Number(
    area.price_ngn ?? area.monthly_price ?? area.price ??
    area.amount_ngn ?? area.cost_ngn ?? 0
  ) : 0;

  const durationAvailable = n => {
    const row = providerMonths(n);
    return Boolean(row && monthlyPrice > 0);
  };

  async function purchase() {
    if (!platform || !area || !durationAvailable(duration) || buying) return;
    setBuying(true);
    setNotice("");
    try {
      const result = await otpOrderAction("purchase", {
        server_key: "server_1",
        service_type: "number-rentals",
        request_key: newOtpRequestKey(),
        app_name: otpName(platform),
        service_name: otpName(platform),
        duration_months: duration,
        area_code: String(area.area_code ?? area.code ?? area.id ?? "US")
      });
      if (result.order_id) {
        navigate("/dashboard/otp-orders", {
          state: { orderId: result.order_id, openChat: true }
        });
      } else {
        setNotice(result.message || "Rental request submitted.");
      }
    } catch (e) {
      setNotice(e.message || "Rental purchase failed.");
    } finally {
      setBuying(false);
    }
  }

  return (
    <InnerPage title="Number Rentals" desc="Rent a United States number for 1 to 6 months.">
      <div className="mc-otp-page">
        {notice && <p className="mos-message">{notice}</p>}

        <section className="mc-otp-panel">
          <h3>1. SELECT COUNTRY</h3>
          <div className="mc-country-grid">
            <button type="button" className="chosen">
              <span className="mc-country-flag">🇺🇸</span>
              <b>United States</b>
              <small>Fleexa · Server 1</small>
            </button>
          </div>
        </section>

        <section className="mc-otp-panel">
          <h3>2. SELECT PLATFORM</h3>
          <input
            className="mc-platform-search"
            placeholder="Search WhatsApp, Telegram, TikTok..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {loading ? <p className="mc-muted">Loading platforms...</p> : (
            <div className="mc-platform-grid">
              {visiblePlatforms.map((p, i) => (
                <button
                  type="button"
                  key={p.id || otpName(p) || i}
                  className={platform === otpName(p) ? "chosen" : ""}
                  onClick={() => setPlatform(otpName(p))}
                >
                  {/whatsapp/i.test(otpName(p)) ? "🟢 " : ""}
                  {otpName(p)}
                </button>
              ))}
            </div>
          )}
          {!loading && !visiblePlatforms.length &&
            <p className="mc-muted">No rental platforms returned by the provider.</p>}
        </section>

        <section className="mc-otp-panel">
          <h3>3. SELECT RENTAL DURATION</h3>
          <div className="mc-duration-grid">
            {months.map(n => {
              const ok = durationAvailable(n);
              return (
                <button
                  type="button"
                  key={n}
                  disabled={!ok}
                  className={`mc-duration-choice ${duration === n ? "chosen" : ""}`}
                  onClick={() => setDuration(n)}
                >
                  <b>{n} {n === 1 ? "Month" : "Months"}</b>
                  <strong>
                    {ok ? money(monthlyPrice * n) : "Unavailable"}
                  </strong>
                </button>
              );
            })}
          </div>
          <p className="mc-muted">
            Rental prices are confirmed again by the secure backend before checkout.
          </p>
        </section>

        <section className="mc-otp-panel">
          <h3>4. AVAILABLE RENTAL AREA</h3>
          {loading ? <p className="mc-muted">Loading live areas...</p> :
            areas.length ? areas.map((a, i) => (
              <button
                type="button"
                key={a.id || i}
                className={`mc-live-row mc-area-choice ${area === a ? "chosen" : ""}`}
                onClick={() => setArea(a)}
              >
                <span>
                  <b>{otpName(a)}</b>
                  <small>🇺🇸 United States</small>
                </span>
                <strong>{otpPrice(a) != null ? money(otpPrice(a)) : "Price unavailable"}</strong>
              </button>
            )) : <p className="mc-muted">No rental areas currently available.</p>}
        </section>

        <section className="mc-otp-panel mc-rental-summary">
          <h3>RENTAL SUMMARY</h3>
          <p><span>Country</span><b>🇺🇸 United States</b></p>
          <p><span>Platform</span><b>{platform || "Not selected"}</b></p>
          <p><span>Duration</span><b>{duration} month{duration > 1 ? "s" : ""}</b></p>
          <p><span>Selected area</span><b>{area ? otpName(area) : "Not selected"}</b></p>
          <p><span>Estimated provider price</span><b>{durationAvailable(duration) ? money(monthlyPrice * duration) : "Awaiting live price"}</b></p>
          <button
            className="mos-primary-btn"
            disabled={!platform || !area || !durationAvailable(duration) || buying}
            onClick={purchase}
          >
            {buying ? "Processing rental..." : "Rent number"}
          </button>
          <small>Wallet debit occurs only through the secure order function. Rentals are final after provider purchase.</small>
        </section>
      </div>
    </InnerPage>
  );
}
