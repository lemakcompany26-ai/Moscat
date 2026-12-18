import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import ManualDepositPanel from "../components/ManualDepositPanel";
import {
  Wallet as WalletIcon,
  ArrowDownLeft,
  RefreshCw,
  Copy,
  ShieldCheck,
  Clock,
  CheckCircle2,
  ArrowUpRight,
  PlayCircle
} from "lucide-react";

const money = n =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2
  }).format(Number(n || 0));

const videos = {
  korapay: "/wallet-korapay.mp4",
  paystack: "/wallet-paystack.mp4",
  opay: "/wallet-opay.mp4",
  palmpay: "/wallet-palmpay.mp4"
};

function Guide({ title, src }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="mw-guide">
      <div className="mw-guide-heading">
        <span><PlayCircle size={14} /> PAYMENT VIDEO GUIDE</span>
        <strong>{title}</strong>
      </div>

      {!failed ? (
        <video
          controls
          playsInline
          preload="metadata"
          controlsList="nodownload"
          onError={() => setFailed(true)}
          style={{
            display: "block",
            width: "100%",
            maxHeight: "260px",
            background: "#050507",
            borderRadius: "12px",
            objectFit: "contain"
          }}
        >
          <source src={src} type="video/mp4" />
          Your browser does not support this video.
        </video>
      ) : (
        <div className="mw-video-error">
          Video could not be loaded. Please refresh the page.
        </div>
      )}
    </div>
  );
}

function MethodButton({
  provider,
  label,
  paying,
  disabled,
  onClick
}) {
  return (
    <button
      type="button"
      className="mw-primary"
      disabled={disabled || !!paying}
      onClick={onClick}
    >
      {paying === provider ? "Connecting..." : label}
      <ArrowUpRight size={17} />
    </button>
  );
}

export default function Wallet() {
  const [amount, setAmount] = useState("");
  const [balance, setBalance] = useState(0);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);
  const [paystackReady, setPaystackReady] = useState(false);
  const [copied, setCopied] = useState("");

  const showNotice = (message, error = false) => {
    setNotice(message);
    setNoticeError(error);
  };

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const { data: auth, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const user = auth?.user;

      if (!user) {
        setBalance(0);
        setHistory([]);
        return;
      }

      const [walletResult, transactionResult] = await Promise.all([
        supabase
          .from("wallets")
          .select("balance")
          .eq("user_id", user.id)
          .maybeSingle(),

        supabase
          .from("wallet_transactions")
          .select(
            "id,type,amount,description,status,created_at,reference"
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(25)
      ]);

      if (walletResult.error) throw walletResult.error;
      if (transactionResult.error) throw transactionResult.error;

      setBalance(Number(walletResult.data?.balance || 0));
      setHistory(transactionResult.data || []);
    } catch (error) {
      showNotice(
        error.message || "Could not load your wallet.",
        true
      );
    } finally {
      setLoading(false);
    }
  }, []);

  async function checkPaystack() {
    try {
      const { data, error } = await supabase.functions.invoke(
        "paystack-wallet",
        { body: { action: "health" } }
      );

      setPaystackReady(!error && data?.configured === true);
    } catch {
      setPaystackReady(false);
    }
  }

  async function getFunctionError(error, data) {
    if (data?.error) {
      return typeof data.error === "string"
        ? data.error
        : data.error.message || "Payment service returned an error.";
    }

    try {
      const response = error?.context;
      if (response?.clone) {
        const body = await response.clone().json();
        if (body?.error) return body.error;
        if (body?.message) return body.message;
      }
    } catch {}

    return error?.message || "Payment request failed.";
  }

  async function verifyPayment(provider, reference) {
    showNotice("Verifying your payment securely...");

    const functionName =
      provider === "paystack"
        ? "paystack-wallet"
        : "korapay-wallet";

    try {
      const { data, error } = await supabase.functions.invoke(
        functionName,
        {
          body: {
            action: "verify",
            reference
          }
        }
      );

      if (error) {
        throw new Error(await getFunctionError(error, data));
      }

      if (data?.status === "successful") {
        showNotice(
          "Payment confirmed. Your MOSCAT wallet has been credited."
        );
        await load();
      } else {
        showNotice(
          "Payment status: " +
          (data?.status || "pending") +
          ". Your wallet will update after confirmation."
        );
      }
    } catch (error) {
      showNotice(
        error.message || "Verification is pending. Refresh shortly.",
        true
      );
    }
  }

  useEffect(() => {
    load();
    checkPaystack();

    const params = new URLSearchParams(window.location.search);
    const paystackRef = params.get("paystack_reference");
    const koraRef = params.get("reference");

    if (paystackRef) {
      verifyPayment("paystack", paystackRef);
    } else if (koraRef) {
      verifyPayment("korapay", koraRef);
    }

    if (paystackRef || koraRef) {
      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      );
    }
  }, [load]);

  async function fund(provider) {
    const value = Number(amount);

    if (
      !Number.isFinite(value) ||
      value < 100 ||
      value > 5000000
    ) {
      showNotice(
        "Enter an amount between ₦100 and ₦5,000,000.",
        true
      );
      return;
    }

    if (provider === "paystack" && !paystackReady) {
      showNotice(
        "Paystack is not configured yet. Add PAYSTACK_SECRET_KEY in Supabase Edge Function secrets.",
        true
      );
      return;
    }

    setPaying(provider);
    showNotice("");

    try {
      const functionName =
        provider === "paystack"
          ? "paystack-wallet"
          : "korapay-wallet";

      const { data, error } = await supabase.functions.invoke(
        functionName,
        {
          body: {
            action: "init",
            amount: value
          }
        }
      );

      if (error) {
        throw new Error(await getFunctionError(error, data));
      }

      if (!data?.checkout_url) {
        throw new Error(
          data?.error || "Payment checkout URL was not returned."
        );
      }

      window.location.assign(data.checkout_url);
    } catch (error) {
      showNotice(
        error.message || "Payment initialization failed.",
        true
      );
      setPaying("");
    }
  }

  async function copyAccount(bank) {
    try {
      await navigator.clipboard.writeText("9022143559");
      setCopied(bank);
      window.setTimeout(() => setCopied(""), 2200);
    } catch {
      showNotice(
        "Please copy this account number manually: 9022143559",
        true
      );
    }
  }

  return (
    <InnerPage
      title="My Wallet"
      desc="Fund your MOSCAT wallet and manage your payment history."
    >
      <div className="mw-balance">
        <div>
          <small>AVAILABLE WALLET BALANCE</small>
          <h2>{loading ? "Loading..." : money(balance)}</h2>
          <p>
            <ShieldCheck size={14} />
            Verified wallet balance
          </p>
        </div>
        <WalletIcon size={38} />
      </div>

      <section className="mw-fund">
        <div className="mw-section-heading">
          <span>WALLET FUNDING</span>
          <h2>Add money to your wallet</h2>
          <p>Choose your preferred payment method.</p>
        </div>

        <label className="mw-amount">
          <span>Amount in naira (₦)</span>
          <input
            type="number"
            min="100"
            max="5000000"
            step="1"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="Enter amount e.g. 5000"
          />
          <small>Minimum ₦100 · Maximum ₦5,000,000</small>
        </label>

        <div className="mw-method-grid">
          <article className="mw-method">
            <div className="mw-method-top">
              <div className="mw-logo mw-kora">K</div>
              <span className="mw-status mw-active">
                Online checkout
              </span>
            </div>

            <h3>Korapay</h3>
            <p>Pay securely through the Korapay checkout page.</p>

            <MethodButton
              provider="korapay"
              label="Continue with Korapay"
              paying={paying}
              disabled={!amount}
              onClick={() => fund("korapay")}
            />

            <Guide
              title="How to pay with Korapay"
              src={videos.korapay}
            />
          </article>

          <article className="mw-method">
            <div className="mw-method-top">
              <div className="mw-logo mw-stack">P</div>
              <span
                className={
                  "mw-status " +
                  (paystackReady ? "mw-active" : "")
                }
              >
                {paystackReady ? "Online checkout" : "Not configured"}
              </span>
            </div>

            <h3>Paystack</h3>
            <p>Pay securely through the Paystack checkout page.</p>

            <MethodButton
              provider="paystack"
              label={
                paystackReady
                  ? "Continue with Paystack"
                  : "Coming soon"
              }
              paying={paying}
              disabled={!amount || !paystackReady}
              onClick={() => fund("paystack")}
            />

            <Guide
              title="How to pay with Paystack"
              src={videos.paystack}
            />
          </article>
        </div>
      </section>

      <section className="mw-direct">
        <div className="mw-section-heading">
          <span>DIRECT TRANSFER</span>
          <h2>Pay with OPay or PalmPay</h2>
          <p>Transfer directly to the MOSCAT account below.</p>
        </div>

        <div className="mw-direct-grid">
          {["OPay", "PalmPay"].map(bank => (
            <article className="mw-bank" key={bank}>
              <div className="mw-bank-head">
                <div
                  className={
                    "mw-logo " +
                    (bank === "OPay" ? "mw-opay" : "mw-palm")
                  }
                >
                  {bank === "OPay" ? "O" : "P"}
                </div>
                <div>
                  <h3>{bank}</h3>
                  <small>Direct bank transfer</small>
                </div>
              </div>

              <span className="mw-label">ACCOUNT NUMBER</span>
              <strong className="mw-account">9022143559</strong>

              <button
                type="button"
                className="mw-copy"
                onClick={() => copyAccount(bank)}
              >
                <Copy size={15} />
                {copied === bank
                  ? "Copied"
                  : "Copy account number"}
              </button>

              <span className="mw-label">ACCOUNT NAME</span>
              <strong className="mw-account-name">
                Moscat intl
              </strong>

              <p className="mw-transfer-note">
                Transfer the amount entered above. After transferring,
                submit your transfer reference and receipt below.
              </p>

              <Guide
                title={"How to pay with " + bank}
                src={
                  bank === "OPay"
                    ? videos.opay
                    : videos.palmpay
                }
              />
            </article>
          ))}
        </div>

        <div className="mw-warning">
          <Clock size={18} />
          <p>
            <strong>Important:</strong> OPay and PalmPay transfers
            require admin verification. Your wallet is not credited
            automatically when you submit a receipt.
          </p>
        </div>
      </section>

      <ManualDepositPanel />

      <section className="mw-history">
        <div className="mw-history-head">
          <div>
            <span>ACCOUNT ACTIVITY</span>
            <h2>Wallet history</h2>
          </div>

          <button
            type="button"
            onClick={load}
            disabled={loading}
          >
            <RefreshCw size={16} />
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {!history.length ? (
          <div className="mw-empty">
            {loading
              ? "Loading wallet history..."
              : "No wallet transactions yet."}
          </div>
        ) : (
          history.map(t => {
            const credit = ["credit", "refund"].includes(
              String(t.type).toLowerCase()
            );

            return (
              <article className="mw-transaction" key={t.id}>
                <div
                  className={
                    "mw-tx-icon " +
                    (credit ? "mw-positive" : "")
                  }
                >
                  {credit
                    ? <ArrowDownLeft size={19} />
                    : <ArrowUpRight size={19} />}
                </div>

                <div className="mw-tx-info">
                  <strong>
                    {t.description || "Wallet transaction"}
                  </strong>
                  <small>
                    {new Date(t.created_at).toLocaleString()}
                  </small>
                  <small>{t.status || "successful"}</small>
                </div>

                <strong className={credit ? "mw-green" : ""}>
                  {credit ? "+" : "-"}{money(t.amount)}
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
            borderColor: noticeError ? "#9b4141" : "#44365f"
          }}
        >
          <CheckCircle2 size={17} />
          {notice}
        </div>
      )}
    </InnerPage>
  );
                           }
