
import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import { shareReceiptFiles } from "../utils/receiptShare";

const money = n =>
  "₦" + Number(n || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2
  });

const date = d =>
  d ? new Date(d).toLocaleString("en-NG") : "—";

const categories = [
  "All", "Deposit", "Airtime", "Data", "Betting",
  "Electricity", "Cable", "Education", "SMS OTP",
  "Email OTP", "Number Rental", "Proxy", "Virtual Card", "Other"
];

export default function Transactions() {
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");

    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser();

    if (authError || !user) {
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

    if (queryError) {
      setError("Could not load order history: " + queryError.message);
    } else {
      setRows(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function shareTransactionReceipt(transaction) {
    try {
      await shareReceiptFiles({
        service: String(
          transaction.service || "MOSCAT order"
        ).replaceAll("-", " "),
        amount: transaction.price,
        status: transaction.status || "Pending",
        reference:
          transaction.reference || transaction.id || "MOSCAT",
        date: date(transaction.created_at)
      });
    } catch (error) {
      if (error?.name !== "AbortError") {
        window.alert(
          error?.message || "Could not generate or share receipt."
        );
      }
    }
  }

  const filtered = rows.filter(row => {
    if (filter === "All") return true;

    const value = String(row.service || "").toLowerCase();

    return (
      value.includes(filter.toLowerCase().replaceAll(" ", "-")) ||
      value.includes(filter.toLowerCase())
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
            <option key={category}>{category}</option>
          ))}
        </select>
      </div>

      {loading && (
        <div className="mos-content-card">
          Loading transactions…
        </div>
      )}

      {error && <p className="mos-message">{error}</p>}

      {!loading && !error && !filtered.length && (
        <div className="mos-content-card">
          <h3>No transactions found</h3>
          <p>Your orders will appear here after they are recorded.</p>
        </div>
      )}

      {!loading && filtered.map(transaction => (
        <article
          className="mos-transaction-card"
          key={`${transaction.source}-${transaction.id}`}
        >
          <div>
            <strong>
              {String(
                transaction.service || "MOSCAT order"
              ).replaceAll("-", " ")}
            </strong>

            <p>{transaction.source || "Service order"}</p>
            <small>{date(transaction.created_at)}</small>
          </div>

          <div className="mos-transaction-right">
            <strong>{money(transaction.price)}</strong>

            <span
              className={
                `mos-order-status ${
                  String(transaction.status || "").toLowerCase()
                }`
              }
            >
              {transaction.status || "Pending"}
            </span>
          </div>

          {transaction.reference && (
            <small className="mos-form-note">
              Reference: {transaction.reference}
            </small>
          )}

          <button
            type="button"
            className="mos-secondary-btn"
            onClick={() => shareTransactionReceipt(transaction)}
          >
            Share receipt
          </button>
        </article>
      ))}
    </InnerPage>
  );
}
