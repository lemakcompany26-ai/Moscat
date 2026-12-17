
import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import "./AdminManualDeposits.css";

const BUCKET = "manual-payment-receipts";

export default function AdminManualDeposits() {
  const [deposits, setDeposits] = useState([]);
  const [profiles, setProfiles] = useState({});
  const [receiptUrls, setReceiptUrls] = useState({});
  const [filter, setFilter] = useState("pending");
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");

  const loadDeposits = useCallback(async () => {
    setLoading(true);
    setMessage("");

    try {
      const { data, error } = await supabase
        .from("manual_wallet_deposits")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      const rows = data || [];
      setDeposits(rows);

      const userIds = [...new Set(rows.map((item) => item.user_id).filter(Boolean))];

      if (userIds.length) {
        const { data: profileRows, error: profileError } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", userIds);

        if (!profileError) {
          const map = {};
          (profileRows || []).forEach((profile) => {
            map[profile.id] = profile;
          });
          setProfiles(map);
        }
      }

      const urls = {};
      await Promise.all(
        rows.map(async (item) => {
          const path = item.receipt_path || item.receipt_file_path;
          if (!path) return;

          const { data: signed, error: signError } = await supabase.storage
            .from(BUCKET)
            .createSignedUrl(path, 3600);

          if (!signError && signed?.signedUrl) {
            urls[item.id] = signed.signedUrl;
          }
        })
      );

      setReceiptUrls(urls);
    } catch (error) {
      setMessage(error.message || "Unable to load deposit requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDeposits();
  }, [loadDeposits]);

  const visibleDeposits =
    filter === "all"
      ? deposits
      : deposits.filter((item) => item.status === filter);

  const reviewDeposit = async (deposit, decision) => {
    const note = (notes[deposit.id] || "").trim();

    if (decision === "reject" && !note) {
      setMessage("Please enter a reason before rejecting this deposit.");
      return;
    }

    const confirmed = window.confirm(
      `${decision === "approve" ? "Approve" : "Reject"} this ₦${Number(
        deposit.amount
      ).toLocaleString("en-NG")} deposit?`
    );

    if (!confirmed) return;

    setBusyId(deposit.id);
    setMessage("");

    try {
      const { error } = await supabase.rpc("moscat_review_manual_deposit", {
        p_deposit_id: deposit.id,
        p_decision: decision,
        p_admin_note: note || null,
      });

      if (error) throw error;

      setMessage(
        decision === "approve"
          ? "Deposit approved and wallet credited."
          : "Deposit rejected."
      );

      await loadDeposits();
    } catch (error) {
      setMessage(error.message || "The deposit review failed.");
    } finally {
      setBusyId("");
    }
  };

  const money = (amount) =>
    `₦${Number(amount || 0).toLocaleString("en-NG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const dateTime = (value) =>
    value
      ? new Date(value).toLocaleString("en-NG", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "—";

  return (
    <InnerPage title="Manual Deposits" subtitle="Review OPay and PalmPay wallet deposits.">
      <section className="mos-admin-deposits">
        <div className="mos-admin-deposit-top">
          <div>
            <span className="mos-admin-deposit-label">MOSCAT ADMIN</span>
            <h2>Deposit requests</h2>
            <p>Verify receipts and approve or reject pending wallet deposits.</p>
          </div>
          <button
            type="button"
            className="mos-admin-refresh"
            onClick={loadDeposits}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "↻ Refresh"}
          </button>
        </div>

        <div className="mos-admin-deposit-summary">
          <div>
            <span>Total requests</span>
            <strong>{deposits.length}</strong>
          </div>
          <div>
            <span>Pending</span>
            <strong>{deposits.filter((d) => d.status === "pending").length}</strong>
          </div>
          <div>
            <span>Approved</span>
            <strong>{deposits.filter((d) => d.status === "approved").length}</strong>
          </div>
        </div>

        <div className="mos-admin-filter">
          {["pending", "approved", "rejected", "all"].map((item) => (
            <button
              type="button"
              key={item}
              className={filter === item ? "active" : ""}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>

        {message && (
          <div className="mos-admin-deposit-message" role="status">
            {message}
          </div>
        )}

        {loading ? (
          <div className="mos-admin-empty">Loading deposit requests...</div>
        ) : visibleDeposits.length === 0 ? (
          <div className="mos-admin-empty">
            No {filter === "all" ? "" : filter} deposit requests found.
          </div>
        ) : (
          <div className="mos-admin-deposit-list">
            {visibleDeposits.map((deposit) => {
              const profile = profiles[deposit.user_id] || {};
              const provider = String(deposit.provider || "manual").toUpperCase();

              return (
                <article className="mos-admin-deposit-card" key={deposit.id}>
                  <div className="mos-admin-deposit-card-head">
                    <div>
                      <span className="mos-admin-deposit-label">{provider}</span>
                      <h3>{money(deposit.amount)}</h3>
                    </div>
                    <span
                      className={`mos-admin-deposit-status ${deposit.status || "pending"}`}
                    >
                      {deposit.status || "pending"}
                    </span>
                  </div>

                  <div className="mos-admin-deposit-details">
                    <p>
                      <span>Customer</span>
                      <strong>{profile.full_name || "MOSCAT user"}</strong>
                    </p>
                    <p>
                      <span>Email</span>
                      <strong>{profile.email || deposit.email || "—"}</strong>
                    </p>
                    <p>
                      <span>Reference</span>
                      <strong>{deposit.reference || deposit.id}</strong>
                    </p>
                    <p>
                      <span>Submitted</span>
                      <strong>{dateTime(deposit.created_at)}</strong>
                    </p>
                    <p>
                      <span>Deposit ID</span>
                      <strong>{deposit.id}</strong>
                    </p>
                  </div>

                  {receiptUrls[deposit.id] ? (
                    <a
                      className="mos-admin-receipt-link"
                      href={receiptUrls[deposit.id]}
                      target="_blank"
                      rel="noreferrer"
                    >
                      ↗ View payment receipt
                    </a>
                  ) : (
                    <p className="mos-admin-no-receipt">Receipt unavailable</p>
                  )}

                  {deposit.status === "pending" && (
                    <div className="mos-admin-review">
                      <label>
                        Admin note / rejection reason
                        <textarea
                          value={notes[deposit.id] || ""}
                          onChange={(event) =>
                            setNotes((current) => ({
                              ...current,
                              [deposit.id]: event.target.value,
                            }))
                          }
                          placeholder="Add a note (required when rejecting)..."
                        />
                      </label>

                      <div className="mos-admin-review-actions">
                        <button
                          type="button"
                          className="mos-admin-approve"
                          disabled={busyId === deposit.id}
                          onClick={() => reviewDeposit(deposit, "approve")}
                        >
                          {busyId === deposit.id ? "Processing..." : "Approve & credit"}
                        </button>
                        <button
                          type="button"
                          className="mos-admin-reject"
                          disabled={busyId === deposit.id}
                          onClick={() => reviewDeposit(deposit, "reject")}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  )}

                  {deposit.admin_note && (
                    <p className="mos-admin-existing-note">
                      **Admin note:** {deposit.admin_note}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </InnerPage>
  );
}
