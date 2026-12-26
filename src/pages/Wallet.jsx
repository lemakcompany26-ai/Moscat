
import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import {
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  CreditCard,
  AlertTriangle,
  Wallet as WalletIcon
} from "lucide-react";

const FUNDING_CHARGE = 50;
const MIN_AMOUNT = 100;
const MAX_AMOUNT = 5000000;

const money = n =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2
  }).format(Number(n || 0));

function isFundingTransaction(transaction) {
  const type = String(transaction.type || "").toLowerCase();
  const description = String(
    transaction.description || ""
  ).toLowerCase();

  const fundingTypes = [
    "deposit",
    "funding",
    "wallet_funding",
    "wallet-funding",
    "topup",
    "top_up",
    "top-up"
  ];

  if (fundingTypes.some(value => type.includes(value))) {
    return true;
  }

  return (
    description.includes("wallet funding") ||
    description.includes("wallet deposit") ||
    description.includes("wallet top up") ||
    description.includes("wallet top-up") ||
    description.includes("paystack funding") ||
    description.includes("korapay funding") ||
    description.includes("paystack deposit") ||
    description.includes("korapay deposit")
  );
}

async function errorMessage(error, data) {
  if (data?.error) {
    return typeof data.error === "string"
      ? data.error
      : data.error.message || "Payment error";
  }

  if (data?.message) return data.message;

  try {
    const response = error?.context;

    if (response?.clone) {
      const body = await response.clone().json();
      return body?.error || body?.message || error.message;
    }
  } catch {}

  return error?.message || "Payment request failed.";
}

export default function Wallet() {
  const [amount, setAmount] = useState("");
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState("");
  const [notice, setNotice] = useState("");
  const [isError, setIsError] = useState(false);

  const [funding, setFunding] = useState({
    paystack_enabled: true,
    korapay_enabled: true,
    notice: ""
  });

  const numericAmount =
    amount.trim() === "" ? 0 : Number(amount);

  const validAmount =
    Number.isFinite(numericAmount) &&
    numericAmount >= MIN_AMOUNT &&
    numericAmount <= MAX_AMOUNT &&
    Math.round(numericAmount * 100) === numericAmount * 100;

  const amountToReceive = validAmount
    ? numericAmount - FUNDING_CHARGE
    : 0;

  const notify = (message, error = false) => {
    setNotice(message);
    setIsError(error);
  };

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const { data: auth, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!auth.user) throw Error("Please sign in again.");

      const [transactions, settings] = await Promise.all([
        supabase
          .from("wallet_transactions")
          .select(
            "id,type,amount,description,status,created_at,reference"
          )
          .eq("user_id", auth.user.id)
          .order("created_at", { ascending: false }),

        supabase
          .from("moscat_wallet_funding_settings")
          .select("paystack_enabled,korapay_enabled,notice")
          .eq("id", true)
          .maybeSingle()
      ]);

      if (transactions.error) throw transactions.error;
      if (settings.error) throw settings.error;

      const fundingTransactions = (
        transactions.data || []
      ).filter(isFundingTransaction);

      setHistory(fundingTransactions);

      if (settings.data) {
        setFunding({
          paystack_enabled: settings.data.paystack_enabled,
          korapay_enabled: settings.data.korapay_enabled,
          notice: settings.data.notice || ""
        });
      }
    } catch (error) {
      notify(error.message || "Could not load wallet.", true);
    } finally {
      setLoading(false);
    }
  }, []);

  const verify = useCallback(async (provider, reference) => {
    if (!reference) return;

    notify("Checking your payment...");

    try {
      const fn =
        provider === "paystack"
          ? "paystack-wallet"
          : "korapay-wallet";

      const { data, error } = await supabase.functions.invoke(fn, {
        body: {
          action: "verify",
          reference
        }
      });

      if (error) {
        throw Error(await errorMessage(error, data));
      }

      if (data?.status === "successful") {
        notify("Payment verified. Your wallet has been credited.");
        await load();
      } else {
        notify(
          "Payment is " +
            (data?.status || "pending") +
            ". Your wallet will update after provider confirmation."
        );
      }
    } catch (error) {
      notify(
        error.message || "Payment verification is pending.",
        true
      );
    }
  }, [load]);

  useEffect(() => {
    load();

    const params = new URLSearchParams(window.location.search);

    const paystackRef =
      params.get("paystack_reference") ||
      params.get("reference");

    const koraRef =
      params.get("korapay_reference") ||
      params.get("payment_reference") ||
      (params.get("provider") === "korapay"
        ? params.get("reference")
        : null);

    if (paystackRef) {
      verify("paystack", paystackRef);
    } else if (koraRef) {
      verify("korapay", koraRef);
    }

    if (paystackRef || koraRef) {
      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      );
    }
  }, [load, verify]);

  async function checkout(provider) {
    const enabled =
      provider === "paystack"
        ? funding.paystack_enabled
        : funding.korapay_enabled;

    if (!enabled) {
      notify("This funding method is currently unavailable.", true);
      return;
    }

    const value = Number(amount);

    if (
      !Number.isFinite(value) ||
      value < MIN_AMOUNT ||
      value > MAX_AMOUNT
    ) {
      notify(
        "Enter an amount between ₦100 and ₦5,000,000.",
        true
      );
      return;
    }

    if (Math.round(value * 100) !== value * 100) {
      notify(
        "Enter an amount with no more than two decimal places.",
        true
      );
      return;
    }

    if (value - FUNDING_CHARGE <= 0) {
      notify("The amount is too small after the ₦50 charge.", true);
      return;
    }

    setPaying(provider);
    notify("");

    try {
      const fn =
        provider === "paystack"
          ? "paystack-wallet"
          : "korapay-wallet";

      // Send the full amount. The server must deduct the
      // fixed ₦50 charge before crediting the user's wallet.
      const { data, error } = await supabase.functions.invoke(fn, {
        body: {
          action: "init",
          amount: value
        }
      });

      if (error) {
        throw Error(await errorMessage(error, data));
      }

      const url =
        data?.checkout_url ||
        data?.authorization_url ||
        data?.data?.authorization_url;

      if (!url) {
        throw Error(
          data?.message ||
            data?.error ||
            "The payment provider did not return a checkout link."
        );
      }

      const parsed = new URL(url);

      const allowed =
        provider === "paystack"
          ? ["paystack.com"]
          : ["korapay.com"];

      if (
        parsed.protocol !== "https:" ||
        !allowed.some(
          host =>
            parsed.hostname === host ||
            parsed.hostname.endsWith("." + host)
        )
      ) {
        throw Error("Invalid payment checkout address.");
      }

      window.location.assign(parsed.href);
    } catch (error) {
      notify(error.message || "Could not open checkout.", true);
      setPaying("");
    }
  }

  const presets = [1000, 2000, 5000, 10000, 20000, 50000];

  return (
    <InnerPage
      title="My Wallet"
      desc="Fund your MOSCAT wallet securely."
    >
      <section className="mw-fund">
        <div className="mw-section-heading">
          <span>ADD MONEY</span>
          <h2>Fund your wallet</h2>
          <p>
            Enter the amount you want to fund and see exactly
            what you will receive before checkout.
          </p>
        </div>

        {funding.notice && (
          <div className="mw-secure-note" role="status">
            <AlertTriangle size={18} />
            <span>{funding.notice}</span>
          </div>
        )}

        <label className="mw-amount">
          <span>Amount to fund (NGN)</span>

          <input
            type="number"
            inputMode="decimal"
            min={MIN_AMOUNT}
            max={MAX_AMOUNT}
            step="0.01"
            placeholder="Enter amount"
            value={amount}
            onChange={event => setAmount(event.target.value)}
          />

          <small>
            Minimum ₦100 · Maximum ₦5,000,000
          </small>
        </label>

        <div className="mw-presets">
          {presets.map(value => (
            <button
              type="button"
              key={value}
              className={
                numericAmount === value ? "active" : ""
              }
              onClick={() => setAmount(String(value))}
            >
              {money(value)}
            </button>
          ))}
        </div>

        {/* Funding charge and net credit preview */}
        <div
          style={{
            marginTop: 20,
            marginBottom: 22,
            padding: 18,
            borderRadius: 16,
            background: "rgba(124, 75, 190, 0.10)",
            border: "1px solid rgba(164, 112, 230, 0.28)"
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              marginBottom: 13
            }}
          >
            <span style={{ opacity: 0.8 }}>
              Amount to fund
            </span>
            <strong>{money(numericAmount)}</strong>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              marginBottom: 13
            }}
          >
            <span style={{ opacity: 0.8 }}>
              Funding charge
            </span>
            <strong style={{ color: "#ff9b78" }}>
              − {money(FUNDING_CHARGE)}
            </strong>
          </div>

          <div
            style={{
              height: 1,
              background: "rgba(255,255,255,0.14)",
              marginBottom: 14
            }}
          />

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12
            }}
          >
            <div>
              <strong style={{ color: "#65e69a" }}>
                You will receive
              </strong>
              <div
                style={{
                  fontSize: 12,
                  opacity: 0.7,
                  marginTop: 4
                }}
              >
                Amount credited to your wallet
              </div>
            </div>

            <strong
              style={{
                color: "#65e69a",
                fontSize: 23
              }}
            >
              {validAmount ? money(amountToReceive) : money(0)}
            </strong>
          </div>

          {!validAmount && amount !== "" && (
            <p
              style={{
                color: "#ff9b78",
                fontSize: 12,
                marginTop: 12,
                marginBottom: 0
              }}
            >
              Enter a valid amount between ₦100 and ₦5,000,000.
            </p>
          )}
        </div>

        <div className="mw-method-grid">
          <article className="mw-method">
            <div className="mw-method-top">
              <span className="mw-logo mw-stack">P</span>

              <span
                className={
                  "mw-status " +
                  (funding.paystack_enabled ? "mw-active" : "")
                }
              >
                {funding.paystack_enabled
                  ? "Available"
                  : "Unavailable"}
              </span>
            </div>

            <h3>Paystack</h3>

            <p>
              Pay with your bank card, bank transfer or supported methods.
            </p>

            <button
              className="mw-primary"
              type="button"
              disabled={
                !!paying ||
                !validAmount ||
                !funding.paystack_enabled
              }
              onClick={() => checkout("paystack")}
            >
              {paying === "paystack" ? (
                <>
                  <Loader2 size={17} />
                  Opening checkout...
                </>
              ) : funding.paystack_enabled ? (
                <>
                  Continue with Paystack
                  <CreditCard size={17} />
                </>
              ) : (
                "Temporarily unavailable"
              )}
            </button>
          </article>

          <article className="mw-method">
            <div className="mw-method-top">
              <span className="mw-logo mw-kora">K</span>

              <span
                className={
                  "mw-status " +
                  (funding.korapay_enabled ? "mw-active" : "")
                }
              >
                {funding.korapay_enabled
                  ? "Available"
                  : "Unavailable"}
              </span>
            </div>

            <h3>Korapay</h3>

            <p>
              Continue to the secure Korapay checkout page.
            </p>

            <button
              className="mw-primary"
              type="button"
              disabled={
                !!paying ||
                !validAmount ||
                !funding.korapay_enabled
              }
              onClick={() => checkout("korapay")}
            >
              {paying === "korapay" ? (
                <>
                  <Loader2 size={17} />
                  Opening checkout...
                </>
              ) : funding.korapay_enabled ? (
                <>
                  Continue with Korapay
                  <CreditCard size={17} />
                </>
              ) : (
                "Temporarily unavailable"
              )}
            </button>
          </article>
        </div>

        <div className="mw-secure-note">
          <ShieldCheck size={18} />
          <span>
            Your ₦50 funding charge is deducted from the amount
            you enter. The remaining amount is credited after
            successful payment verification.
          </span>
        </div>
      </section>

      <section className="mw-history">
        <div className="mw-history-head">
          <div>
            <span>FUNDING HISTORY</span>
            <h2>Wallet funding transactions</h2>
          </div>

          <button
            type="button"
            onClick={load}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {!history.length ? (
          <div className="mw-empty">
            {loading
              ? "Loading funding transactions..."
              : "No wallet funding transactions yet."}
          </div>
        ) : (
          history.map(transaction => {
            const successful =
              String(transaction.status || "").toLowerCase() ===
              "successful";

            return (
              <article
                className="mw-transaction"
                key={transaction.id}
              >
                <div className="mw-tx-icon mw-positive">
                  <ArrowDownLeft size={19} />
                </div>

                <div className="mw-tx-info">
                  <strong>
                    {transaction.description || "Wallet funding"}
                  </strong>

                  <small>
                    {transaction.created_at
                      ? new Date(
                          transaction.created_at
                        ).toLocaleString()
                      : "Date unavailable"}
                  </small>

                  <small>
                    {transaction.status || "Recorded"}
                  </small>

                  {transaction.reference && (
                    <small>
                      Reference: {transaction.reference}
                    </small>
                  )}
                </div>

                <strong className="mw-green">
                  +{money(transaction.amount)}
                </strong>
              </article>
            );
          })
        )}
      </section>

      {notice && (
        <div
          className="mw-notice"
          role="status"
          style={{
            borderColor: isError ? "#a74747" : "#287c55"
          }}
        >
          {isError ? (
            <AlertTriangle size={17} />
          ) : (
            <CheckCircle2 size={17} />
          )}
          {notice}
        </div>
      )}
    </InnerPage>
  );
}
