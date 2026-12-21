
import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import ManualDepositPanel from "../components/ManualDepositPanel";
import {
  Wallet as WalletIcon,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  CreditCard,
  Landmark,
  AlertTriangle
} from "lucide-react";

const money = n => new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 2
}).format(Number(n || 0));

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
  const [balance, setBalance] = useState(0);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState("");
  const [notice, setNotice] = useState("");
  const [isError, setIsError] = useState(false);

  const [funding, setFunding] = useState({
    paystack_enabled: true,
    korapay_enabled: true,
    manual_enabled: true,
    notice: ""
  });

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

      const [w, t, f] = await Promise.all([
        supabase.from("wallets")
          .select("balance")
          .eq("user_id", auth.user.id)
          .maybeSingle(),

        supabase.from("wallet_transactions")
          .select("id,type,amount,description,status,created_at,reference")
          .eq("user_id", auth.user.id)
          .order("created_at", { ascending: false })
          .limit(25),

        supabase.from("moscat_wallet_funding_settings")
          .select("paystack_enabled,korapay_enabled,manual_enabled,notice")
          .eq("id", true)
          .maybeSingle()
      ]);

      if (w.error) throw w.error;
      if (t.error) throw t.error;
      if (f.error) throw f.error;

      setBalance(Number(w.data?.balance || 0));
      setHistory(t.data || []);

      if (f.data) {
        setFunding({
          paystack_enabled: f.data.paystack_enabled,
          korapay_enabled: f.data.korapay_enabled,
          manual_enabled: f.data.manual_enabled,
          notice: f.data.notice || ""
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

    notify("Checking your payment with the provider...");

    try {
      const fn = provider === "paystack"
        ? "paystack-wallet"
        : "korapay-wallet";

      const { data, error } = await supabase.functions.invoke(fn, {
        body: { action: "verify", reference }
      });

      if (error) throw Error(await errorMessage(error, data));

      if (data?.status === "successful") {
        notify("Payment verified. Your wallet has been credited.");
        await load();
      } else {
        notify(
          "Payment is " + (data?.status || "pending") +
          ". Your wallet will update after provider confirmation."
        );
      }
    } catch (error) {
      notify(error.message || "Payment verification is pending.", true);
    }
  }, [load]);

  useEffect(() => {
    load();

    const params = new URLSearchParams(window.location.search);
    const paystackRef =
      params.get("paystack_reference") || params.get("reference");

    const koraRef =
      params.get("korapay_reference") ||
      params.get("payment_reference") ||
      (params.get("provider") === "korapay"
        ? params.get("reference")
        : null);

    if (paystackRef) verify("paystack", paystackRef);
    else if (koraRef) verify("korapay", koraRef);

    if (paystackRef || koraRef) {
      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      );
    }
  }, [load, verify]);

  async function checkout(provider) {
    const enabled = provider === "paystack"
      ? funding.paystack_enabled
      : funding.korapay_enabled;

    if (!enabled) {
      notify(provider + " funding is currently unavailable.", true);
      return;
    }

    const value = Number(amount);

    if (!Number.isFinite(value) || value < 100 || value > 5000000) {
      notify("Enter an amount between ₦100 and ₦5,000,000.", true);
      return;
    }

    if (Math.round(value * 100) !== value * 100) {
      notify("Enter an amount with no more than two decimal places.", true);
      return;
    }

    setPaying(provider);
    notify("");

    try {
      const fn = provider === "paystack"
        ? "paystack-wallet"
        : "korapay-wallet";

      const { data, error } = await supabase.functions.invoke(fn, {
        body: { action: "init", amount: value }
      });

      if (error) throw Error(await errorMessage(error, data));

      const url = data?.checkout_url ||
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
      const allowed = provider === "paystack"
        ? ["paystack.com"]
        : ["korapay.com"];

      if (
        parsed.protocol !== "https:" ||
        !allowed.some(host =>
          parsed.hostname === host ||
          parsed.hostname.endsWith("." + host)
        )
      ) {
        throw Error("Invalid payment provider checkout address.");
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
      <div className="mw-balance">
        <div>
          <small>AVAILABLE BALANCE</small>
          <h2>{loading ? "Loading..." : money(balance)}</h2>
          <p><ShieldCheck size={14} /> Secure wallet</p>
        </div>
        <WalletIcon size={38} />
      </div>

      <section className="mw-fund">
        <div className="mw-section-heading">
          <span>ADD MONEY</span>
          <h2>Fund your wallet</h2>
          <p>Enter an amount and choose your payment method.</p>
        </div>

        {funding.notice && (
          <div className="mw-secure-note" role="status">
            <AlertTriangle size={18} />
            <span>{funding.notice}</span>
          </div>
        )}

        <label className="mw-amount">
          <span>Amount (NGN)</span>
          <input
            type="number"
            inputMode="decimal"
            min="100"
            max="5000000"
            step="0.01"
            placeholder="Enter amount"
            value={amount}
            onChange={e => setAmount(e.target.value)}
          />
          <small>Minimum ₦100 · Maximum ₦5,000,000</small>
        </label>

        <div className="mw-presets">
          {presets.map(n => (
            <button
              type="button"
              key={n}
              className={Number(amount) === n ? "active" : ""}
              onClick={() => setAmount(String(n))}
            >
              {money(n)}
            </button>
          ))}
        </div>

        <div className="mw-method-grid">
          <article className="mw-method">
            <div className="mw-method-top">
              <span className="mw-logo mw-stack">P</span>
              <span className={
                "mw-status " +
                (funding.paystack_enabled ? "mw-active" : "")
              }>
                {funding.paystack_enabled ? "Available" : "Unavailable"}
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
                !amount ||
                !funding.paystack_enabled
              }
              onClick={() => checkout("paystack")}
            >
              {paying === "paystack"
                ? <><Loader2 size={17} /> Opening checkout...</>
                : funding.paystack_enabled
                  ? <>Continue with Paystack <CreditCard size={17} /></>
                  : "Temporarily unavailable"}
            </button>
          </article>

          <article className="mw-method">
            <div className="mw-method-top">
              <span className="mw-logo mw-kora">K</span>
              <span className={
                "mw-status " +
                (funding.korapay_enabled ? "mw-active" : "")
              }>
                {funding.korapay_enabled ? "Available" : "Unavailable"}
              </span>
            </div>

            <h3>Korapay</h3>
            <p>Continue to the secure Korapay checkout page.</p>

            <button
              className="mw-primary"
              type="button"
              disabled={
                !!paying ||
                !amount ||
                !funding.korapay_enabled
              }
              onClick={() => checkout("korapay")}
            >
              {paying === "korapay"
                ? <><Loader2 size={17} /> Opening checkout...</>
                : funding.korapay_enabled
                  ? <>Continue with Korapay <CreditCard size={17} /></>
                  : "Temporarily unavailable"}
            </button>
          </article>

          {funding.manual_enabled && (
            <article className="mw-method mw-manual-method">
              <div className="mw-method-top">
                <span className="mw-logo mw-opay">
                  <Landmark size={20} />
                </span>
                <span className="mw-status">Admin verified</span>
              </div>

              <h3>Manual payment</h3>
              <p>
                Transfer to the displayed bank account and upload your receipt.
              </p>

              <a href="#manual-deposit" className="mw-primary">
                Continue with manual payment
                <ArrowDownLeft size={17} />
              </a>
            </article>
          )}
        </div>

        <div className="mw-secure-note">
          <ShieldCheck size={18} />
          <span>
            Online payments are credited only after secure provider
            verification. Manual transfers require admin approval.
          </span>
        </div>
      </section>

      {funding.manual_enabled && (
        <div id="manual-deposit">
          <ManualDepositPanel />
        </div>
      )}

      <section className="mw-history">
        <div className="mw-history-head">
          <div>
            <span>WALLET RECORDS</span>
            <h2>Recent transactions</h2>
          </div>

          <button type="button" onClick={load} disabled={loading}>
            <RefreshCw size={16} /> Refresh
          </button>
        </div>

        {!history.length ? (
          <div className="mw-empty">
            {loading
              ? "Loading transactions..."
              : "No wallet transactions yet."}
          </div>
        ) : history.map(t => {
          const credit = ["credit", "refund"].includes(
            String(t.type).toLowerCase()
          );

          return (
            <article className="mw-transaction" key={t.id}>
              <div className={"mw-tx-icon " + (credit ? "mw-positive" : "")}>
                {credit
                  ? <ArrowDownLeft size={19} />
                  : <ArrowUpRight size={19} />}
              </div>

              <div className="mw-tx-info">
                <strong>{t.description || "Wallet transaction"}</strong>
                <small>{new Date(t.created_at).toLocaleString()}</small>
                <small>{t.status || "Recorded"}</small>
              </div>

              <strong className={credit ? "mw-green" : ""}>
                {credit ? "+" : "-"}{money(t.amount)}
              </strong>
            </article>
          );
        })}
      </section>

      {notice && (
        <div
          className="mw-notice"
          role="status"
          style={{
            borderColor: isError ? "#a74747" : "#287c55"
          }}
        >
          {isError
            ? <ShieldCheck size={17} />
            : <CheckCircle2 size={17} />}
          {notice}
        </div>
      )}
    </InnerPage>
  );
}
