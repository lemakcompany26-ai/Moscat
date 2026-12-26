
import React, { useCallback, useEffect, useState } from "react";
import {
  BellRing, Send, RefreshCw, Power, Save, Megaphone
} from "lucide-react";
import InnerPage from "../components/InnerPage";
import { adminSupabase as supabase } from "../lib/adminSupabase";

const initialForm = {
  title: "",
  body: "",
  category: "payment_update",
  send_email: true,
  send_push: true
};

export default function AdminAnnouncements() {
  const [form, setForm] = useState(initialForm);
  const [funding, setFunding] = useState({
    paystack_enabled: true,
    korapay_enabled: true,
    manual_enabled: true,
    notice: ""
  });
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [stats, setStats] = useState(null);

  const load = useCallback(async () => {
    setBusy("load");
    try {
      const [a, f] = await Promise.all([
        supabase.from("moscat_announcements")
          .select("*")
          .order("published_at", { ascending: false })
          .limit(30),

        supabase.from("moscat_wallet_funding_settings")
          .select("*")
          .eq("id", true)
          .maybeSingle()
      ]);

      if (a.error) throw a.error;
      if (f.error) throw f.error;

      setItems(a.data || []);

      if (f.data) {
        setFunding({
          paystack_enabled: f.data.paystack_enabled,
          korapay_enabled: f.data.korapay_enabled,
          manual_enabled: f.data.manual_enabled,
          notice: f.data.notice || ""
        });
      }
    } catch (error) {
      setMessage(error.message || "Could not load settings.");
    } finally {
      setBusy("");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function updateForm(key, value) {
    setForm(old => ({ ...old, [key]: value }));
  }

  async function publish(e) {
    e.preventDefault();

    if (!form.title.trim() || !form.body.trim()) {
      setMessage("Enter a title and notice message.");
      return;
    }

    setBusy("publish");
    setMessage("");
    setStats(null);

    try {
      const { data, error } = await supabase.functions.invoke(
        "moscat-publish-announcement",
        { body: form }
      );

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setStats(data);
      setMessage("Your announcement was published.");
      setForm(initialForm);
      await load();
    } catch (error) {
      setMessage(error.message || "Could not publish announcement.");
    } finally {
      setBusy("");
    }
  }

  function toggleFunding(key) {
    setFunding(old => ({
      ...old,
      [key]: !old[key]
    }));
  }

  async function saveFunding() {
    setBusy("funding");
    setMessage("");

    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await supabase
        .from("moscat_wallet_funding_settings")
        .upsert({
          id: true,
          ...funding,
          updated_by: user?.id,
          updated_at: new Date().toISOString()
        }, { onConflict: "id" });

      if (error) throw error;

      setMessage("Wallet funding settings saved.");
    } catch (error) {
      setMessage(error.message || "Could not save funding settings.");
    } finally {
      setBusy("");
    }
  }

  const methods = [
    ["paystack_enabled", "Paystack", "Online card and bank payments"],
    ["korapay_enabled", "Korapay", "Secure online wallet funding"],
    ["manual_enabled", "Manual transfer", "Transfer with admin approval"]
  ];

  return (
    <InnerPage
      title="Customer Notices"
      desc="Publish platform announcements and control wallet funding."
    >
      <div className="man-wrap">
        <style>{`
          .man-wrap{color:#f8f4ff}
          .man-panel{background:#151020;border:1px solid #38294d;border-radius:17px;padding:16px;margin-bottom:15px}
          .man-panel h2{font-size:18px;margin:7px 0}
          .man-panel p{color:#aa9dbb;font-size:12px;line-height:1.6}
          .man-kicker{color:#b98aff;font-size:9px;font-weight:900;letter-spacing:1.4px}
          .man-field{display:grid;gap:7px;margin:13px 0;color:#d9cde8;font-size:11px;font-weight:800}
          .man-field input,.man-field textarea,.man-field select{width:100%;box-sizing:border-box;padding:12px;border:1px solid #453451;border-radius:10px;background:#0c0912;color:#fff;font:inherit}
          .man-field textarea{min-height:110px;resize:vertical}
          .man-check{display:flex;align-items:center;gap:8px;padding:10px 0;color:#cfc2df;font-size:11px}
          .man-check input{accent-color:#a45fe8}
          .man-primary{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 15px;border:0;border-radius:10px;background:#8546c8;color:#fff;font-weight:850}
          .man-primary:disabled{opacity:.55}
          .man-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 0;border-top:1px solid #382b48}
          .man-row b,.man-row small{display:block}
          .man-row small{color:#a99db7;font-size:10px;margin-top:4px}
          .man-switch{border:1px solid #614477;background:#241832;color:#e9d9ff;border-radius:20px;padding:8px 11px;font-size:10px;font-weight:900}
          .man-switch.on{background:#103b2d;border-color:#25865d;color:#78e9b5}
          .man-msg{padding:12px;border:1px solid #5b4276;border-radius:11px;margin-bottom:12px;color:#e5d3ff;background:#211631;font-size:11px;overflow-wrap:anywhere}
          .man-history{padding:13px 0;border-top:1px solid #382b48}
          .man-history small{color:#9d91ac;font-size:10px}
          .man-history p{white-space:pre-wrap}
          .man-pill{display:inline-block;padding:4px 7px;border-radius:8px;background:#302044;color:#d9baff;font-size:9px;text-transform:uppercase}
          .man-stats{font-size:11px;color:#7ee6b1;line-height:1.8;margin-top:8px}
        `}</style>

        {message && (
          <div className="man-msg" role="status">
            {message}
            {stats && (
              <div className="man-stats">
                Accounts found: {stats.users}
                <br />
                In-app notices created: {stats.in_app_notifications}
                <br />
                Emails sent: {stats.email_sent}
                <br />
                Email failures: {stats.email_failed}
              </div>
            )}
          </div>
        )}

        <section className="man-panel">
          <span className="man-kicker">BROADCAST CENTRE</span>
          <h2><Megaphone size={18} /> Publish customer notice</h2>
          <p>
            Publish payment updates, service interruptions, maintenance
            information and important MOSCAT announcements.
          </p>

          <form onSubmit={publish}>
            <label className="man-field">
              Notice title
              <input
                maxLength={120}
                value={form.title}
                onChange={e => updateForm("title", e.target.value)}
                placeholder="Paystack funding temporarily unavailable"
                required
              />
            </label>

            <label className="man-field">
              Notice message
              <textarea
                maxLength={5000}
                value={form.body}
                onChange={e => updateForm("body", e.target.value)}
                placeholder="Write the information customers need to know..."
                required
              />
            </label>

            <label className="man-field">
              Category
              <select
                value={form.category}
                onChange={e => updateForm("category", e.target.value)}
              >
                <option value="payment_update">Payment update</option>
                <option value="service_update">Service update</option>
                <option value="maintenance">Maintenance</option>
                <option value="important">Important notice</option>
                <option value="announcement">General announcement</option>
              </select>
            </label>

            <label className="man-check">
              <input
                type="checkbox"
                checked={form.send_email}
                onChange={e => updateForm("send_email", e.target.checked)}
              />
              Send transactional email to customers
            </label>

            <label className="man-check">
              <input
                type="checkbox"
                checked={form.send_push}
                onChange={e => updateForm("send_push", e.target.checked)}
              />
              Enable live notification delivery
            </label>

            <button
              className="man-primary"
              disabled={!!busy || !form.title.trim() || !form.body.trim()}
            >
              <Send size={15} />
              {busy === "publish" ? "Publishing..." : "Publish notice"}
            </button>
          </form>
        </section>

        <section className="man-panel">
          <span className="man-kicker">WALLET CONTROL</span>
          <h2>Funding availability</h2>
          <p>
            Choose which payment methods customers can use to fund
            their MOSCAT wallet.
          </p>

          {methods.map(([key, label, description]) => (
            <div className="man-row" key={key}>
              <div>
                <b>{label}</b>
                <small>{description}</small>
              </div>
              <button
                type="button"
                className={"man-switch " + (funding[key] ? "on" : "")}
                onClick={() => toggleFunding(key)}
              >
                <Power size={13} />
                {funding[key] ? "ENABLED" : "DISABLED"}
              </button>
            </div>
          ))}

          <label className="man-field">
            Customer funding notice
            <textarea
              value={funding.notice || ""}
              onChange={e =>
                setFunding(old => ({ ...old, notice: e.target.value }))
              }
              placeholder="Paystack funding is temporarily unavailable. We are working to restore it."
            />
          </label>

          <button
            className="man-primary"
            disabled={!!busy}
            onClick={saveFunding}
          >
            <Save size={15} />
            {busy === "funding" ? "Saving..." : "Save funding controls"}
          </button>
        </section>

        <section className="man-panel">
          <span className="man-kicker">PUBLISHED HISTORY</span>
          <h2>Recent announcements</h2>

          {items.length ? items.map(item => (
            <article className="man-history" key={item.id}>
              <b>{item.title}</b>{" "}
              <span className="man-pill">{item.category}</span>
              <p>{item.body}</p>
              <small>
                {new Date(item.published_at).toLocaleString()}
                {" · Email "}
                {item.send_email ? "on" : "off"}
              </small>
            </article>
          )) : <p>No announcements published yet.</p>}
        </section>

        <button
          className="man-primary"
          type="button"
          onClick={load}
          disabled={!!busy}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
    </InnerPage>
  );
}
