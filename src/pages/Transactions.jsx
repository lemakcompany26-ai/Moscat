
import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import ReceiptPreview from "../components/ReceiptPreview";

const money = n =>
  "₦" + Number(n || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const date = d =>
  d ? new Date(d).toLocaleString("en-NG") : "—";

const categories = [
  "All", "Deposit", "Airtime", "Data", "Betting",
  "Electricity", "Cable", "Education", "SMS OTP",
  "Email OTP", "Number Rental", "Proxy", "Virtual Card", "Other"
];

const displayService = service =>
  String(service || "MOSCAT order")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, character => character.toUpperCase());

export default function Transactions() {
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [receiptPreview, setReceiptPreview] = useState(null);

  async function load() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        setError("Please sign in to view transactions.");
        setLoading(false);
        return;
      }

      const { data, error: queryError } = await supabase
        .from("moscat_orders_summary")
        .select(
          "id,service,price,currency,created_at,status,reference,source,user_id"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (queryError) throw queryError;

      setRows(data || []);
    } catch (err) {
      setError("Could not load order history: " + (err?.message || "Unknown error"));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function shareTransactionReceipt(transaction) {
    setReceiptPreview({
      service: displayService(transaction.service),
      amount: transaction.price,
      status: transaction.status || "Pending",
      reference: transaction.reference || transaction.id || "MOSCAT",
      date: date(transaction.created_at),
      transactionId: transaction.id,
      currency: transaction.currency || "NGN"
    });
  }

  const filtered = rows.filter(row => {
    if (filter === "All") return true;

    const value = String(row.service || "").toLowerCase();
    const selected = filter.toLowerCase();

    return (
      value.includes(selected.replaceAll(" ", "-")) ||
      value.includes(selected)
    );
  });

  return (
    <InnerPage
      title="Transactions"
      desc="Your MOSCAT deposits, purchases and service orders."
    >
      <div className="mos-order-toolbar">
        <span>{rows.length} recorded orders</span>
        <button
          className="mos-secondary-btn"
          onClick={load}
          disabled={loading}
          type="button"
        >
          {loading ? "Loading…" : "↻ Refresh"}
        </button>
      </div>

      <div className="mos-transaction-filters">
        <select
          value={filter}
          onChange={event => setFilter(event.target.value)}
        >
          {categories.map(category => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      {loading && (
        <div className="mos-content-card">
          Loading transactions…
        </div>
      )}

      {error && <p className="mos-message" role="alert">{error}</p>}

      {!loading && !error && !filtered.length && (
        <div className="mos-content-card">
          <h3>No transactions found</h3>
          <p>Your orders will appear here after they are recorded.</p>
        </div>
      )}

      {!loading && filtered.map(transaction => (
  <article
  className="mos-transaction-card"
  key={`${transaction.source || "order"}-${transaction.id}`}
  role="button"
  tabIndex={0}
  aria-label={`Open receipt for ${displayService(transaction.service)}, ${money(transaction.price)}`}
  onClick={() => shareTransactionReceipt(transaction)}
  onKeyDown={event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      shareTransactionReceipt(transaction);
    }
  }}
  style={{
    cursor: "pointer",
    transition: "transform 120ms ease, border-color 120ms ease"
  }}
>
  <div>
    <strong>{displayService(transaction.service)}</strong>
    <p>{transaction.source || "Service order"}</p>
    <small>{date(transaction.created_at)}</small>
  </div>

  <div className="mos-transaction-right">
    <strong>{money(transaction.price)}</strong>
    <span
      className={`mos-order-status ${String(
        transaction.status || ""
      ).toLowerCase()}`}
    >
      {transaction.status || "Pending"}
    </span>
  </div>

  {transaction.reference && (
    <small className="mos-form-note">
      Reference: {transaction.reference}
    </small>
  )}
</article>

      ))}

      {receiptPreview && (
        <ReceiptPreview
          receipt={receiptPreview}
          onClose={() => setReceiptPreview(null)}
        />
      )}
    </InnerPage>
  );
}
