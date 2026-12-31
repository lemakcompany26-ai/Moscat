
import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, RefreshCw, Plus, Check, X, Trash2,
  ShieldCheck, Star, Pencil, Save, MessageSquare,
  Clock3, BadgeCheck
} from "lucide-react";
import { adminSupabase as supabase } from "../lib/adminSupabase";

import "./AdminReviews.css";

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
  status: "pending",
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
    const { data, error } = await supabase.functions.invoke(
      "moscat-reviews",
      { method: "PATCH", body }
    );

    if (error) throw error;
    if (!data?.success) {
      throw new Error(data?.message || "Review operation failed.");
    }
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

  useEffect(() => {
    load();
  }, [load]);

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
      setMessage(
        editing
          ? "Review updated successfully."
          : "Review created successfully."
      );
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
      await request({
        action: "update",
        id: review.id,
        ...patch
      });
      setMessage("Review updated.");
      await load();
    } catch (error) {
      setMessage(error.message || "Could not update review.");
    }
  }

  async function removeReview(review) {
    if (!window.confirm("Permanently delete this review?")) return;

    try {
      await request({
        action: "delete",
        id: review.id
      });
      setMessage("Review deleted.");
      await load();
    } catch (error) {
      setMessage(error.message || "Could not delete review.");
    }
  }

  const count = key =>
    reviews.filter(review => review.status === key).length;

  const initials = value =>
    String(value || "M")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(part => part[0]?.toUpperCase() || "")
      .join("");

  return (
    <div className="mar-page">
      <header className="mar-header">
        <div>
          <Link to="/admin" className="mar-back">
            <ArrowLeft size={15} /> Admin dashboard
          </Link>
          <span className="mar-eyebrow">CUSTOMER EXPERIENCE</span>
          <h1>Reviews & feedback</h1>
          <p>
            Manage customer feedback, verification and public
            review visibility.
          </p>
        </div>

        <button
          type="button"
          className="mar-button mar-button-ghost"
          onClick={load}
          disabled={loading}
        >
          <RefreshCw size={15} />
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      {message && (
        <div className="mar-notice" role="status">
          {message}
        </div>
      )}

      <section className="mar-stats">
        <article>
          <span><MessageSquare size={17} /></span>
          <small>ALL LOADED</small>
          <strong>{reviews.length}</strong>
        </article>
        <article>
          <span><Clock3 size={17} /></span>
          <small>PENDING</small>
          <strong>{count("pending")}</strong>
        </article>
        <article>
          <span><BadgeCheck size={17} /></span>
          <small>APPROVED</small>
          <strong>{count("approved")}</strong>
        </article>
        <article>
          <span><X size={17} /></span>
          <small>REJECTED</small>
          <strong>{count("rejected")}</strong>
        </article>
      </section>

      <section className="mar-panel">
        <div className="mar-panel-heading">
          <div>
            <span>{editing ? "EDIT CUSTOMER REVIEW" : "NEW CUSTOMER REVIEW"}</span>
            <h2>{editing ? "Update review" : "Create a review"}</h2>
            <p>
              Only publish genuine feedback that MOSCAT is authorised
              to display.
            </p>
          </div>

          {editing && (
            <button
              type="button"
              className="mar-button mar-button-ghost"
              onClick={startCreate}
            >
              Cancel edit
            </button>
          )}
        </div>

        <form className="mar-form" onSubmit={save}>
          <label>
            Customer name
            <input
              required
              minLength={2}
              maxLength={80}
              value={form.author_name}
              onChange={event => setForm({
                ...form,
                author_name: event.target.value
              })}
            />
          </label>

          <label>
            Customer role
            <input
              maxLength={80}
              placeholder="Optional"
              value={form.author_role}
              onChange={event => setForm({
                ...form,
                author_role: event.target.value
              })}
            />
          </label>

          <label>
            Service
            <select
              value={form.service_category}
              onChange={event => setForm({
                ...form,
                service_category: event.target.value
              })}
            >
              {categories.map(category => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </label>

          <label>
            Rating
            <select
              value={form.rating}
              onChange={event => setForm({
                ...form,
                rating: Number(event.target.value)
              })}
            >
              {[5, 4, 3, 2, 1].map(number => (
                <option value={number} key={number}>
                  {number} stars
                </option>
              ))}
            </select>
          </label>

          <label>
            Publication status
            <select
              value={form.status}
              onChange={event => setForm({
                ...form,
                status: event.target.value
              })}
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved — publish</option>
              <option value="rejected">Rejected</option>
            </select>
          </label>

          <label className="mar-check-field">
            <input
              type="checkbox"
              checked={form.is_verified}
              onChange={event => setForm({
                ...form,
                is_verified: event.target.checked
              })}
            />
            <span>
              <b>Verified customer</b>
              <small>Use only when verification is supported.</small>
            </span>
          </label>

          <label className="mar-full">
            Review content
            <textarea
              required
              minLength={15}
              maxLength={1200}
              rows={5}
              value={form.content}
              onChange={event => setForm({
                ...form,
                content: event.target.value
              })}
            />
          </label>

          <div className="mar-form-actions mar-full">
            <button
              type="submit"
              className="mar-button mar-button-primary"
              disabled={saving}
            >
              <Save size={16} />
              {saving
                ? "Saving…"
                : editing
                  ? "Save changes"
                  : "Create review"}
            </button>
          </div>
        </form>
      </section>

      <section className="mar-panel">
        <div className="mar-panel-heading mar-list-heading">
          <div>
            <span>MODERATION CENTRE</span>
            <h2>Submitted reviews</h2>
            <p>Approve, reject, edit or remove submitted feedback.</p>
          </div>

          <select
            className="mar-filter"
            value={status}
            onChange={event => setStatus(event.target.value)}
          >
            <option value="all">All reviews</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {loading ? (
          <div className="mar-empty">Loading reviews…</div>
        ) : reviews.length === 0 ? (
          <div className="mar-empty">
            No reviews found in this category.
          </div>
        ) : (
          <div className="mar-review-list">
            {reviews.map(review => (
              <article className="mar-review" key={review.id}>
                <div className="mar-review-avatar">
                  {initials(review.author_name)}
                </div>

                <div className="mar-review-main">
                  <div className="mar-review-top">
                    <div>
                      <h3>{review.author_name}</h3>
                      <small>
                        {review.author_role || "MOSCAT customer"}
                      </small>
                    </div>

                    <span className={"mar-status " + review.status}>
                      {review.status}
                    </span>
                  </div>

                  <p className="mar-review-content">
                    {review.content}
                  </p>

                  <div className="mar-review-meta">
                    <span>{review.service_category}</span>
                    <span className="mar-rating">
                      <Star size={13} fill="currentColor" />
                      {review.rating}/5
                    </span>
                    <span>
                      {review.created_at
                        ? new Date(review.created_at).toLocaleDateString()
                        : "Date unavailable"}
                    </span>
                    {review.is_verified && (
                      <span className="mar-verified">
                        <ShieldCheck size={13} /> Verified
                      </span>
                    )}
                  </div>

                  <div className="mar-review-actions">
                    {review.status !== "approved" && (
                      <button
                        type="button"
                        className="mar-action approve"
                        onClick={() => changeReview(
                          review,
                          { status: "approved" }
                        )}
                      >
                        <Check size={14} /> Approve
                      </button>
                    )}

                    {review.status !== "rejected" && (
                      <button
                        type="button"
                        className="mar-action reject"
                        onClick={() => changeReview(
                          review,
                          { status: "rejected" }
                        )}
                      >
                        <X size={14} /> Reject
                      </button>
                    )}

                    <button
                      type="button"
                      className="mar-action edit"
                      onClick={() => startEdit(review)}
                    >
                      <Pencil size={14} /> Edit
                    </button>

                    <button
                      type="button"
                      className="mar-action delete"
                      onClick={() => removeReview(review)}
                    >
                      <Trash2 size={14} /> Delete
                    </button>

                    <button
                      type="button"
                      className="mar-action verify"
                      onClick={() => changeReview(
                        review,
                        { is_verified: !review.is_verified }
                      )}
                    >
                      <ShieldCheck size={14} />
                      {review.is_verified
                        ? "Remove verified"
                        : "Mark verified"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
