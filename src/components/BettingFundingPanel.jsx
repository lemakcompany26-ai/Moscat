
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { supabase } from "../lib/supabase";
import {
  Check,
  CircleCheck,
  Copy,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Ticket,
  UserRoundCheck,
  Wallet,
  ChevronRight,
  AlertCircle,
  Clock3,
  XCircle
} from "lucide-react";
import "./BettingFundingPanel.css";

const COLORS = [
  ["#f5c542", "#231a05"],
  ["#ef8a25", "#211206"],
  ["#e83b70", "#ffffff"],
  ["#4b2b91", "#ffffff"],
  ["#087f8c", "#ffffff"],
  ["#1b8f50", "#ffffff"],
  ["#f44336", "#ffffff"],
  ["#b3d5f2", "#101d2b"],
  ["#f3b7cb", "#24121a"],
  ["#151515", "#ffffff"],
  ["#8b5cf6", "#ffffff"],
  ["#e6bd42", "#211806"]
];

const FALLBACKS = [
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
    fallback: true
  }
];

const codeOf = item =>
  String(
    item?.code ??
    item?.biller_code ??
    item?.billerCode ??
    ""
  ).trim();

const nameOf = item =>
  String(
    item?.name ??
    item?.biller_name ??
    item?.biller ??
    item?.title ??
    ""
  ).trim();

const money = value =>
  "₦" + Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const initials = name =>
  String(name || "B")
    .replace(/[^a-z0-9 ]/gi, " ")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(x => x[0]?.toUpperCase())
    .join("");

const rowsFrom = response => {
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

const newRequestId = () =>
  globalThis.crypto?.randomUUID?.() ||
  `MOSCAT-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const normalStatus = value => {
  const status = String(value || "").toLowerCase().trim();

  if (["successful", "success", "completed"].includes(status)) {
    return "successful";
  }

  if (["pending", "processing", "queued", "initiated"].includes(status)) {
    return "pending";
  }

  if (["failed", "rejected", "cancelled", "canceled"].includes(status)) {
    return "failed";
  }

  return "unknown";
};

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

  const requestIdRef = useRef(null);

  const call = useCallback(async (action, payload = {}) => {
    const { data, error: invokeError } =
      await supabase.functions.invoke("moscat-bigisub-bills", {
        body: {
          action,
          ...payload
        }
      });

    if (invokeError) {
      let body = data || null;

      try {
        if (!body && invokeError.context?.json) {
          body = await invokeError.context.json();
        }
      } catch {
        // Preserve the original error.
      }

      if (body?.status === "failed") {
        return body;
      }

      const err = new Error(
        body?.message ||
        invokeError.message ||
        "Unable to contact the payment service."
      );

      err.uncertain = true;
      err.response = body;
      throw err;
    }

    if (!data) {
      const err = new Error("The payment service returned no response.");
      err.uncertain = true;
      throw err;
    }

    if (!data.success && data.status !== "failed") {
      throw new Error(
        data.message ||
        data.error ||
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

      const liveRows = rowsFrom(response).filter(item =>
        codeOf(item) && nameOf(item)
      );

      const combined = new Map();

      FALLBACKS.forEach(item => {
        combined.set(codeOf(item).toLowerCase(), item);
      });

      liveRows.forEach(item => {
        combined.set(codeOf(item).toLowerCase(), {
          ...item,
          fallback: false
        });
      });

      // Deduplicate platforms by their display name.
      // Bigisub may return a different code from our fallback.
      const byBrand = new Map();

      [...combined.values()].forEach(item => {
        const brand = nameOf(item)
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "");

        if (!brand) return;

        const existing = byBrand.get(brand);

        if (!existing || (existing.fallback && !item.fallback)) {
          byBrand.set(brand, item);
        }
      });

      const result = [...byBrand.values()];

      result.sort((a, b) => {
        const rank = item => {
          const n = nameOf(item).toLowerCase();
          if (n.includes("sporty")) return 0;
          if (n.includes("msport")) return 1;
          return 2;
        };

        return rank(a) - rank(b);
      });

      setPlatforms(result.slice(0, 12));

      if (!liveRows.length) {
        setNotice(
          "Live betting catalogue is unavailable. Confirm platform availability before funding."
        );
      }
    } catch (err) {
      setPlatforms(FALLBACKS);
      setError(err.message || "Could not load betting platforms.");
    } finally {
      setLoadingPlatforms(false);
    }
  }, [call]);

  useEffect(() => {
    loadPlatforms();
  }, [loadPlatforms]);

  const chosen = useMemo(() => {
    if (!selected) return null;

    return platforms.find(
      item => codeOf(item) === codeOf(selected)
    ) || selected;
  }, [platforms, selected]);

  const limits = useMemo(() => ({
    min: Number(
      verified?.min_amount ??
      chosen?.min_amount ??
      100
    ),
    max: Number(
      verified?.max_amount ??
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
    setNotice("");
    requestIdRef.current = null;
  }

  async function verifyAccount() {
    if (!chosen || !customerId.trim()) {
      setError("Select a platform and enter your customer ID.");
      return;
    }

    setVerifying(true);
    setError("");
    setNotice("");
    setVerified(null);
    setAmount("");
    setReceipt(null);
    requestIdRef.current = null;

    try {
      const response = await call("betting_validate", {
        biller_code: codeOf(chosen),
        customer_id: customerId.trim()
      });

      const details = response?.data || response;

      // A successful provider response is sufficient to unlock
      // the amount field. Customer name is optional.
      if (
        response?.success === false ||
        details?.valid === false ||
        details?.is_valid === false
      ) {
        throw new Error(
          response?.message ||
          details?.message ||
          "Bigisub could not verify this betting account."
        );
      }

      const customerName =
        details?.customer_name ||
        details?.account_name ||
        details?.name ||
        details?.customer?.name ||
        (
          typeof details?.customer === "string"
            ? details.customer
            : null
        ) ||
        response?.customer_name ||
        customerId.trim();

      setVerified({
        ...details,
        customer_name: customerName,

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
          response?.min_amount ??
          chosen.min_amount ??
          100,

        max_amount:
          details?.max_amount ??
          response?.max_amount ??
          chosen.max_amount ??
          1000000
      });

      setNotice(
        "Customer validated successfully. Enter your funding amount below."
      );
    } catch (err) {
      setError(err.message || "Account verification failed.");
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
        "The provider requires a validation reference. Verify the account again."
      );
      return;
    }

    if (!requestIdRef.current) {
      requestIdRef.current = newRequestId();
    }

    setPaying(true);
    setError("");
    setNotice("Reserving wallet funds and submitting to Bigisub…");

    try {
      const response = await call("purchase", {
        service: "betting-funding",
        request_id: requestIdRef.current,
        biller_code: codeOf(chosen),
        customer_id: customerId.trim(),
        customer_name: verified.customer_name,
        validation_reference:
          verified.validation_reference || undefined,
        amount: value
      });

      const details = response?.data || response;

      const status = normalStatus(
        response?.status ??
        details?.status ??
        response?.receipt?.status
      );

      const actualReceipt = response?.receipt || {};

      const nextReceipt = {
        status,
        platform: nameOf(chosen),
        customer: verified.customer_name,
        customerId: customerId.trim(),

        amount: Number(
          response?.amount ??
          actualReceipt?.amount_debited ??
          actualReceipt?.amount ??
          value
        ),

        reference:
          response?.reference ||
          actualReceipt?.reference ||
          response?.provider_reference ||
          "Awaiting provider reference",

        providerReference:
          response?.provider_reference ||
          actualReceipt?.provider_reference ||
          "Awaiting provider reference",

        balance:
          response?.balance_after ??
          response?.balance ??
          actualReceipt?.balance_after ??
          null,

        date:
          actualReceipt?.created_at ||
          new Date().toISOString(),

        message:
          response?.message ||
          (
            status === "successful"
              ? "Provider confirmed your betting wallet funding."
              : status === "pending"
                ? "Provider is processing your funding request. Do not submit again."
                : "Provider did not confirm the transaction."
          )
      };

      setReceipt(nextReceipt);

      if (status === "successful") {
        setNotice("Bigisub confirmed the funding successfully.");
        requestIdRef.current = null;
      } else if (status === "pending") {
        setNotice(
          "Your transaction is pending. Do not submit it again."
        );
      } else if (status === "failed") {
        setNotice(
          "The provider rejected the request. Check your wallet refund."
        );
        requestIdRef.current = null;
      } else {
        setNotice(
          "The provider response needs confirmation. Do not retry yet."
        );
      }
    } catch (err) {
      setError(
        err.message ||
        "The request could not be completed."
      );

      // Keep the same request ID if the response is uncertain.
      // This helps prevent a duplicate purchase on retry.
      if (!err.uncertain) {
        requestIdRef.current = null;
      }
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
        `Status: ${receipt.status.toUpperCase()}`,
        `Reference: ${receipt.reference}`,
        `Provider reference: ${receipt.providerReference}`,
        `Date: ${new Date(receipt.date).toLocaleString("en-NG")}`,
        receipt.balance !== null
          ? `Wallet balance: ${money(receipt.balance)}`
          : ""
      ].filter(Boolean).join("\n")
    : "";

  async function shareReceipt() {
    if (!receipt) return;

    try {
      if (navigator.share) {
        await navigator.share({
          title: "MOSCAT Betting Funding Receipt",
          text: receiptText
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(receiptText);
        setNotice("Receipt copied. You can share it now.");
      } else {
        setError("Receipt sharing is not supported on this device.");
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        setError("Could not share receipt.");
      }
    }
  }

  const receiptIcon =
    receipt?.status === "successful"
      ? <Check size={24} />
      : receipt?.status === "pending"
        ? <Clock3 size={24} />
        : <XCircle size={24} />;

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

          <h2>Betting account funding</h2>

          <p>
            Select your platform, verify your account and fund it
            with your Moscat wallet.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-alert mb-alert-error" role="alert">
          <AlertCircle size={17} />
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
          <small>Choose one of the available platforms</small>
        </div>

        <button
          type="button"
          onClick={loadPlatforms}
          disabled={loadingPlatforms}
          aria-label="Refresh platforms"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {loadingPlatforms ? (
        <div className="mb-betting-loading">
          <Loader2 className="mb-betting-spin" size={19} />
          Loading platforms…
        </div>
      ) : (
        <div className="mb-betting-grid">
          {platforms.map((item, index) => {
            const active =
              codeOf(item) === codeOf(chosen);

            const [background, foreground] =
              COLORS[index % COLORS.length];

            return (
              <button
                type="button"
                key={codeOf(item)}
                className={`mb-betting-platform ${active ? "is-selected" : ""}`}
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
                  {initials(nameOf(item))}
                </span>

                <span className="mb-betting-platform-name">
                  {nameOf(item)}
                </span>

                {active && (
                  <span className="mb-betting-selected">
                    <Check size={13} />
                  </span>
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
              {initials(nameOf(chosen))}
            </span>

            <div>
              <small>SELECTED PLATFORM</small>
              <b>{nameOf(chosen)}</b>
            </div>
          </div>

          <div className="mb-betting-step-title">
            <span>02</span>

            <div>
              <b>Verify betting account</b>
              <small>
                Enter the customer ID registered with the platform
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
                setReceipt(null);
                setError("");
                setNotice("");
                requestIdRef.current = null;
              }}
              placeholder="Enter betting customer ID"
              autoComplete="off"
            />
          </label>

          <button
            type="button"
            className="mb-secondary-btn"
            onClick={verifyAccount}
            disabled={
              verifying ||
              !customerId.trim() ||
              paying
            }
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
                  {nameOf(chosen)} · {customerId}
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
                    Minimum {money(limits.min)} ·
                    Maximum {money(limits.max)}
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
                  step="1"
                  value={amount}
                  onChange={event => {
                    setAmount(event.target.value);
                    setError("");
                  }}
                  placeholder="Enter amount"
                  disabled={paying}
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
                  !Number.isFinite(Number(amount)) ||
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
                    Sending request to provider…
                  </>
                ) : (
                  <>
                    <Wallet size={18} />
                    Fund with Moscat Wallet
                    <ChevronRight size={18} />
                  </>
                )}
              </button>

              <p className="mb-secure-note">
                <ShieldCheck size={14} />
                Your wallet is processed securely by Moscat.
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
              {receiptIcon}
            </span>

            <h3 id="mb-betting-receipt-title">
              {receipt.status === "successful"
                ? "Funding successful"
                : receipt.status === "pending"
                  ? "Funding pending"
                  : receipt.status === "failed"
                    ? "Funding failed"
                    : "Transaction awaiting confirmation"}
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
                <dt>Provider reference</dt>
                <dd>{receipt.providerReference}</dd>
              </div>

              <div>
                <dt>Status</dt>
                <dd>{receipt.status.toUpperCase()}</dd>
              </div>

              <div>
                <dt>Date</dt>
                <dd>
                  {new Date(receipt.date).toLocaleString("en-NG")}
                </dd>
              </div>

              {receipt.balance !== null && (
                <div>
                  <dt>Wallet balance</dt>
                  <dd>{money(receipt.balance)}</dd>
                </div>
              )}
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
