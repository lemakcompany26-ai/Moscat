
import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import "./AdminManualDeposits.css";

export default function AdminManualDeposits() {
  const [deposits, setDeposits] = useState([]);
  const [profiles, setProfiles] = useState({});
  const [filter, setFilter] = useState("pending");
  const [notes, setNotes] = useState({});
  const [receiptUrls, setReceiptUrls] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState("");

  const money = (value) =>
    `₦${Number(value || 0).toLocaleString("en-NG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const loadDeposits = useCallback(async () => {
    setLoading(true);
    setMessage("");

    let query = supabase
      .from("manual_wallet_deposits")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);

    if (filter !== "all") query = query.eq("status", filter);

    const { data, error } = await query;

    if (error) {
      setMessage(error.message);
      setDeposits([]);
      setLoading(false);
      return;
    }

    const rows = data || [];
    setDeposits(rows);

    const userIds = [...new Set(rows.map((item) => item.user_id))];

    if (userIds.length) {
      const { data: users } = await supabase
        .from("profiles")
        .select("id,full_name,username,email")
        .in("id", userIds);

      const map = {};
      (users || []).forEach((profile) => {
        map[profile.id] = profile;
      });
      setProfiles(map);
    }

    const paths = rows.filter((item) => item.receipt_path);

    const signedEntries = await Promise.all(
      paths.map(async (item) => {
        const { data: signed, error: signError } = await supabase.storage
          .from("manual-payment-receipts")
          .createSignedUrl(item.receipt_path, 3600);

        return [
          item.id,
          signError ? null : signed?.signedUrl || null,
        ];
      })
    );

    setReceiptUrls(Object.fromEntries(signedEntries));
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    loadDeposits();
  }, [loadDeposits]);

  async function reviewDeposit(deposit, decision) {
    const action = decision === "approve" ? "approve" : "reject";

    const confirmed = window.confirm(
      decision === "approve"
        ? `Approve ${money(deposit.amount)} and credit this customer's wallet?`
        : `Reject this ${money(deposit.amount)} deposit submission?`
    );

    if (!confirmed) return;

    setBusyId(deposit.id);
    setMessage("");

    const { data, error } = await supabase.rpc(
      "moscat_review_manual_deposit",
      {
        p_deposit_id: deposit.id,
        p_decision: action,
        p_admin_note: notes[deposit.id]?.trim() || null,
      }
    );

    if (error) {
      setMessage(error.message);
    } else {
      setMessage(
        data?.status === "approved"
          ? "Deposit approved and wallet credited successfully."
          : "Deposit rejected."
      );
      await loadDeposits();
    }

    setBusyId(null);
  }

  return (
    <InnerPage title="Manual Deposits" subtitle="Review OPay and PalmPay transfers">
      <div className="mos-admin-deposits">
        <div className="mos-admin-deposit-top">
          <div>
            <span className="mos-admin-deposit-label">PAYMENT CONTROL</span>
            <h2>Transfer submissions</h2>
            <p>Verify each transfer against your actual account statement before approval.</p>
          </div>

          <button
            type="button"
            className="mos-admin-refresh"
            onClick={loadDeposits}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        <div className="mos-admin-filter">
          {["pending", "approved", "rejected", "all"].map((status) => (
            <button
              type="button"
              key={status}
              className={filter === status ? "active" : ""}
              onClick={() => setFilter(status)}
            >
              {status === "all"
                ? "All submissions"
                : status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        {message && (
          <div className="mos-admin-deposit-message" role="status">
            {message}
          </div>
        )}

        {loading ? (
          <p className="mos-admin-empty">Loading submissions...</p>
        ) : deposits.length === 0 ? (
          <p className="mos-admin-empty">No submissions found.</p>
        ) : (
          <div className="mos-admin-deposit-list">
            {deposits.map((deposit) => {
              const profile = profiles[deposit.user_id];

              return (
                <article className="mos-admin-deposit-card" key={deposit.id}>
                  <div className="mos-admin-deposit-card-head">
                    <div>
                      <span className="mos-admin-deposit-label">
                        {deposit.provider?.toUpperCase()} TRANSFER
                      </span>
                      <h3>{money(deposit.amount)}</h3>
                    </div>

                    <span
                      className={`mos-admin-deposit-status ${deposit.status}`}
                    >
                      {deposit.status}
                    </span>
                  </div>

                  <div className="mos-admin-deposit-details">
                    <p>
                      <span>Customer</span>
                      <strong>
                        {profile?.full_name ||
                          profile?.username ||
                          "Customer"}
                      </strong>
                    </p>

                    <p>
                      <span>Email</span>
                      <strong>{profile?.email || "Not available"}</strong>
                    </p>

                    <p>
                      <span>Transfer reference</span>
                      <strong>{deposit.transfer_reference}</strong>
                    </p>

                    <p>
                      <span>Sender name</span>
                      <strong>{deposit.sender_name || "Not supplied"}</strong>
                    </p>

                    <p>
                      <span>Submitted</span>
                      <strong>
                        {new Date(deposit.created_at).toLocaleString()}
                      </strong>
                    </p>
                  </div>

                  {receiptUrls[deposit.id] && (
                    <a
                      className="mos-admin-receipt-link"
                      href={receiptUrls[deposit.id]}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View uploaded receipt
                    </a>
                  )}

                  {deposit.status === "pending" && (
                    <div className="mos-admin-review">
                      <label>
                        Admin note
                        <textarea
                          value={notes[deposit.id] || ""}
                          onChange={(e) =>
                            setNotes((current) => ({
                              ...current,
                              [deposit.id]: e.target.value,
                            }))
                          }
                          placeholder="Optional review note..."
                          rows={2}
                        />
                      </label>

                      <div className="mos-admin-review-actions">
                        <button
                          type="button"
                          className="mos-admin-approve"
                          disabled={busyId === deposit.id}
                          onClick={() => reviewDeposit(deposit, "approve")}
                        >
                          {busyId === deposit.id
                            ? "Processing..."
                            : "Approve & credit"}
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
                      Admin note: {deposit.admin_note}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </InnerPage>
  );
}
