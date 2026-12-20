
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import {
  ArrowLeft, Check, CircleCheck, Copy, Loader2,
  RefreshCw, ShieldCheck, Ticket, UserRoundCheck,
  Wallet, ChevronRight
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
  ["#b3d5f2", "#101d2b"]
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

      const rows = normaliseRows(response)
        .filter(item =>
          billerCode(item) && billerName(item)
        );

      const unique = [
        ...new Map(
          rows.map(item => [
            billerCode(item).toLowerCase(),
            item
          ])
        ).values()
      ];

      setPlatforms(unique.slice(0, 10));

      if (!unique.length) {
        setNotice(
          "Bigisub returned no supported betting platforms. Please refresh shortly."
        );
      } else if (unique.length < 10) {
        setNotice(
          `Bigisub currently returned ${unique.length} supported platforms. Only live providers are displayed.`
        );
      }
    } catch (err) {
      setPlatforms([]);
      setError(
        err?.message ||
        "Could not load betting platforms."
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
    setNotice("");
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
    setNotice("");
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
        !customerName &&
        details?.valid !== true &&
        details?.is_valid !== true
      ) {
        throw new Error(
          response?.message ||
          "The provider did not return a verified account name. Check the ID and try again."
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
        "Betting account verified. Confirm the name before funding."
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

      const status = String(
        response?.status ||
        response?.receipt?.status ||
        "processing"
      ).toLowerCase();

      const pending = [
        "processing",
        "pending",
        "queued"
      ].includes(status);

      setReceipt({
        status: pending ? "Pending" : "successful",
        amount: Number(
          response?.amount ??
          response?.receipt?.amount_debited ??
          value
        ),
        reference:
          response?.reference ||
          response?.receipt?.reference ||
          response?.request_id ||
          "—",
        platform: billerName(chosen),
        customer: verified.customer_name,
        customerId: customerId.trim(),
        date: new Date().toLocaleString("en-NG"),
        message:
          response?.message ||
          (
            pending
              ? "Your payment is being confirmed."
              : "Betting wallet funding completed."
          )
      });

      setNotice(
        pending
          ? "Your request is pending provider confirmation. Do not submit it again."
          : "Betting wallet funded successfully."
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
            Select a provider, verify your account,
            then fund securely.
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
          <small>Live platforms provided by Bigisub</small>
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
          Loading supported platforms…
        </div>
      ) : platforms.length ? (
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
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mb-betting-empty">
          No live betting platforms were returned.
          Refresh to try again.
        </div>
      )}

      {chosen && (
        <div className="mb-betting-form">

          <div className="mb-betting-selected-summary">
            <span
              className="mb-betting-brand large"
              style={{
                background:
                  PLATFORM_COLORS[
                    Math.max(
                      0,
                      platforms.findIndex(
                        item =>
                          billerCode(item) ===
                          billerCode(chosen)
                      )
                    ) % PLATFORM_COLORS.length
                  ][0],
                color:
                  PLATFORM_COLORS[
                    Math.max(
                      0,
                      platforms.findIndex(
                        item =>
                          billerCode(item) ===
                          billerCode(chosen)
                      )
                    ) % PLATFORM_COLORS.length
                  ][1]
              }}
            >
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
                : "Funding request completed"}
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
