import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  MessageSquare, Send, Users, Wallet, RefreshCw, ShieldCheck,
  Clock3, CheckCircle2, AlertCircle, Zap, Smartphone
} from "lucide-react";
import InnerPage from "../components/InnerPage";
import { supabase } from "../lib/supabase";

const money = n => "₦" + Number(n || 0).toLocaleString("en-NG", {
  minimumFractionDigits: 2, maximumFractionDigits: 2
});

const panel = {
  background: "linear-gradient(145deg,#211638,#151024)",
  border: "1px solid #392653", borderRadius: 18, padding: 16,
  color: "#f8f4ff", minWidth: 0
};
const field = {
  width: "100%", boxSizing: "border-box", padding: "13px 14px",
  borderRadius: 12, border: "1px solid #493568", background: "#100c1c",
  color: "#fff", outline: "none", fontSize: 14
};
const button = {
  border: 0, borderRadius: 12, padding: "13px 16px",
  background: "linear-gradient(110deg,#8b5cf6,#5b35c9)",
  color: "#fff", fontWeight: 850, cursor: "pointer"
};

function Status({ value }) {
  const s = String(value || "pending").toLowerCase();
  const good = ["success", "successful", "sent", "completed", "delivered"].includes(s);
  const bad = ["failed", "rejected", "cancelled"].includes(s);
  const color = good ? "#4ade80" : bad ? "#fb7185" : "#fbbf24";
  return <span style={{
    color, background: `${color}18`, border: `1px solid ${color}55`,
    padding: "5px 9px", borderRadius: 20, fontSize: 10, fontWeight: 900,
    textTransform: "uppercase", whiteSpace: "nowrap"
  }}>{s}</span>;
}

export default function BulkSMS() {
  const [sender, setSender] = useState("");
  const [recipients, setRecipients] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [quote, setQuote] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);

  const numbers = recipients.split(/[\s,;]+/).map(x => x.trim()).filter(Boolean);
  const count = numbers.length;

  const call = async (action, payload = {}) => {
    const { data, error: fnError } = await supabase.functions.invoke(
      "moscat-bulk-sms", { body: { action, ...payload } }
    );
    if (fnError) throw new Error(fnError.message || "Request failed.");
    if (data?.error) throw new Error(data.error);
    if (data?.success === false) throw new Error(data.message || "Request failed.");
    return data || {};
  };

  const loadHistory = useCallback(async () => {
    try {
      const d = await call("history");
      setHistory(Array.isArray(d.history) ? d.history :
        Array.isArray(d.orders) ? d.orders : []);
    } catch (e) {
      console.warn("Bulk SMS history:", e.message);
    }
  }, []);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  async function getQuote() {
    setLoading(true); setNotice(""); setError(false); setQuote(null);
    try {
      if (!count) throw new Error("Enter at least one recipient number.");
      if (!message.trim()) throw new Error("Enter your SMS message.");
      const d = await call("pricing", {
        recipient_count: count, message: message.trim()
      });
      setQuote(d.quote || d.pricing || d);
      setNotice("Your latest quote has been loaded.");
    } catch (e) { setError(true); setNotice(e.message); }
    finally { setLoading(false); }
  }

  async function sendSMS() {
    setSending(true); setNotice(""); setError(false);
    try {
      if (!sender.trim()) throw new Error("Enter a sender name.");
      if (sender.trim().length > 11) throw new Error("Sender name must not exceed 11 characters.");
      if (!count) throw new Error("Enter recipient numbers.");
      if (!message.trim()) throw new Error("Enter your SMS message.");
      if (!consent) throw new Error("Confirm that recipients have agreed to receive your messages.");
      if (!quote) throw new Error("Load a fresh quote before sending.");

      const d = await call("send", {
        request_id: `MSC-BSMS-${Date.now()}`,
        recipients: numbers,
        message: message.trim(),
        sender_name: sender.trim(),
        recipients_consented: true
      });
      setNotice(d.message || "Your SMS request has been submitted.");
      setRecipients(""); setMessage(""); setQuote(null); setConsent(false);
      await loadHistory();
    } catch (e) { setError(true); setNotice(e.message); }
    finally { setSending(false); }
  }

  return (
    <InnerPage title="Bulk SMS" desc="Send announcements and updates to opted-in recipients.">
      <div style={{ display: "grid", gap: 15, color: "#f8f4ff" }}>
        <div style={{
          ...panel, background: "linear-gradient(120deg,#164e63,#1e1b4b 65%,#31205a)",
          display: "flex", alignItems: "center", gap: 14
        }}>
          <div style={{ background: "#22d3ee22", color: "#67e8f9", padding: 14, borderRadius: 16 }}>
            <MessageSquare size={30}/>
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <b style={{ fontSize: 18 }}>MOSCAT Bulk Messaging</b>
            <p style={{ color: "#cbd5e1", fontSize: 12, margin: "5px 0 0" }}>
              Reach your customers with one organised SMS campaign.
            </p>
          </div>
          <Zap color="#67e8f9" size={22}/>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10 }}>
          {[
            [Users, "Recipients", count.toLocaleString(), "#22d3ee"],
            [MessageSquare, "Characters", message.length, "#c084fc"]
          ].map(([Icon, label, value, color]) => (
            <div key={label} style={{ ...panel, padding: 13 }}>
              <Icon size={20} color={color}/>
              <div style={{ fontSize: 19, fontWeight: 900, marginTop: 8 }}>{value}</div>
              <small style={{ color: "#b8a9d1" }}>{label}</small>
            </div>
          ))}
        </div>

        <section style={panel}>
          <h3 style={{ margin: "0 0 15px", display: "flex", gap: 9, alignItems: "center" }}>
            <Smartphone size={19} color="#67e8f9"/> Create SMS campaign
          </h3>
          <label style={{ display: "block", fontSize: 12, color: "#cbbce2", marginBottom: 7 }}>Sender name (maximum 11 characters)</label>
          <input value={sender} onChange={e => setSender(e.target.value)} maxLength={11}
            placeholder="Your brand" style={field}/>
          <label style={{ display: "block", fontSize: 12, color: "#cbbce2", margin: "14px 0 7px" }}>
            Recipient numbers
          </label>
          <textarea value={recipients} onChange={e => { setRecipients(e.target.value); setQuote(null); }}
            rows={5} placeholder={"08012345678\n08023456789\n08034567890"}
            style={{ ...field, resize: "vertical" }}/>
          <small style={{ color: "#a99abb" }}>Separate numbers with a new line, comma or space. Maximum 500 recipients.</small>

          <label style={{ display: "block", fontSize: 12, color: "#cbbce2", margin: "14px 0 7px" }}>SMS message</label>
          <textarea value={message} onChange={e => { setMessage(e.target.value); setQuote(null); }}
            rows={5} maxLength={905} placeholder="Type your message here…" style={{ ...field, resize: "vertical" }}/>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#a99abb", fontSize: 11, marginTop: 6 }}>
            <span>{message.length}/905 characters</span>
            <span>{count} recipient(s)</span>
          </div>

          <button onClick={getQuote} disabled={loading || sending}
            style={{ ...button, width: "100%", marginTop: 16, background: "linear-gradient(110deg,#0891b2,#2563eb)" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <RefreshCw size={16}/> {loading ? "Loading quote…" : "Calculate live price"}
            </span>
          </button>
        </section>

        {quote && <section style={{ ...panel, borderColor: "#0e7490" }}>
          <h3 style={{ margin: "0 0 12px", color: "#67e8f9" }}>Campaign price quote</h3>
          {[
            ["Recipients", count],
            ["Message length", `${message.length} characters`],
            ["Estimated total", money(quote.total_ngn ?? quote.total ?? quote.amount_ngn ?? quote.price_ngn)]
          ].map(([k,v]) => <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "9px 0", borderBottom: "1px solid #ffffff12", fontSize: 13 }}>
            <span style={{ color: "#bcaed0" }}>{k}</span><b>{v}</b>
          </div>)}
          <label style={{ display: "flex", gap: 9, alignItems: "flex-start", margin: "15px 0", fontSize: 12, lineHeight: 1.5, color: "#d9cfee" }}>
            <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} style={{ marginTop: 3 }}/>
            I confirm these recipients have agreed to receive this message and that the campaign follows applicable messaging rules.
          </label>
          <button onClick={sendSMS} disabled={sending || !consent} style={{ ...button, width: "100%", opacity: !consent ? .55 : 1 }}>
            <Send size={16} style={{ verticalAlign: "middle", marginRight: 8 }}/>
            {sending ? "Submitting…" : "Send bulk SMS"}
          </button>
          <p style={{ color: "#a99abb", fontSize: 11, lineHeight: 1.5 }}>
            Your final charge is calculated and validated by the secure server before sending.
          </p>
        </section>}

        {notice && <div style={{
          ...panel, padding: 12, borderColor: error ? "#be4565" : "#16865a",
          color: error ? "#fda4af" : "#86efac", fontSize: 13
        }}>
          {error ? <AlertCircle size={16} style={{ verticalAlign: "middle", marginRight: 7 }}/> :
            <CheckCircle2 size={16} style={{ verticalAlign: "middle", marginRight: 7 }}/>}
          {notice}
        </div>}

        <section style={panel}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <h3 style={{ margin: 0, display: "flex", gap: 8, alignItems: "center" }}>
              <Clock3 size={18} color="#c084fc"/> Recent campaigns
            </h3>
            <button onClick={loadHistory} style={{ ...button, padding: "8px 10px", fontSize: 11 }}>
              <RefreshCw size={13}/> Refresh
            </button>
          </div>
          {history.length ? history.map((item, i) => (
            <div key={item.id || item.reference || i} style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              gap: 10, padding: "13px 0", borderBottom: "1px solid #ffffff12"
            }}>
              <div style={{ minWidth: 0 }}>
                <b style={{ fontSize: 13 }}>{item.sender_name || "SMS campaign"}</b>
                <div style={{ color: "#a99abb", fontSize: 11, marginTop: 4 }}>
                  {item.recipient_count ?? item.total_recipients ?? "—"} recipients · {item.reference || item.id || "Campaign"}
                </div>
                <small style={{ color: "#a99abb" }}>{item.created_at ? new Date(item.created_at).toLocaleString() : ""}</small>
              </div>
              <div style={{ textAlign: "right" }}>
                <b style={{ display: "block", fontSize: 12 }}>{money(item.amount_ngn ?? item.total_ngn ?? item.amount)}</b>
                <Status value={item.status}/>
              </div>
            </div>
          )) : <p style={{ color: "#a99abb", fontSize: 12, textAlign: "center", padding: 18 }}>Your SMS campaigns will appear here.</p>}
        </section>

        <div style={{ ...panel, display: "flex", gap: 10, alignItems: "center", color: "#cbbce2", fontSize: 12 }}>
          <ShieldCheck color="#4ade80" size={22}/>
          <span>Protect your sender identity. Only message people who have agreed to receive your SMS.</span>
        </div>
        <Link to="/dashboard" style={{ color: "#c4b5fd", textDecoration: "none", fontSize: 12 }}>← Back to dashboard</Link>
      </div>
    </InnerPage>
  );
}
