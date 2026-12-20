
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import {
  ArrowLeft,
  Check,
  CircleCheck,
  Copy,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Ticket,
  UserRoundCheck,
  Wallet,
  ChevronRight
} from "lucide-react";
import "./BettingFundingPanel.css";

const PLATFORM_COLORS = [
  ["#f5c542", "#231a05"],
  ["#f4f4f4", "#171717"],
  ["#f44336", "#ffffff"],
  ["#151515", "#ffffff"],
  ["#1b8f50", "#ffffff"],
  ["#f3b7cb", "#24121a"],
  ["#f28c28", "#211206"],
  ["#4b2b91", "#ffffff"],
  ["#087f8c", "#ffffff"],
  ["#b3d5f2", "#101d2b"],
  ["#e83b70", "#ffffff"],
  ["#ef8a25", "#ffffff"]
];

// These are fallback entries only.
// Bigisub's live catalogue takes priority whenever it returns a matching platform.
const FALLBACK_PLATFORMS = [
  {
    code: "biller-sporty-bet",
    name: "SportyBet",
    min_amount: 100,
    max_amount: 1000000,
    fallback: true
  },
  {
    code: "MSPORT",
    name: "MSport",
    min_amount: 100,
    max_amount: 1000000,
    fallback: true,
    provisional: true
  }
];

const billerCode = item =>
  String(
    item?.code ??
    item?.biller_code ??
    item?.billerCode ??
    ""
  ).trim();

const billerName = item =>
  String(
    item?.name ??
    item?.biller_name ??
    item?.biller ??
    item?.title ??
    ""
  ).trim();

const normaliseRows = response => {
  const candidates = [
    response?.data?.billers,
    response?.data?.providers,
    response?.data?.results,
    response?.data?.items,
    response?.billers,
    response?.providers,
    response?.results,
    response?.items,
    response?.data,
    response
  ];

  return candidates.find(Array.isArray) || [];
};

const money = value =>
  "₦" + Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const makeRequestId = () =>
  globalThis.crypto?.randomUUID?.() ||
  `MOSCAT-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const brandInitials = name =>
  String(name || "B")
    .replace(/[^a-z0-9 ]/gi, " ")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0]?.toUpperCase())
    .join("");

export default function BettingFundingPanel() {
  const [platforms, setPlatforms] = useState([]);
  const [selected, setSelected] = useState(null);

  const [customerId, setCustomerId] = useState("");
  const [amount, setAmount] = useState("");

  const [verified, setVerified] = useState(null);

  const [loadingPlatforms, setLoadingPlatforms] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [paying, setPaying] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [receipt, setReceipt] = useState(null);

  const call = useCallback(async (action, payload = {}) => {
    const { data, error: invokeError } =
      await supabase.functions.invoke(
        "moscat-bigisub-bills",
        {
          body: {
            action,
            ...payload
          }
        }
      );

    if (invokeError) {
      throw new Error(
        invokeError.message ||
        "Unable to contact Bigisub."
      );
    }

    if (!data?.success) {
      throw new Error(
        data?.message ||
        data?.error ||
        "The request could not be completed."
      );
    }

    return data;
  }, []);

  const loadPlatforms = useCallback(async () => {
    setLoadingPlatforms(true);
    setError("");
    setNotice("");

    try {
      const response = await call("catalog", {
        kind: "betting_billers"
      });

      const liveRows = normaliseRows(response)
        .filter(item =>
          billerCode(item) && billerName(item)
        );

      const liveMap = new Map(
        liveRows.map(item => [
          billerCode(item).toLowerCase(),
          {
            ...item,
            fallback: false,
            provisional: false
          }
        ])
      );

      // Live Bigisub records override fallback records.
      const combined = new Map();

      FALLBACK_PLATFORMS.forEach(item => {
        combined.set(
          billerCode(item).toLowerCase(),
          item
        );
      });

      liveMap.forEach((item, code) => {
        combined.set(code, item);
      });

      const result = [...combined.values()];

      // Put the requested platforms near the top.
      result.sort((a, b) => {
        const priority = name => {
          const n = billerName(name).toLowerCase();

          if (n.includes("sporty")) return 0;
          if (n.includes("msport")) return 1;
          return 2;
        };

        return priority(a) - priority(b);
      });

      setPlatforms(result.slice(0, 12));

      if (!liveRows.length) {
        setNotice(
          "The live Bigisub catalogue could not be confirmed. SportyBet and MSport are shown as fallback options; verify availability before funding."
        );
      } else {
        setNotice(
          "Live betting platforms loaded. MSport may require Bigisub to confirm its biller code."
        );
      }
    } catch (err) {
      setPlatforms(FALLBACK_PLATFORMS);
      setError(
        err?.message ||
        "Could not load the live betting catalogue. Fallback platforms are displayed."
      );
    } finally {
      setLoadingPlatforms(false);
    }
  }, [call]);

  useEffect(() => {
    loadPlatforms();
  }, [loadPlatforms]);

  const chosen = useMemo(
    () =>
      platforms.find(
        item =>
          billerCode(item) === billerCode(selected)
      ) || selected,
    [platforms, selected]
  );

  const limits = useMemo(() => ({
    min: Number(
      verified?.min_amount ??
      verified?.data?.min_amount ??
      chosen?.min_amount ??
      100
    ),
    max: Number(
      verified?.max_amount ??
      verified?.data?.max_amount ??
      chosen?.max_amount ??
      1000000
    )
  }), [verified, chosen]);

  function choosePlatform(item) {
    setSelected(item);
    setCustomerId("");
    setAmount("");
    setVerified(null);
    setReceipt(null);
    setError("");

    setNotice(
      item.provisional
        ? "MSport is selected. Its Bigisub biller code is provisional and must be accepted by Bigisub verification."
        : ""
    );
  }

  async function verifyAccount() {
    if (!chosen) {
      setError("Select a betting platform first.");
      return;
    }

    const id = customerId.trim();

    if (!id) {
      setError("Enter your betting customer ID.");
      return;
    }

    setVerifying(true);
    setError("");
    setVerified(null);

    try {
      const response = await call("betting_validate", {
        biller_code: billerCode(chosen),
        customer_id: id
      });

      const details =
        response?.data &&
        typeof response.data === "object"
          ? response.data
          : response;

      if (
        details?.valid === false ||
        details?.is_valid === false
      ) {
        throw new Error(
          response?.message ||
          "Bigisub could not verify this betting account."
        );
      }

      const customerName =
        details?.customer_name ||
        details?.name ||
        details?.customer?.name ||
        details?.customer ||
        response?.customer_name ||
        response?.name;

      if (
        !customerName ||
        details?.valid === false
      ) {
        throw new Error(
          response?.message ||
          "Bigisub did not return a verified customer name. Check the customer ID and platform code."
        );
      }

      setVerified({
        ...details,
        customer_name:
          typeof customerName === "string"
            ? customerName
            : customerName?.name || "Verified customer",
        validation_reference:
          details?.validation_reference ||
          response?.validation_reference ||
          null,
        requires_validation_ref:
          details?.requires_validation_ref ??
          response?.requires_validation_ref ??
          false,
        min_amount:
          details?.min_amount ??
          chosen?.min_amount ??
          100,
        max_amount:
          details?.max_amount ??
          chosen?.max_amount ??
          1000000
      });

      setNotice(
        "Account verified successfully. Confirm the account name before funding."
      );
    } catch (err) {
      setError(
        err?.message ||
        "Account verification failed."
      );
    } finally {
      setVerifying(false);
    }
  }

  async function fundAccount() {
    if (!chosen || !verified || paying) return;

    const value = Number(amount);

    if (
      !Number.isFinite(value) ||
      value < limits.min ||
      value > limits.max
    ) {
      setError(
        `Enter an amount between ${money(limits.min)} and ${money(limits.max)}.`
      );
      return;
    }

    if (
      verified.requires_validation_ref &&
      !verified.validation_reference
    ) {
      setError(
        "The provider requires a validation reference, but none was returned. Please verify the account again."
      );
      return;
    }

    setPaying(true);
    setError("");
    setNotice("");

    try {
      const response = await call("purchase", {
        service: "betting-funding",
        request_id: makeRequestId(),
        biller_code: billerCode(chosen),
        customer_id: customerId.trim(),
        customer_name: verified.customer_name,
        validation_reference:
          verified.validation_reference || undefined,
        amount: value
      });

      const details =
        response?.data &&
        typeof response.data === "object"
          ? response.data
          : response;

      const status = String(
        details?.status ||
        response?.status ||
        "processing"
      ).toLowerCase();

      const pending = [
        "processing",
        "pending",
        "queued"
      ].includes(status);

      const failed = [
        "failed",
        "rejected",
        "cancelled"
      ].includes(status);

      setReceipt({
        status: pending
          ? "Pending"
          : failed
            ? "Failed"
            : "successful",
        amount: Number(
          details?.amount ??
          response?.amount ??
          value
        ),
        reference:
          details?.reference ||
          details?.transaction_id ||
          response?.reference ||
          response?.request_id ||
          "—",
        platform: billerName(chosen),
        customer: verified.customer_name,
        customerId: customerId.trim(),
        date: new Date().toLocaleString("en-NG"),
        message:
          details?.status_detail ||
          response?.message ||
          (
            pending
              ? "Your payment is being confirmed."
              : failed
                ? "The provider reported a failed transaction."
                : "Betting wallet funding completed."
          )
      });

      setNotice(
        pending
          ? "Your request is pending provider confirmation. Do not submit it again."
          : failed
            ? "The provider reported a failed transaction. Check your wallet transaction history."
            : "Betting wallet funding completed."
      );
    } catch (err) {
      setError(
        err?.message ||
        "Betting wallet funding failed."
      );
    } finally {
      setPaying(false);
    }
  }

  const receiptText = receipt
    ? [
        "MOSCAT BETTING FUNDING RECEIPT",
        `Platform: ${receipt.platform}`,
        `Customer: ${receipt.customer}`,
        `Customer ID: ${receipt.customerId}`,
        `Amount: ${money(receipt.amount)}`,
        `Status: ${receipt.status}`,
        `Reference: ${receipt.reference}`,
        `Date: ${receipt.date}`
      ].join("\n")
    : "";

  async function shareReceipt() {
    if (!receipt) return;

    try {
      if (navigator.share) {
        await navigator.share({
          title: "MOSCAT betting funding receipt",
          text: receiptText
        });
      } else {
        await navigator.clipboard.writeText(receiptText);
        setNotice("Receipt copied. You can now share it.");
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        setError("Could not share receipt.");
      }
    }
  }

  return (
    <section className="mb-wrap mb-betting-wrap">

      <div className="mb-betting-hero">
        <span className="mb-betting-hero-icon">
          <Ticket size={24} />
        </span>

        <div>
          <span className="mb-betting-eyebrow">
            MOSCAT BETTING FUNDING
          </span>

          <h2>Choose your platform</h2>

          <p>
            Select a betting provider, verify your
            customer ID and fund securely.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-alert mb-alert-error" role="alert">
          {error}
        </div>
      )}

      {notice && (
        <div className="mb-alert mb-alert-success" role="status">
          {notice}
        </div>
      )}

      <div className="mb-betting-step-title">
        <span>01</span>

        <div>
          <b>Select betting platform</b>
          <small>Up to 12 platform options</small>
        </div>

        <button
          type="button"
          onClick={loadPlatforms}
          disabled={loadingPlatforms}
          aria-label="Refresh platforms"
        >
          <RefreshCw
            size={16}
            className={
              loadingPlatforms
                ? "mb-betting-spin"
                : ""
            }
          />
        </button>
      </div>

      {loadingPlatforms ? (
        <div className="mb-betting-loading">
          <Loader2
            className="mb-betting-spin"
            size={19}
          />
          Loading betting platforms…
        </div>
      ) : (
        <div className="mb-betting-grid">
          {platforms.map((item, index) => {
            const active =
              billerCode(item) === billerCode(chosen);

            const [background, foreground] =
              PLATFORM_COLORS[
                index % PLATFORM_COLORS.length
              ];

            return (
              <button
                type="button"
                key={billerCode(item)}
                className={
                  `mb-betting-platform ${
                    active ? "is-selected" : ""
                  }`
                }
                onClick={() => choosePlatform(item)}
                aria-pressed={active}
              >
                <span
                  className="mb-betting-brand"
                  style={{
                    background,
                    color: foreground
                  }}
                >
                  {brandInitials(billerName(item))}
                </span>

                <span className="mb-betting-platform-name">
                  {billerName(item)}
                </span>

                {active && (
                  <span className="mb-betting-selected">
                    <Check size={13} />
                  </span>
                )}

                {item.provisional && (
                  <small className="mb-betting-provisional">
                    VERIFY CODE
                  </small>
                )}
              </button>
            );
          })}
        </div>
      )}

      {chosen && (
        <div className="mb-betting-form">

          <div className="mb-betting-selected-summary">
            <span className="mb-betting-brand large">
              {brandInitials(billerName(chosen))}
            </span>

            <div>
              <small>SELECTED PLATFORM</small>
              <b>{billerName(chosen)}</b>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelected(null);
                setVerified(null);
                setAmount("");
              }}
            >
              <ArrowLeft size={15} />
              Change
            </button>
          </div>

          <div className="mb-betting-step-title">
            <span>02</span>

            <div>
              <b>Verify betting account</b>
              <small>
                Enter the customer ID registered with{" "}
                {billerName(chosen)}
              </small>
            </div>
          </div>

          <label className="mb-field">
            <span>Customer ID</span>

            <input
              value={customerId}
              onChange={event => {
                setCustomerId(event.target.value);
                setVerified(null);
                setAmount("");
                setError("");
                setNotice("");
              }}
              placeholder="Enter your betting customer ID"
              autoComplete="off"
            />
          </label>

          <button
            type="button"
            className="mb-secondary-btn"
            onClick={verifyAccount}
            disabled={verifying || !customerId.trim()}
          >
            {verifying ? (
              <>
                <Loader2
                  size={17}
                  className="mb-betting-spin"
                />
                Verifying account…
              </>
            ) : (
              <>
                <UserRoundCheck size={17} />
                Verify account
              </>
            )}
          </button>

          {verified && (
            <div className="mb-betting-verified">
              <CircleCheck size={21} />

              <div>
                <small>ACCOUNT VERIFIED</small>
                <b>{verified.customer_name}</b>
                <span>
                  {billerName(chosen)} · ID {customerId}
                </span>
              </div>
            </div>
          )}

          {verified && (
            <>
              <div className="mb-betting-step-title">
                <span>03</span>

                <div>
                  <b>Enter funding amount</b>
                  <small>
                    Available range: {money(limits.min)}
                    {" – "}
                    {money(limits.max)}
                  </small>
                </div>
              </div>

              <label className="mb-field">
                <span>Amount (₦)</span>

                <input
                  type="number"
                  inputMode="decimal"
                  min={limits.min}
                  max={limits.max}
                  value={amount}
                  onChange={event =>
                    setAmount(event.target.value)
                  }
                  placeholder={`Minimum ${money(limits.min)}`}
                />
              </label>

              {Number(amount) > 0 && (
                <div className="mb-betting-total">
                  <span>Wallet debit</span>
                  <b>{money(amount)}</b>
                </div>
              )}

              <button
                type="button"
                className="mb-buy-btn"
                onClick={fundAccount}
                disabled={
                  paying ||
                  !amount ||
                  Number(amount) < limits.min ||
                  Number(amount) > limits.max
                }
              >
                {paying ? (
                  <>
                    <Loader2
                      size={18}
                      className="mb-betting-spin"
                    />
                    Processing securely…
                  </>
                ) : (
                  <>
                    <Wallet size={18} />
                    Continue with wallet
                    <ChevronRight size={18} />
                  </>
                )}
              </button>

              <p className="mb-secure-note">
                <ShieldCheck size={14} />
                Wallet debit and provider submission are
                handled securely by MOSCAT.
              </p>
            </>
          )}
        </div>
      )}

      {receipt && (
        <div className="mb-betting-receipt-overlay">
          <div
            className="mb-betting-receipt"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mb-betting-receipt-title"
          >
            <span className="mb-betting-receipt-icon">
              <Check size={24} />
            </span>

            <h3 id="mb-betting-receipt-title">
              {receipt.status === "Pending"
                ? "Payment processing"
                : receipt.status === "Failed"
                  ? "Payment failed"
                  : "Funding completed"}
            </h3>

            <p>{receipt.message}</p>

            <strong className="mb-betting-receipt-amount">
              {money(receipt.amount)}
            </strong>

            <dl>
              <div>
                <dt>Platform</dt>
                <dd>{receipt.platform}</dd>
              </div>

              <div>
                <dt>Account name</dt>
                <dd>{receipt.customer}</dd>
              </div>

              <div>
                <dt>Customer ID</dt>
                <dd>{receipt.customerId}</dd>
              </div>

              <div>
                <dt>Reference</dt>
                <dd>{receipt.reference}</dd>
              </div>

              <div>
                <dt>Status</dt>
                <dd>{receipt.status}</dd>
              </div>

              <div>
                <dt>Date</dt>
                <dd>{receipt.date}</dd>
              </div>
            </dl>

            <button
              type="button"
              className="mb-secondary-btn"
              onClick={shareReceipt}
            >
              <Copy size={16} />
              Share / copy receipt
            </button>

            <button
              type="button"
              className="mb-buy-btn"
              onClick={() => setReceipt(null)}
            >
              Done
            </button>
          </div>
        </div>
      )}

    </section>
  );
}
