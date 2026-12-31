
import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock3,
  ShieldCheck,
  Handshake,
  Copy
} from "lucide-react";

import { adminSupabase } from "../lib/adminSupabase";

const ADMIN_EMAIL = "developer.mosco.dev@gmail.com";

const moneyDate = value =>
  value
    ? new Date(value).toLocaleString("en-NG")
    : "—";

const statusLabel = value =>
  String(value || "pending").toUpperCase();

function generateAffiliateCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const values = new Uint8Array(8);

  window.crypto.getRandomValues(values);

  return "MOS" + Array.from(values)
    .map(value => alphabet[value % alphabet.length])
    .join("");
}

export default function AdminAffiliateApplications() {
  const [applications, setApplications] = useState([]);
  const [filter, setFilter] = useState("pending");
  const [selected, setSelected] = useState(null);
  const [adminNote, setAdminNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const verifyAdmin = useCallback(async () => {
    const { data, error } = await adminSupabase.auth.getUser();

    if (error) throw error;

    const user = data?.user;

    if (
      user?.email?.toLowerCase() !== ADMIN_EMAIL ||
      user?.app_metadata?.role !== "admin"
    ) {
      throw new Error("Administrator access is required.");
    }

    return user;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setMessage("");

    try {
      await verifyAdmin();

      let request = adminSupabase
        .from("affiliate_applications")
        .select(
          "id,user_id,full_name,phone,whatsapp,email,reason,interest,country,state,local_area,terms_accepted,terms_version,payout_account_name,bank_name,bank_code,account_number,status,affiliate_code,admin_note,reviewed_by,reviewed_at,created_at,updated_at"
        )
        .order("created_at", { ascending: false })
        .limit(500);

      if (filter !== "all") {
        request = request.eq("status", filter);
      }

      const { data, error } = await request;

      if (error) throw error;

      setApplications(data || []);

      if (selected) {
        const refreshed = (data || []).find(
          item => item.id === selected.id
        );

        if (refreshed) {
          setSelected(refreshed);
          setAdminNote(refreshed.admin_note || "");
        } else {
          setSelected(null);
          setAdminNote("");
        }
      }
    } catch (error) {
      setMessage(
        error.message || "Could not load affiliate applications."
      );
    } finally {
      setLoading(false);
    }
  }, [filter, selected, verifyAdmin]);

  useEffect(() => {
    load();
  }, [filter]);

  function openApplication(application) {
    setSelected(application);
    setAdminNote(application.admin_note || "");
    setMessage("");
  }

  async function reviewApplication(nextStatus) {
    if (!selected || busy) return;

    if (!["approved", "rejected", "pending"].includes(nextStatus)) {
      return;
    }

    if (
      nextStatus === "rejected" &&
      !adminNote.trim()
    ) {
      setMessage("Add a short reason before rejecting this application.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const admin = await verifyAdmin();

      let affiliateCode = selected.affiliate_code || null;

      if (nextStatus === "approved" && !affiliateCode) {
        affiliateCode = generateAffiliateCode();
      }

      const update = {
        status: nextStatus,
        admin_note: adminNote.trim() || null,
        reviewed_by: admin.id,
        reviewed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        affiliate_code:
          nextStatus === "approved"
            ? affiliateCode
            : selected.affiliate_code || null
      };

      const { data, error } = await adminSupabase
        .from("affiliate_applications")
        .update(update)
        .eq("id", selected.id)
        .select(
          "id,user_id,full_name,email,status,affiliate_code,admin_note,reviewed_at"
        )
        .single();

      if (error) throw error;

      setMessage(
        nextStatus === "approved"
          ? "Application approved and affiliate code issued."
          : nextStatus === "rejected"
            ? "Application rejected."
            : "Application returned to pending review."
      );

      setSelected({
        ...selected,
        ...data
      });

      await load();
    } catch (error) {
      setMessage(
        error.message || "Could not update this application."
      );
    } finally {
      setBusy(false);
    }
  }

  const count = status =>
    applications.filter(item => item.status === status).length;

  return (
    <main className="maa-page">
      <header className="maa-header">
        <div>
          <Link to="/admin" className="maa-back">
            <ArrowLeft size={16} />
            Admin dashboard
          </Link>

          <span className="maa-eyebrow">
            MOSCAT BUSINESS MANAGEMENT
          </span>

          <h1>Affiliate applications</h1>

          <p>
            Review applicants and manage affiliate programme approvals.
          </p>
        </div>

        <button
          type="button"
          className="maa-button maa-secondary"
          onClick={load}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      {message && (
        <div className="maa-notice" role="status">
          {message}
        </div>
      )}

      <section className="maa-stats">
        <article>
          <Clock3 size={19} />
          <small>Pending in view</small>
          <strong>{count("pending")}</strong>
        </article>

        <article>
          <CheckCircle2 size={19} />
          <small>Approved in view</small>
          <strong>{count("approved")}</strong>
        </article>

        <article>
          <XCircle size={19} />
          <small>Rejected in view</small>
          <strong>{count("rejected")}</strong>
        </article>

        <article>
          <Handshake size={19} />
          <small>Applications loaded</small>
          <strong>{applications.length}</strong>
        </article>
      </section>

      <section className="maa-panel">
        <div className="maa-panel-heading">
          <div>
            <span>APPLICATION REGISTER</span>
            <h2>Submitted applications</h2>
          </div>

          <select
            value={filter}
            onChange={event => {
              setSelected(null);
              setFilter(event.target.value);
            }}
          >
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="all">All applications</option>
          </select>
        </div>

        {loading ? (
          <div className="maa-empty">
            Loading applications…
          </div>
        ) : !applications.length ? (
          <div className="maa-empty">
            No applications found in this category.
          </div>
        ) : (
          <div className="maa-list">
            {applications.map(application => (
              <button
                type="button"
                key={application.id}
                className={
                  "maa-list-item" +
                  (selected?.id === application.id
                    ? " selected"
                    : "")
                }
                onClick={() => openApplication(application)}
              >
                <span className="maa-avatar">
                  {(application.full_name || "M")
                    .trim()
                    .slice(0, 1)
                    .toUpperCase()}
                </span>

                <span className="maa-list-copy">
                  <b>{application.full_name || "Applicant"}</b>
                  <small>{application.email || "No email"}</small>
                  <small>
                    Submitted {moneyDate(application.created_at)}
                  </small>
                </span>

                <span
                  className={
                    "maa-status " +
                    String(application.status || "pending")
                  }
                >
                  {statusLabel(application.status)}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {selected && (
        <section className="maa-panel maa-detail">
          <div className="maa-panel-heading">
            <div>
              <span>APPLICATION DETAILS</span>
              <h2>{selected.full_name}</h2>
              <p>{selected.email}</p>
            </div>

            <span
              className={
                "maa-status " +
                String(selected.status || "pending")
              }
            >
              {statusLabel(selected.status)}
            </span>
          </div>

          <div className="maa-information">
            <div>
              <small>PHONE</small>
              <b>{selected.phone || "—"}</b>
            </div>

            <div>
              <small>WHATSAPP</small>
              <b>{selected.whatsapp || "—"}</b>
            </div>

            <div>
              <small>COUNTRY</small>
              <b>{selected.country || "—"}</b>
            </div>

            <div>
              <small>STATE</small>
              <b>{selected.state || "—"}</b>
            </div>

            <div>
              <small>LOCAL AREA</small>
              <b>{selected.local_area || "—"}</b>
            </div>

            <div>
              <small>SUBMITTED</small>
              <b>{moneyDate(selected.created_at)}</b>
            </div>
          </div>

          <div className="maa-answer">
            <small>WHY THE APPLICANT WANTS TO JOIN</small>
            <p>{selected.reason || "Not provided."}</p>
          </div>

          <div className="maa-answer">
            <small>PROMOTION INTEREST</small>
            <p>{selected.interest || "Not provided."}</p>
          </div>

          <div className="maa-bank">
            <h3>PAYOUT ACCOUNT DETAILS</h3>

            <div className="maa-information">
              <div>
                <small>ACCOUNT NAME</small>
                <b>{selected.payout_account_name || "—"}</b>
              </div>

              <div>
                <small>BANK</small>
                <b>{selected.bank_name || "—"}</b>
              </div>

              <div>
                <small>ACCOUNT NUMBER</small>
                <b>{selected.account_number || "—"}</b>
              </div>
            </div>

            <p className="maa-private-note">
              Sensitive identity numbers are not displayed on this page.
            </p>
          </div>

          <div className="maa-terms">
            <ShieldCheck size={18} />
            <span>
              Terms accepted: {selected.terms_accepted ? "Yes" : "No"}
              {" · "}
              Version: {selected.terms_version || "—"}
            </span>
          </div>

          {selected.affiliate_code && (
            <div className="maa-code">
              <div>
                <small>ISSUED AFFILIATE CODE</small>
                <strong>{selected.affiliate_code}</strong>
              </div>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(
                    selected.affiliate_code
                  );
                  setMessage("Affiliate code copied.");
                }}
              >
                <Copy size={15} />
                Copy
              </button>
            </div>
          )}

          <label className="maa-note-label">
            Administrator note
            <textarea
              rows={4}
              maxLength={1000}
              value={adminNote}
              onChange={event => setAdminNote(event.target.value)}
              placeholder="Add review notes or rejection reason…"
            />
          </label>

          <div className="maa-actions">
            <button
              type="button"
              className="maa-button maa-approve"
              disabled={busy || selected.status === "approved"}
              onClick={() => reviewApplication("approved")}
            >
              <CheckCircle2 size={17} />
              {busy ? "Saving…" : "Approve application"}
            </button>

            <button
              type="button"
              className="maa-button maa-reject"
              disabled={busy || selected.status === "rejected"}
              onClick={() => reviewApplication("rejected")}
            >
              <XCircle size={17} />
              Reject application
            </button>

            <button
              type="button"
              className="maa-button maa-secondary"
              disabled={busy || selected.status === "pending"}
              onClick={() => reviewApplication("pending")}
            >
              Return to pending
            </button>
          </div>

          {selected.reviewed_at && (
            <p className="maa-reviewed">
              Last reviewed: {moneyDate(selected.reviewed_at)}
            </p>
          )}
        </section>
      )}

      <style>{`
        .maa-page {
          min-height: 100vh;
          padding: 26px;
          color: #f7f2ff;
          background: #0b0711;
          font-family: inherit;
        }

        .maa-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 18px;
          margin-bottom: 24px;
        }

        .maa-back {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: #c7a7ff;
          text-decoration: none;
          font-size: 13px;
          margin-bottom: 20px;
        }

        .maa-eyebrow,
        .maa-panel-heading > div > span {
          display: block;
          color: #a98bd0;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .maa-header h1 {
          font-size: clamp(25px, 4vw, 36px);
          margin: 8px 0;
        }

        .maa-header p,
        .maa-panel-heading p {
          color: #a99db7;
          margin: 0;
          font-size: 13px;
        }

        .maa-button {
          min-height: 42px;
          padding: 10px 15px;
          border: 1px solid #46345b;
          border-radius: 10px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          font-weight: 700;
          cursor: pointer;
          color: #fff;
          background: #21152e;
        }

        .maa-button:disabled {
          opacity: .45;
          cursor: not-allowed;
        }

        .maa-secondary {
          background: #21152e;
          border-color: #4b3763;
        }

        .maa-notice {
          padding: 13px 15px;
          border: 1px solid #60477b;
          border-radius: 11px;
          background: #1c1426;
          color: #e4d3ff;
          margin-bottom: 18px;
          font-size: 13px;
        }

        .maa-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
          margin-bottom: 18px;
        }

        .maa-stats article {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 17px;
          border: 1px solid #30213e;
          border-radius: 13px;
          background: #15101d;
        }

        .maa-stats article svg {
          color: #c3a1ff;
        }

        .maa-stats small,
        .maa-information small,
        .maa-answer small,
        .maa-code small {
          color: #9b8ba9;
          font-size: 10px;
          letter-spacing: .7px;
          font-weight: 800;
        }

        .maa-stats strong {
          font-size: 25px;
        }

        .maa-panel {
          background: #15101d;
          border: 1px solid #30213e;
          border-radius: 16px;
          padding: 20px;
          margin-bottom: 18px;
          min-width: 0;
        }

        .maa-panel-heading {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 14px;
          margin-bottom: 18px;
        }

        .maa-panel-heading h2 {
          font-size: 20px;
          margin: 7px 0;
        }

        .maa-panel-heading select {
          max-width: 180px;
          background: #21172c;
          border: 1px solid #49345d;
          color: #fff;
          padding: 10px;
          border-radius: 9px;
        }

        .maa-empty {
          padding: 28px 10px;
          color: #a99db7;
          text-align: center;
          font-size: 13px;
        }

        .maa-list {
          display: grid;
          gap: 9px;
        }

        .maa-list-item {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 13px;
          text-align: left;
          color: #fff;
          background: #1c1426;
          border: 1px solid #342442;
          border-radius: 11px;
          cursor: pointer;
        }

        .maa-list-item.selected {
          border-color: #a47bd4;
          background: #241832;
        }

        .maa-avatar {
          width: 40px;
          height: 40px;
          flex: 0 0 40px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          color: #fff;
          background: #62428a;
          font-weight: 800;
        }

        .maa-list-copy {
          display: flex;
          flex: 1;
          min-width: 0;
          flex-direction: column;
          gap: 3px;
        }

        .maa-list-copy b {
          font-size: 13px;
        }

        .maa-list-copy small {
          color: #a99db7;
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .maa-status {
          flex: 0 0 auto;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: .5px;
          padding: 6px 8px;
          border-radius: 20px;
          background: #292033;
          color: #d7c5eb;
        }

        .maa-status.pending {
          color: #f6d58a;
          background: #3a2d1c;
        }

        .maa-status.approved {
          color: #9af0b5;
          background: #173326;
        }

        .maa-status.rejected {
          color: #ffaaaa;
          background: #3b2027;
        }

        .maa-detail {
          scroll-margin-top: 20px;
        }

        .maa-information {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
          margin: 18px 0;
        }

        .maa-information > div {
          min-width: 0;
          padding: 12px;
          background: #1d1528;
          border: 1px solid #332440;
          border-radius: 10px;
        }

        .maa-information b {
          display: block;
          margin-top: 7px;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .maa-answer {
          padding: 14px;
          background: #1d1528;
          border: 1px solid #332440;
          border-radius: 10px;
          margin: 12px 0;
        }

        .maa-answer p {
          color: #e3d9ed;
          font-size: 13px;
          line-height: 1.7;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
          margin-bottom: 0;
        }

        .maa-bank {
          border-top: 1px solid #382747;
          padding-top: 15px;
          margin-top: 18px;
        }

        .maa-bank h3 {
          font-size: 12px;
          letter-spacing: 1px;
        }

        .maa-private-note,
        .maa-reviewed {
          color: #a99db7;
          font-size: 11px;
        }

        .maa-terms {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #c9b9d8;
          font-size: 12px;
          margin: 18px 0;
        }

        .maa-terms svg {
          color: #a98bd0;
          flex: 0 0 auto;
        }

        .maa-code {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 14px;
          margin: 14px 0;
          background: #1d1528;
          border: 1px solid #4c3960;
          border-radius: 11px;
        }

        .maa-code strong {
          display: block;
          margin-top: 5px;
          letter-spacing: 1.5px;
          font-size: 17px;
        }

        .maa-code button {
          display: flex;
          gap: 7px;
          align-items: center;
          color: #fff;
          background: #38264a;
          border: 1px solid #5c4374;
          border-radius: 8px;
          padding: 9px 12px;
        }

        .maa-note-label {
          display: grid;
          gap: 8px;
          margin-top: 20px;
          color: #d9cce7;
          font-size: 12px;
          font-weight: 700;
        }

        .maa-note-label textarea {
          width: 100%;
          box-sizing: border-box;
          min-height: 90px;
          resize: vertical;
          padding: 12px;
          border: 1px solid #49345d;
          border-radius: 10px;
          color: #fff;
          background: #100b17;
          font: inherit;
        }

        .maa-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
          margin-top: 16px;
        }

        .maa-approve {
          background: #17432d;
          border-color: #286c48;
          color: #a9f2c1;
        }

        .maa-reject {
          background: #48232c;
          border-color: #743745;
          color: #ffb6bd;
        }

        @media (max-width: 700px) {
          .maa-page {
            padding: 16px;
          }

          .maa-header {
            flex-direction: column;
          }

          .maa-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .maa-panel {
            padding: 14px;
          }

          .maa-information {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .maa-list-item {
            align-items: flex-start;
            flex-wrap: wrap;
          }

          .maa-list-copy {
            width: calc(100% - 55px);
          }

          .maa-status {
            margin-left: 52px;
          }

          .maa-panel-heading {
            flex-wrap: wrap;
          }
        }
      `}</style>
    </main>
  );
}
