
import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import "./ManualDeposit.css";

const BUCKET = "manual-payment-receipts";

export default function ManualDepositPanel() {
  const [user, setUser] = useState(null);
  const [provider, setProvider] = useState("opay");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [senderName, setSenderName] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [deposits, setDeposits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadDeposits();
  }, []);

  async function loadDeposits() {
    setLoading(true);

    const { data: auth } = await supabase.auth.getUser();
    const currentUser = auth?.user;

    setUser(currentUser);

    if (currentUser) {
      const { data, error } = await supabase
        .from("manual_wallet_deposits")
        .select("*")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(10);

      if (!error) setDeposits(data || []);
    }

    setLoading(false);
  }

  async function submitDeposit(e) {
    e.preventDefault();
    setMessage("");

    if (!user) {
      setMessage("Please sign in before submitting a transfer.");
      return;
    }

    const value = Number(amount);

    if (!Number.isFinite(value) || value < 100 || value > 5000000) {
      setMessage("Enter an amount between ₦100 and ₦5,000,000.");
      return;
    }

    if (reference.trim().length < 4) {
      setMessage("Enter your bank transfer reference.");
      return;
    }

    if (
      receipt &&
      (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(
        receipt.type
      ) ||
        receipt.size > 5 * 1024 * 1024)
    ) {
      setMessage("Receipt must be JPG, PNG, WEBP or PDF and under 5MB.");
      return;
    }

    setSubmitting(true);

    let receiptPath = null;

    try {
      if (receipt) {
        const extension = receipt.name.split(".").pop()?.toLowerCase() || "jpg";
        const fileName =
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

        receiptPath = `${user.id}/${fileName}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(receiptPath, receipt, {
            contentType: receipt.type,
            upsert: false,
          });

        if (uploadError) throw uploadError;
      }

      const { error: insertError } = await supabase
        .from("manual_wallet_deposits")
        .insert({
          user_id: user.id,
          provider,
          amount: value,
          transfer_reference: reference.trim(),
          sender_name: senderName.trim() || null,
          receipt_path: receiptPath,
          status: "pending",
        });

      if (insertError) {
        if (receiptPath) {
          await supabase.storage.from(BUCKET).remove([receiptPath]);
        }
        throw insertError;
      }

      setMessage("Transfer submitted. Your deposit is awaiting admin verification.");
      setAmount("");
      setReference("");
      setSenderName("");
      setReceipt(null);

      const fileInput = document.getElementById("mos-manual-receipt");
      if (fileInput) fileInput.value = "";

      await loadDeposits();
    } catch (error) {
      setMessage(error.message || "Could not submit your transfer. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const money = (value) =>
    `₦${Number(value || 0).toLocaleString("en-NG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <section className="mos-manual-panel">
      <div className="mos-manual-heading">
        <div>
          <span className="mos-manual-eyebrow">BANK TRANSFER</span>
          <h3>Submit transfer receipt</h3>
          <p>
            Transfer to the account displayed above, then submit your payment
            details for verification.
          </p>
        </div>
      </div>

      <div className="mos-manual-warning">
        <strong>Important:</strong> Your wallet is credited only after an
        administrator verifies and approves your transfer. Submitting a receipt
        does not automatically add funds.
      </div>

      <form onSubmit={submitDeposit} className="mos-manual-form">
        <label>
          Payment method
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
          >
            <option value="opay">OPay</option>
            <option value="palmpay">PalmPay</option>
          </select>
        </label>

        <label>
          Amount transferred (₦)
          <input
            type="number"
            min="100"
            max="5000000"
            step="0.01"
            placeholder="e.g. 5000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </label>

        <label>
          Transfer reference
          <input
            type="text"
            placeholder="Enter your transfer reference"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            required
          />
        </label>

        <label>
          Sender's account name
          <input
            type="text"
            placeholder="Name used to make the transfer"
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
          />
        </label>

        <label>
          Upload payment receipt
          <input
            id="mos-manual-receipt"
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={(e) => setReceipt(e.target.files?.[0] || null)}
          />
          <small>JPG, PNG, WEBP or PDF. Maximum size: 5MB.</small>
        </label>

        {message && (
          <div className="mos-manual-message" role="status">
            {message}
          </div>
        )}

        <button
          type="submit"
          className="mos-manual-submit"
          disabled={submitting || !user}
        >
          {submitting ? "Submitting..." : "Submit transfer for review"}
        </button>
      </form>

      <div className="mos-manual-history">
        <h3>My transfer submissions</h3>

        {loading ? (
          <p>Loading submissions...</p>
        ) : deposits.length === 0 ? (
          <p>No manual transfer submissions yet.</p>
        ) : (
          deposits.map((deposit) => (
            <div className="mos-manual-deposit" key={deposit.id}>
              <div>
                <strong>{money(deposit.amount)}</strong>
                <span>
                  {deposit.provider?.toUpperCase()} ·{" "}
                  {new Date(deposit.created_at).toLocaleString()}
                </span>
                <small>Reference: {deposit.transfer_reference}</small>
                {deposit.admin_note && (
                  <small>Admin note: {deposit.admin_note}</small>
                )}
              </div>

              <span
                className={`mos-manual-status ${deposit.status}`}
              >
                {deposit.status}
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
