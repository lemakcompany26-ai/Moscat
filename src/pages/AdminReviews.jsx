
import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import {
  ArrowLeft, RefreshCw, Plus, Check, X, Trash2,
  ShieldCheck, Star, Pencil, Save
} from "lucide-react";

const categories = [
  "SMS OTP", "Email OTP", "API", "Child Panel", "Virtual Card",
  "Proxy", "Number Rentals", "Travel eSIM", "Bills", "Other"
];

const blank = {
  author_name: "",
  author_role: "",
  service_category: "SMS OTP",
  rating: 5,
  content: "",
  status: "approved",
  is_verified: false
};

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);

  const request = async body => {
    const { data, error } = await supabase.functions.invoke("moscat-reviews", {
      method: "PATCH",
      body
    });
    if (error) throw error;
    if (!data?.success) throw new Error(data?.message || "Review operation failed.");
    return data;
  };

  const load = useCallback(async () => {
    setLoading(true);
    setMessage("");
    try {
      const data = await request({
        action: "list",
        status: status === "all" ? "" : status
      });
      setReviews(data.reviews || []);
    } catch (error) {
      setMessage(error.message || "Could not load reviews.");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => { load(); }, [load]);

  function startCreate() {
    setEditing(null);
    setForm(blank);
    setMessage("");
  }

  function startEdit(review) {
    setEditing(review.id);
    setForm({
      author_name: review.author_name || "",
      author_role: review.author_role || "",
      service_category: review.service_category || "Other",
      rating: Number(review.rating || 5),
      content: review.content || "",
      status: review.status || "pending",
      is_verified: Boolean(review.is_verified)
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const body = {
        action: editing ? "update" : "create",
        ...(editing ? { id: editing } : {}),
        ...form,
        rating: Number(form.rating)
      };
      await request(body);
      setMessage(editing ? "Review updated successfully." : "Review created successfully.");
      setEditing(null);
      setForm(blank);
      await load();
    } catch (error) {
      setMessage(error.message || "Could not save review.");
    } finally {
      setSaving(false);
    }
  }

  async function changeReview(review, patch) {
    setMessage("");
    try {
      await request({ action: "update", id: review.id, ...patch });
      setMessage("Review updated.");
      await load();
    } catch (error) {
      setMessage(error.message || "Could not update review.");
    }
  }

  async function removeReview(review) {
    if (!window.confirm("Permanently delete this review?")) return;
    try {
      await request({ action: "delete", id: review.id });
      setMessage("Review deleted.");
      await load();
    } catch (error) {
      setMessage(error.message || "Could not delete review.");
    }
  }

  const count = key => reviews.filter(r => r.status === key).length;

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <Link to="/admin" style={styles.back}><ArrowLeft size={16}/> Admin dashboard</Link>
          <h1 style={styles.heading}>Customer reviews</h1>
          <p style={styles.muted}>Create, moderate and publish MOSCAT customer feedback.</p>
        </div>
        <button style={styles.secondary} onClick={load} disabled={loading}>
          <RefreshCw size={15}/> Refresh
        </button>
      </header>

      {message && <div style={styles.notice} role="status">{message}</div>}

      <section style={styles.stats}>
        <div style={styles.stat}><small>ALL LOADED</small><b>{reviews.length}</b></div>
        <div style={styles.stat}><small>PENDING</small><b>{count("pending")}</b></div>
        <div style={styles.stat}><small>APPROVED</small><b>{count("approved")}</b></div>
        <div style={styles.stat}><small>REJECTED</small><b>{count("rejected")}</b></div>
      </section>

      <section style={styles.panel}>
        <div style={styles.panelHead}>
          <div>
            <span style={styles.eyebrow}>{editing ? "EDIT REVIEW" : "ADD CUSTOMER REVIEW"}</span>
            <h2 style={styles.subheading}>{editing ? "Update review" : "Create a review"}</h2>
          </div>
          {editing && <button style={styles.secondary} onClick={startCreate}>Cancel edit</button>}
        </div>

        <form onSubmit={save} style={styles.form}>
          <label style={styles.field}>Customer name
            <input required minLength={2} maxLength={80} value={form.author_name}
              onChange={e => setForm({ ...form, author_name: e.target.value })}/>
          </label>
          <label style={styles.field}>Customer role (optional)
            <input maxLength={80} value={form.author_role}
              onChange={e => setForm({ ...form, author_role: e.target.value })}/>
          </label>
          <label style={styles.field}>Service
            <select value={form.service_category}
              onChange={e => setForm({ ...form, service_category: e.target.value })}>
              {categories.map(c => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label style={styles.field}>Rating
            <select value={form.rating}
              onChange={e => setForm({ ...form, rating: Number(e.target.value) })}>
              {[5,4,3,2,1].map(n => <option value={n} key={n}>{n} stars</option>)}
            </select>
          </label>
          <label style={styles.field}>Publication status
            <select value={form.status}
              onChange={e => setForm({ ...form, status: e.target.value })}>
              <option value="pending">Pending</option>
              <option value="approved">Approved — publish</option>
              <option value="rejected">Rejected</option>
            </select>
          </label>
          <label style={{ ...styles.field, justifyContent: "center" }}>
            <span>Verified customer badge</span>
            <input type="checkbox" checked={form.is_verified}
              onChange={e => setForm({ ...form, is_verified: e.target.checked })}/>
          </label>
          <label style={{ ...styles.field, gridColumn: "1 / -1" }}>Review content
            <textarea required minLength={15} maxLength={1200} rows={4}
              value={form.content}
              onChange={e => setForm({ ...form, content: e.target.value })}/>
          </label>
          <button type="submit" style={styles.primary} disabled={saving}>
            {saving ? "Saving…" : <><Save size={16}/> {editing ? "Save changes" : "Create review"}</>}
          </button>
        </form>
      </section>

      <section style={styles.panel}>
        <div style={styles.panelHead}>
          <div><span style={styles.eyebrow}>REVIEW MODERATION</span><h2 style={styles.subheading}>Submitted reviews</h2></div>
          <select style={styles.filter} value={status} onChange={e => setStatus(e.target.value)}>
            <option value="all">All reviews</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {loading ? <p style={styles.muted}>Loading reviews…</p> :
          reviews.length === 0 ? <p style={styles.muted}>No reviews found in this category.</p> :
          <div style={{ overflowX: "auto" }}>
            <table style={styles.table}>
              <thead><tr>
                <th>Customer / review</th><th>Service</th><th>Rating</th>
                <th>Status</th><th>Verified</th><th>Actions</th>
              </tr></thead>
              <tbody>
                {reviews.map(review => (
                  <tr key={review.id}>
                    <td style={{ minWidth: 240 }}>
                      <b>{review.author_name}</b>
                      <small style={styles.rowSmall}>{review.author_role || "MOSCAT customer"}</small>
                      <p style={styles.reviewText}>{review.content}</p>
                    </td>
                    <td>{review.service_category}</td>
                    <td><span style={styles.rating}><Star size={14} fill="currentColor"/> {review.rating}/5</span></td>
                    <td><span style={styles.status(review.status)}>{review.status}</span></td>
                    <td>
                      <button style={styles.tiny} onClick={() => changeReview(review, { is_verified: !review.is_verified })}>
                        {review.is_verified ? <ShieldCheck size={16}/> : "Not verified"}
                      </button>
                    </td>
                    <td>
                      <div style={styles.actions}>
                        {review.status !== "approved" && <button title="Approve and publish" style={styles.iconButton} onClick={() => changeReview(review, { status: "approved" })}><Check size={16}/></button>}
                        {review.status !== "rejected" && <button title="Reject" style={styles.iconButton} onClick={() => changeReview(review, { status: "rejected" })}><X size={16}/></button>}
                        <button title="Edit" style={styles.iconButton} onClick={() => startEdit(review)}><Pencil size={16}/></button>
                        <button title="Delete" style={styles.deleteButton} onClick={() => removeReview(review)}><Trash2 size={16}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
      </section>
    </div>
  );
}

const styles = {
  page: { minHeight: "100vh", padding: "28px", background: "#f4f6fb", color: "#172746", fontFamily: "Inter,Arial,sans-serif" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 15, marginBottom: 25 },
  back: { display: "inline-flex", alignItems: "center", gap: 7, color: "#526078", textDecoration: "none", fontSize: 12 },
  heading: { margin: "12px 0 5px", fontSize: 28 },
  muted: { color: "#718098", fontSize: 13, lineHeight: 1.6 },
  notice: { padding: 13, marginBottom: 17, borderRadius: 9, background: "#e9f8f0", color: "#13784e", fontSize: 13 },
  stats: { display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 12, marginBottom: 18 },
  stat: { padding: 17, border: "1px solid #e5eaf2", borderRadius: 12, background: "white", display: "grid", gap: 8 },
  panel: { padding: 22, marginBottom: 20, border: "1px solid #e5eaf2", borderRadius: 14, background: "white" },
  panelHead: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 18 },
  eyebrow: { color: "#2457d6", fontSize: 10, fontWeight: 800, letterSpacing: 1 },
  subheading: { margin: "7px 0 0", fontSize: 19 },
  form: { display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 13 },
  field: { display: "grid", gap: 7, color: "#526078", fontSize: 12 },
  primary: { display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, width: "fit-content", padding: "12px 17px", border: 0, borderRadius: 9, background: "#2457d6", color: "white", fontWeight: 700, cursor: "pointer" },
  secondary: { display: "inline-flex", alignItems: "center", gap: 7, padding: "10px 13px", border: "1px solid #dce3ef", borderRadius: 8, background: "white", color: "#34435d", cursor: "pointer" },
  filter: { padding: 10, border: "1px solid #dce3ef", borderRadius: 8, background: "white" },
  table: { width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 12 },
  rowSmall: { display: "block", marginTop: 4, color: "#8793a6", fontSize: 10 },
  reviewText: { maxWidth: 360, color: "#64728a", lineHeight: 1.6, whiteSpace: "normal" },
  rating: { display: "inline-flex", alignItems: "center", gap: 4, color: "#d39117", fontWeight: 700 },
  status: value => ({ display: "inline-block", padding: "5px 8px", borderRadius: 20, background: value === "approved" ? "#e8f8ef" : value === "rejected" ? "#fff0f0" : "#fff7e5", color: value === "approved" ? "#13834f" : value === "rejected" ? "#bd3636" : "#98630b", fontSize: 10, fontWeight: 800 }),
  actions: { display: "flex", flexWrap: "wrap", gap: 5 },
  iconButton: { display: "grid", placeItems: "center", padding: 8, border: "1px solid #dce3ef", borderRadius: 7, background: "white", color: "#2457d6", cursor: "pointer" },
  deleteButton: { display: "grid", placeItems: "center", padding: 8, border: "1px solid #f3cccc", borderRadius: 7, background: "#fff7f7", color: "#c13b3b", cursor: "pointer" },
  tiny: { display: "inline-flex", alignItems: "center", gap: 4, border: 0, background: "transparent", color: "#168456", cursor: "pointer" }
};

