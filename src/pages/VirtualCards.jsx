import CardWalletSlider from "../components/CardWalletSlider";
import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import "./VirtualCards.css";

const ENDPOINT = "ufitpay-cards";

const EMPTY_FORM = {
  first_name: "",
  last_name: "",
  phone: "",
  address: "",
  state: "",
  country: "Nigeria",
  postal_code: "",
  kyc_method: "NIGERIAN_NIN",
  id_number: "",
  id_image: "",
  back_id_image: "",
  selfie_image: ""
};

const money = (value, currency = "NGN") =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 2
  }).format(Number(value || 0));

const dateTime = value =>
  value ? new Date(value).toLocaleString("en-NG") : "—";

const makeReference = prefix =>
  `${prefix}-${crypto.randomUUID()}`;

async function imageData(file) {
  if (!file) return "";
  if (!file.type.startsWith("image/")) {
    throw new Error("Select a valid image.");
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error("Each image must be below 4MB.");
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.readAsDataURL(file);
  });
}

export default function VirtualCards() {
  const [cards, setCards] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [details, setDetails] = useState(null);
  const [wallets, setWallets] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [tab, setTab] = useState("cards");
  const [currency, setCurrency] = useState("USD");
  const [form, setForm] = useState(EMPTY_FORM);
  const [idFile, setIdFile] = useState(null);
  const [backFile, setBackFile] = useState(null);
  const [selfieFile, setSelfieFile] = useState(null);

  const [pinStatus, setPinStatus] = useState(null);
  const [pinModal, setPinModal] = useState(null);
  const [pin, setPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pendingAction, setPendingAction] = useState(null);

  const [amount, setAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [billing, setBilling] = useState({
    address: "",
    city: "",
    state: "",
    country: "Nigeria",
    postal_code: ""
  });

  const [otp, setOtp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const selectedCard = cards.find(c => c.id === selectedId);

  const callApi = useCallback(async body => {
    const { data, error } = await supabase.functions.invoke(
      ENDPOINT,
      { body }
    );

    if (error) {
      let detail = error.message || "Request failed.";
      try {
        const response = error.context;
        if (response?.json) {
          const payload = await response.json();
          detail = payload.error || payload.message || detail;
        }
      } catch {}
      throw new Error(data?.error || detail);
    }

    if (data?.error) throw new Error(data.error);
    return data;
  }, []);

  const refreshWallet = useCallback(async () => {
    const result = await callApi({ action: "wallet_summary" });
    setWallets(result.wallets);
  }, [callApi]);

  const refreshPinStatus = useCallback(async () => {
    const result = await callApi({
      action: "transaction_pin_status"
    });
    setPinStatus(result);
    return result;
  }, [callApi]);

  const loadCards = useCallback(async preferred => {
    const result = await callApi({ action: "list_cards" });
    const rows = result.cards || [];
    setCards(rows);

    const next =
      preferred ||
      (rows.some(c => c.id === selectedId)
        ? selectedId
        : rows[0]?.id || "");

    setSelectedId(next);
    return rows;
  }, [callApi, selectedId]);

  const loadTransactions = useCallback(async id => {
    if (!id) {
      setTransactions([]);
      return;
    }
    const result = await callApi({
      action: "transactions",
      card_id: id
    });
    setTransactions(result.transactions || []);
  }, [callApi]);

  const loadNotifications = useCallback(async id => {
    if (!id) {
      setNotifications([]);
      return;
    }
    const result = await callApi({
      action: "notifications",
      card_id: id
    });
    setNotifications(result.notifications || []);
  }, [callApi]);

  useEffect(() => {
    let alive = true;

    async function init() {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!data.user) throw new Error("Please sign in first.");

        const [pinResult, walletResult, cardResult] =
          await Promise.all([
            callApi({ action: "transaction_pin_status" }),
            callApi({ action: "wallet_summary" }),
            callApi({ action: "list_cards" })
          ]);

        if (!alive) return;

        setPinStatus(pinResult);
        setWallets(walletResult.wallets);
        setCards(cardResult.cards || []);
        if (cardResult.cards?.length) {
          setSelectedId(cardResult.cards[0].id);
        }
      } catch (e) {
        if (alive) setErrorMessage(e.message);
      } finally {
        if (alive) setLoading(false);
      }
    }

    init();
    return () => { alive = false; };
  }, [callApi]);

  useEffect(() => {
    if (!selectedId) {
      setTransactions([]);
      setNotifications([]);
      setDetails(null);
      return;
    }

    loadTransactions(selectedId).catch(e => setErrorMessage(e.message));
    loadNotifications(selectedId).catch(e => setErrorMessage(e.message));
  }, [selectedId, loadTransactions, loadNotifications]);

  // Listen for provider OTP notifications.
  useEffect(() => {
    let alive = true;

    async function listen() {
      const { data } = await supabase.auth.getUser();
      if (!alive || !data.user?.id) return;

      const channel = supabase
        .channel(`ufitpay-card:${data.user.id}`, {
          config: { private: true }
        })
        .on("broadcast", { event: "card_otp" }, ({ payload }) => {
          setOtp({
            code: String(payload?.otp || ""),
            source: payload?.request_source || "Online merchant",
            time: payload?.datetime || new Date().toISOString()
          });
        })
        .subscribe();

      return () => supabase.removeChannel(channel);
    }

    let cleanup;
    listen().then(fn => { cleanup = fn; }).catch(() => {});
    return () => {
      alive = false;
      if (cleanup) cleanup();
    };
  }, []);

  function showPin(action) {
    setPendingAction(() => action);
    setPin("");
    setPinModal("verify");
    setErrorMessage("");
  }

  async function submitPin() {
    if (!/^\d{6}$/.test(pin)) {
      setErrorMessage("Enter your six-digit transaction PIN.");
      return;
    }

    setBusy("pin");
    setErrorMessage("");

    try {
      await callApi({
        action: "verify_transaction_pin",
        pin
      });

      const action = pendingAction;
      setPinModal(null);
      setPin("");
      setPendingAction(null);

      if (action) await action(pin);
    } catch (e) {
      setErrorMessage(e.message);
    } finally {
      setBusy("");
    }
  }

  async function createPin() {
    if (!/^\d{6}$/.test(newPin)) {
      setErrorMessage("Your PIN must contain six digits.");
      return;
    }
    if (newPin !== confirmPin) {
      setErrorMessage("Your PIN confirmation does not match.");
      return;
    }

    setBusy("create-pin");
    setErrorMessage("");

    try {
      await callApi({
        action: "create_transaction_pin",
        pin: newPin
      });
      await refreshPinStatus();
      setPinModal(null);
      setNewPin("");
      setConfirmPin("");
      setMessage("Your MOSCAT transaction PIN has been created.");
    } catch (e) {
      setErrorMessage(e.message);
    } finally {
      setBusy("");
    }
  }

  async function changeTransactionPin() {
    if (!/^\d{6}$/.test(newPin) || newPin !== confirmPin) {
      setErrorMessage("Enter and confirm the same six-digit PIN.");
      return;
    }

    setBusy("change-pin");
    setErrorMessage("");

    try {
      await callApi({
        action: "change_transaction_pin",
        current_pin: pin,
        new_pin: newPin
      });
      setPinModal(null);
      setPin("");
      setNewPin("");
      setConfirmPin("");
      setMessage("Your transaction PIN has been changed.");
    } catch (e) {
      setErrorMessage(e.message);
    } finally {
      setBusy("");
    }
  }

  async function beginCreate(currencyValue) {
    setCurrency(currencyValue);
    setErrorMessage("");

    if (!pinStatus?.has_pin) {
      setPinModal("create");
      return;
    }

    showPin(async transactionPin => {
      const requestReference = makeReference("MOSCAT-CARD-CREATE");

      setBusy("reserve");
      try {
        const result = await callApi({
          action: "reserve_creation_fee",
          currency: currencyValue,
          request_reference: requestReference,
          transaction_pin: transactionPin
        });

        sessionStorage.setItem(
          "moscat_card_creation_reference",
          result.request_reference
        );
        sessionStorage.setItem(
          "moscat_card_creation_currency",
          currencyValue
        );

        setTab("application");
        setMessage(
          `${money(result.fee)} creation fee reserved. Complete your application.`
        );
      } finally {
        setBusy("");
      }
    });
  }

  async function cancelApplication() {
    const requestReference = sessionStorage.getItem(
      "moscat_card_creation_reference"
    );
    if (!requestReference) {
      setTab("cards");
      return;
    }

    setBusy("cancel");
    try {
      const result = await callApi({
        action: "cancel_creation_reservation",
        request_reference: requestReference
      });
      sessionStorage.removeItem("moscat_card_creation_reference");
      sessionStorage.removeItem("moscat_card_creation_currency");
      setTab("cards");
      setMessage(result.refunded
        ? "Application cancelled. Your creation fee has been refunded."
        : "Application cancelled.");
      await refreshWallet();
    } catch (e) {
      setErrorMessage(e.message);
    } finally {
      setBusy("");
    }
  }

  async function createCard(event) {
    event.preventDefault();

    const reference = sessionStorage.getItem(
      "moscat_card_creation_reference"
    );
    const selectedCurrency = sessionStorage.getItem(
      "moscat_card_creation_currency"
    );

    if (!reference || !selectedCurrency) {
      setErrorMessage("Please select a card currency and reserve its fee first.");
      setTab("create");
      return;
    }

    showPin(async transactionPin => {
      setBusy("create-card");
      try {
        const payload = { ...form };

        if (form.kyc_method === "SELFIE_IMAGE") {
          if (!selfieFile) throw new Error("Upload your selfie image.");
          payload.selfie_image = await imageData(selfieFile);
        } else {
          if (!idFile) throw new Error("Upload your identity document.");
          if (!form.id_number.trim()) {
            throw new Error("Enter your identity document number.");
          }
          payload.id_image = await imageData(idFile);
          if (backFile) {
            payload.back_id_image = await imageData(backFile);
          }
        }

        const result = await callApi({
          action: "create_card",
          currency: selectedCurrency,
          request_reference: reference,
          transaction_pin: transactionPin,
          form: payload
        });

        sessionStorage.removeItem("moscat_card_creation_reference");
        sessionStorage.removeItem("moscat_card_creation_currency");

        setForm(EMPTY_FORM);
        setIdFile(null);
        setBackFile(null);
        setSelfieFile(null);

        await loadCards(result.card?.id);
        await refreshWallet();

        setDetails(null);
        setTab("cards");
        setMessage(
          "Your card application was submitted. Check its status below."
        );
      } finally {
        setBusy("");
      }
    });
  }

  async function revealDetails() {
    if (!selectedId) return;

    showPin(async transactionPin => {
      setBusy("details");
      try {
        const result = await callApi({
          action: "details",
          card_id: selectedId,
          transaction_pin: transactionPin
        });
        setDetails(result.card);
      } finally {
        setBusy("");
      }
    });
  }

  async function fundCard(event) {
    event.preventDefault();
    const value = Number(amount);

    if (!selectedId || !Number.isFinite(value) || value <= 0) {
      setErrorMessage("Enter a valid funding amount.");
      return;
    }

    showPin(async transactionPin => {
      setBusy("fund");
      try {
        const result = await callApi({
          action: "fund",
          card_id: selectedId,
          amount: value,
          transaction_pin: transactionPin
        });

        setAmount("");
        await loadCards(selectedId);
        await refreshWallet();

        setMessage(
          result.processing
            ? "Your funding request is processing. Please check again shortly."
            : "Your card funding request was confirmed."
        );
      } finally {
        setBusy("");
      }
    });
  }

  async function withdrawCard(event) {
    event.preventDefault();
    const value = Number(withdrawAmount);

    if (!selectedId || !Number.isFinite(value) || value <= 0) {
      setErrorMessage("Enter a valid withdrawal amount.");
      return;
    }

    showPin(async transactionPin => {
      setBusy("withdraw");
      try {
        const result = await callApi({
          action: "withdraw",
          card_id: selectedId,
          amount: value,
          request_reference: makeReference("MOSCAT-WITHDRAW"),
          transaction_pin: transactionPin
        });

        setWithdrawAmount("");
        await refreshWallet();
        await loadCards(selectedId);

        setMessage(
          result.processing
            ? "Withdrawal is processing and requires confirmation."
            : `Withdrawal credited to your MOSCAT ${selectedCard.currency} wallet.`
        );
      } finally {
        setBusy("");
      }
    });
  }

  async function cardStatus() {
    if (!selectedCard) return;

    const next =
      selectedCard.status === "active" ? "inactive" : "active";

    showPin(async transactionPin => {
      setBusy("status");
      try {
        await callApi({
          action: "status",
          card_id: selectedId,
          status: next,
          transaction_pin: transactionPin
        });
        await loadCards(selectedId);
        setMessage(next === "inactive" ? "Card frozen." : "Card reactivated.");
      } finally {
        setBusy("");
      }
    });
  }

  async function renewMaintenance() {
    if (!selectedCard) return;

    showPin(async transactionPin => {
      setBusy("renew");
      try {
        const result = await callApi({
          action: "renew_maintenance",
          card_id: selectedId,
          request_reference: makeReference("MOSCAT-MAINT"),
          transaction_pin: transactionPin
        });

        await loadCards(selectedId);
        await refreshWallet();
        setMessage(
          `Maintenance renewed. Next due: ${dateTime(result.maintenance_due_at)}`
        );
      } finally {
        setBusy("");
      }
    });
  }

  async function saveBilling(event) {
    event.preventDefault();

    showPin(async transactionPin => {
      setBusy("billing");
      try {
        const result = await callApi({
          action: "update_billing_address",
          card_id: selectedId,
          address: billing,
          transaction_pin: transactionPin
        });
        setMessage(result.message || "Billing address saved.");
        await loadCards(selectedId);
      } finally {
        setBusy("");
      }
    });
  }

  async function changeIssuerPin() {
    if (!/^\d{4,6}$/.test(newPin)) {
      setErrorMessage("Enter a four to six digit card PIN.");
      return;
    }

    showPin(async transactionPin => {
      setBusy("issuer-pin");
      try {
        const result = await callApi({
          action: "change_pin",
          card_id: selectedId,
          pin: newPin,
          transaction_pin: transactionPin
        });

        setNewPin("");
        setMessage(result.pin
          ? `Issuer confirmed your new card PIN: ${result.pin}. Store it securely.`
          : "Issuer card PIN change request completed.");
      } finally {
        setBusy("");
      }
    });
  }

  function printReceipt(tx) {
    const win = window.open("", "_blank", "width=650,height=750");
    if (!win) {
      setErrorMessage("Allow pop-ups to print your receipt.");
      return;
    }

    const safe = value =>
      String(value ?? "—").replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[c]);

    win.document.write(`
      <!doctype html>
      <html>
      <head>
        <title>MOSCAT Card Receipt</title>
        <style>
          body{font:14px Arial;padding:35px;color:#171323}
          h1{color:#6541a5}
          .line{display:flex;justify-content:space-between;
          gap:15px;padding:13px 0;border-bottom:1px solid #ddd}
          strong{text-align:right;overflow-wrap:anywhere}
          footer{margin-top:30px;color:#777;font-size:11px}
        </style>
      </head>
      <body>
        <h1>MOSCAT</h1>
        <p>Virtual card transaction receipt</p>
        <h2>${safe(tx.narration || "Card payment")}</h2>
        <div class="line"><span>Amount</span><strong>${safe(money(tx.amount, tx.currency))}</strong></div>
        <div class="line"><span>Fees</span><strong>${safe(money(tx.fees, tx.currency))}</strong></div>
        <div class="line"><span>Merchant</span><strong>${safe(tx.merchant)}</strong></div>
        <div class="line"><span>Status</span><strong>${safe(tx.status)}</strong></div>
        <div class="line"><span>Reference</span><strong>${safe(tx.provider_reference)}</strong></div>
        <div class="line"><span>Date</span><strong>${safe(dateTime(tx.occurred_at))}</strong></div>
        <footer>Generated from MOSCAT's recorded card transaction.</footer>
        <script>window.onload=()=>window.print()<\/script>
      </body>
      </html>
    `);
    win.document.close();
  }
  
<CardWalletSlider
  onCreateCard={({ action, currency }) => {
    if (action === "create") {
      // Connect this to your existing creation-fee
      // reservation and card application flow.
      setSelectedCurrency(currency);
      setShowCreateCardForm(true);
    }

    if (action === "view_balance") {
      // Open your existing transaction-PIN verification
      // before fetching and displaying the real balance.
      setPinAction({
        type: "view_balance",
        currency,
      });
      setShowTransactionPin(true);
    }
  }}
/>
  
  return (
    <InnerPage
      title="Create Card Wallet"
      subtitle="Your MOSCAT USD and Naira card wallets"
    >
      <div className="ufc-page">
        <header className="ufc-hero">
          <div>
            <span className="ufc-eyebrow">MOSCAT CARD WALLET</span>
            <h2>Your cards. Your control.</h2>
            <p>
              Create and manage your USD and Naira virtual cards
              securely with your MOSCAT transaction PIN.
            </p>
          </div>
          <div className="ufc-brand-mark">M</div>
        </header>

        {message && <div className="ufc-message">{message}</div>}
        {errorMessage && (
          <div className="ufc-error" role="alert">
            {errorMessage}
            <button onClick={() => setErrorMessage("")}>Dismiss</button>
          </div>
        )}

        {loading ? (
          <section className="ufc-panel">Loading your card wallet…</section>
        ) : (
          <>
            <section className="ufc-wallet-strip">
              <div>
                <small>MOSCAT main NGN wallet</small>
                <strong>{money(wallets?.ngn?.balance || 0)}</strong>
              </div>
              <div>
                <small>MOSCAT USD wallet</small>
                <strong>{money(wallets?.usd?.balance || 0, "USD")}</strong>
              </div>
            </section>

            <nav className="ufc-tabs">
              {[
                ["cards", "My cards"],
                ["create", "Create card"],
                ["history", "Transactions"],
                ["alerts", "Notifications"],
                ["security", "Security"]
              ].map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={tab === value ? "active" : ""}
                  onClick={() => setTab(value)}
                >
                  {label}
                </button>
              ))}
            </nav>

            {tab === "create" && (
              <section className="ufc-panel">
                <h3>Choose your card currency first</h3>
                <p className="ufc-muted">
                  The card creation fee is charged once from your
                  MOSCAT main Naira wallet.
                </p>

                <div className="ufc-create-grid">
                  <button
                    className="ufc-currency-card usd"
                    onClick={() => beginCreate("USD")}
                    disabled={!!busy}
                  >
                    <span>🇺🇸 USD CARD</span>
                    <strong>$</strong>
                    <b>USD virtual card</b>
                    <small>Creation fee: ₦3,000</small>
                    <span className="ufc-create-action">Continue</span>
                  </button>

                  <button
                    className="ufc-currency-card ngn"
                    onClick={() => beginCreate("NGN")}
                    disabled={!!busy}
                  >
                    <span>🇳🇬 NAIRA CARD</span>
                    <strong>₦</strong>
                    <b>NGN virtual card</b>
                    <small>Creation fee: ₦2,000</small>
                    <span className="ufc-create-action">Continue</span>
                  </button>
                </div>
              </section>
            )}

            {tab === "application" && (
              <form className="ufc-panel ufc-form" onSubmit={createCard}>
                <h3>Cardholder application</h3>
                <div className="ufc-fee-note">
                  Your creation fee has been reserved. Complete your
                  details carefully before submitting.
                </div>

                <div className="ufc-two-col">
                  <label>First name
                    <input required value={form.first_name}
                      onChange={e => setForm({ ...form, first_name: e.target.value })}/>
                  </label>
                  <label>Last name
                    <input required value={form.last_name}
                      onChange={e => setForm({ ...form, last_name: e.target.value })}/>
                  </label>
                </div>

                <label>Phone number
                  <input required type="tel" value={form.phone}
                    onChange={e => setForm({ ...form, phone: e.target.value })}/>
                </label>

                <label>Residential address
                  <input required value={form.address}
                    onChange={e => setForm({ ...form, address: e.target.value })}/>
                </label>

                <div className="ufc-two-col">
                  <label>State
                    <input required value={form.state}
                      onChange={e => setForm({ ...form, state: e.target.value })}/>
                  </label>
                  <label>Country
                    <input required value={form.country}
                      onChange={e => setForm({ ...form, country: e.target.value })}/>
                  </label>
                </div>

                <label>Postal code
                  <input required value={form.postal_code}
                    onChange={e => setForm({ ...form, postal_code: e.target.value })}/>
                </label>

                <label>Identity verification method
                  <select
                    value={form.kyc_method}
                    onChange={e => setForm({
                      ...form,
                      kyc_method: e.target.value,
                      id_number: ""
                    })}
                  >
                    <option value="NIGERIAN_NIN">Nigerian NIN</option>
                    <option value="NIGERIAN_INTERNATIONAL_PASSPORT">
                      Nigerian international passport
                    </option>
                    <option value="NIGERIAN_PVC">Nigerian PVC</option>
                    <option value="NIGERIAN_DRIVERS_LICENSE">
                      Nigerian driver's licence
                    </option>
                    <option value="SELFIE_IMAGE">Selfie image</option>
                  </select>
                </label>

                {form.kyc_method === "SELFIE_IMAGE" ? (
                  <label>Selfie image
                    <input type="file" accept="image/*" required
                      onChange={e => setSelfieFile(e.target.files?.[0] || null)}/>
                  </label>
                ) : (
                  <>
                    <label>Identity document number
                      <input required value={form.id_number}
                        onChange={e => setForm({ ...form, id_number: e.target.value })}/>
                    </label>
                    <label>Front of identity document
                      <input type="file" accept="image/*" required
                        onChange={e => setIdFile(e.target.files?.[0] || null)}/>
                    </label>
                    <label>Back of identity document (if applicable)
                      <input type="file" accept="image/*"
                        onChange={e => setBackFile(e.target.files?.[0] || null)}/>
                    </label>
                  </>
                )}

                <p className="ufc-privacy-note">
                  Your identity information is submitted for issuer KYC
                  verification. Only upload your own documents.
                </p>

                <button className="ufc-primary" disabled={!!busy}>
                  {busy ? "Submitting application…" : "Submit card application"}
                </button>
                <button type="button" className="ufc-secondary"
                  onClick={cancelApplication} disabled={!!busy}>
                  Cancel application and request refund
                </button>
              </form>
            )}

            {tab === "cards" && (
              <>
                {!cards.length ? (
                  <section className="ufc-panel ufc-empty">
                    <div className="ufc-empty-icon">▣</div>
                    <h3>No card issued yet</h3>
                    <p>Create your first USD or Naira card wallet.</p>
                    <button className="ufc-primary" onClick={() => setTab("create")}>
                      Create card
                    </button>
                  </section>
                ) : (
                  <>
                    <div className="ufc-card-carousel">
                      {[...cards].sort((a, b) =>
                        a.currency === "USD" ? -1 : b.currency === "USD" ? 1 : 0
                      ).map(card => (
                        <button
                          key={card.id}
                          className={`ufc-real-card ${card.currency.toLowerCase()} ${selectedId === card.id ? "selected" : ""}`}
                          onClick={() => {
                            setSelectedId(card.id);
                            setDetails(null);
                          }}
                        >
                          <div className="ufc-card-head">
                            <b>MOSCAT</b>
                            <span>{card.currency === "USD" ? "USD" : "NAIRA"}</span>
                          </div>
                          <div className="ufc-chip">▦</div>
                          <div className="ufc-card-number">
                            {card.masked_pan || "•••• •••• •••• ••••"}
                          </div>
                          <div className="ufc-card-foot">
                            <span>{card.name_on_card || "MOSCAT CARDHOLDER"}</span>
                            <b>{card.brand || card.currency}</b>
                          </div>
                          <small>{card.currency} CARD WALLET</small>
                        </button>
                      ))}
                    </div>

                    {selectedCard && (
                      <div className="ufc-card-columns">
                        <section className="ufc-panel">
                          <div className="ufc-section-heading">
                            <h3>{selectedCard.currency} card wallet</h3>
                            <span className={`ufc-status ${selectedCard.status}`}>
                              {selectedCard.status}
                            </span>
                          </div>

                          <div className="ufc-hidden-balance">
                            <small>Card balance</small>
                            {details ? (
                              <strong>
                                {money(details.balance, selectedCard.currency)}
                              </strong>
                            ) : (
                              <strong className="ufc-hidden-value">••••••</strong>
                            )}
                            <button className="ufc-primary"
                              onClick={revealDetails} disabled={!!busy}>
                              {busy === "details" ? "Verifying…" : "Tap to view balance and card details"}
                            </button>
                          </div>

                          {details && (
                            <div className="ufc-sensitive-details">
                              <div className="ufc-sensitive-head">
                                <b>Private card details</b>
                                <button onClick={() => setDetails(null)}>Hide</button>
                              </div>
                              <div className="ufc-detail-row">
                                <span>Cardholder</span>
                                <strong>{details.name_on_card || "—"}</strong>
                              </div>
                              <div className="ufc-detail-row">
                                <span>Card number</span>
                                <strong>{details.card_number || "Not returned"}</strong>
                              </div>
                              <div className="ufc-detail-row">
                                <span>Expiry</span>
                                <strong>{details.expiry_month || "—"}/{details.expiry_year || "—"}</strong>
                              </div>
                              <div className="ufc-detail-row">
                                <span>CVV</span>
                                <strong>{details.cvv || "Not returned"}</strong>
                              </div>
                              <div className="ufc-detail-row">
                                <span>Issuer card PIN</span>
                                <strong>{details.pin || "Not returned"}</strong>
                              </div>
                            </div>
                          )}

                          <div className="ufc-action-stack">
                            <button className="ufc-secondary" onClick={cardStatus}
                              disabled={!!busy}>
                              {selectedCard.status === "active" ? "Freeze card" : "Unfreeze card"}
                            </button>
                            {selectedCard.maintenance_status === "due" ||
                             selectedCard.maintenance_status === "suspended" ? (
                              <button className="ufc-primary" onClick={renewMaintenance}
                                disabled={!!busy}>
                                Renew maintenance
                              </button>
                            ) : null}
                          </div>

                          <p className="ufc-muted">
                            Maintenance: {selectedCard.currency === "NGN" ? "₦500" : "$1"}
                            every 30 days. Next due: {dateTime(selectedCard.maintenance_due_at)}
                          </p>
                        </section>

                        <section className="ufc-panel">
                          <h3>Card wallet actions</h3>
                          <form className="ufc-form" onSubmit={fundCard}>
                            <label>Top up from MOSCAT NGN wallet
                              <input type="number" min="1" step="0.01"
                                value={amount} onChange={e => setAmount(e.target.value)}
                                placeholder="Amount in NGN" required/>
                            </label>
                            <button className="ufc-primary" disabled={!!busy}>
                              {busy === "fund" ? "Funding…" : "Fund card"}
                            </button>
                          </form>

                          <div className="ufc-divider"/>
                          <form className="ufc-form" onSubmit={withdrawCard}>
                            <label>Withdraw card balance
                              <input type="number" min="0.01" step="0.01"
                                value={withdrawAmount}
                                onChange={e => setWithdrawAmount(e.target.value)}
                                placeholder={`Amount in ${selectedCard.currency}`}
                                required/>
                            </label>
                            <p className="ufc-muted">
                              Withdrawal credits your MOSCAT {selectedCard.currency} wallet.
                            </p>
                            <button className="ufc-secondary" disabled={!!busy}>
                              {busy === "withdraw" ? "Processing…" : "Withdraw to MOSCAT wallet"}
                            </button>
                          </form>
                        </section>

                        <section className="ufc-panel">
                          <h3>Card settings</h3>
                          <label className="ufc-label">New issuer card PIN</label>
                          <input className="ufc-input" type="password"
                            inputMode="numeric" maxLength={6}
                            value={newPin} onChange={e => setNewPin(e.target.value)}
                            placeholder="4–6 digits"/>
                          <button className="ufc-primary ufc-full"
                            onClick={changeIssuerPin} disabled={!!busy}>
                            Change issuer card PIN
                          </button>

                          <div className="ufc-divider"/>
                          <h4>Billing address</h4>
                          <form className="ufc-form" onSubmit={saveBilling}>
                            {["address", "city", "state", "country", "postal_code"].map(key => (
                              <label key={key}>{key.replace("_", " ")}
                                <input required value={billing[key]}
                                  onChange={e => setBilling({ ...billing, [key]: e.target.value })}/>
                              </label>
                            ))}
                            <button className="ufc-primary" disabled={!!busy}>
                              Save billing address
                            </button>
                          </form>
                          <p className="ufc-muted">
                            Billing address is saved to your MOSCAT card profile.
                            Issuer-side address changes depend on provider support.
                          </p>
                        </section>
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            {tab === "history" && (
              <section className="ufc-panel">
                <div className="ufc-section-heading">
                  <h3>Card transactions</h3>
                  <button className="ufc-text-btn"
                    onClick={() => loadTransactions(selectedId).catch(e => setErrorMessage(e.message))}>
                    Refresh
                  </button>
                </div>
                {!transactions.length ? (
                  <p className="ufc-muted">No card transactions recorded yet.</p>
                ) : transactions.map(tx => (
                  <article className="ufc-transaction" key={tx.id}>
                    <div>
                      <strong>{tx.merchant || tx.narration || "Card transaction"}</strong>
                      <small>{dateTime(tx.occurred_at)}</small>
                      <small>Reference: {tx.provider_reference || "—"}</small>
                    </div>
                    <div className="ufc-transaction-end">
                      <strong>{money(tx.amount, tx.currency)}</strong>
                      <span className={`ufc-status ${tx.status}`}>{tx.status}</span>
                      <button className="ufc-text-btn" onClick={() => printReceipt(tx)}>
                        Print / PDF receipt
                      </button>
                    </div>
                  </article>
                ))}
              </section>
            )}

            {tab === "alerts" && (
              <section className="ufc-panel">
                <h3>Card notifications</h3>
                {!notifications.length ? (
                  <p className="ufc-muted">No notifications yet.</p>
                ) : notifications.map(item => (
                  <article className="ufc-notification" key={item.id}>
                    <b>{item.title}</b>
                    <p>{item.message}</p>
                    <small>{dateTime(item.created_at)}</small>
                  </article>
                ))}
              </section>
            )}

            {tab === "security" && (
              <section className="ufc-panel ufc-security">
                <h3>MOSCAT transaction PIN</h3>
                <p className="ufc-muted">
                  Your six-digit transaction PIN protects card details,
                  card funding, withdrawals, settings and maintenance.
                </p>
                <span className={`ufc-status ${pinStatus?.has_pin ? "active" : "inactive"}`}>
                  {pinStatus?.has_pin ? "PIN ACTIVE" : "PIN NOT CREATED"}
                </span>
                {pinStatus?.locked_until && (
                  <p className="ufc-error">
                    PIN lock expiry: {dateTime(pinStatus.locked_until)}
                  </p>
                )}
                {pinStatus?.has_pin && (
                  <button className="ufc-primary ufc-full"
                    onClick={() => {
                      setPin("");
                      setNewPin("");
                      setConfirmPin("");
                      setPinModal("change");
                    }}>
                    Change transaction PIN
                  </button>
                )}
                <p className="ufc-muted">
                  Five incorrect attempts temporarily lock PIN verification
                  for 15 minutes.
                </p>
              </section>
            )}
          </>
        )}

        {pinModal && (
          <div className="ufc-modal-backdrop">
            <section className="ufc-pin-modal" role="dialog" aria-modal="true">
              <div className="ufc-pin-icon">⌑</div>
              <span className="ufc-eyebrow">MOSCAT SECURITY</span>

              {pinModal === "create" ? (
                <>
                  <h2>Create transaction PIN</h2>
                  <p>Choose a private six-digit PIN.</p>
                  <input type="password" inputMode="numeric" maxLength={6}
                    autoComplete="new-password" placeholder="Six-digit PIN"
                    value={newPin} onChange={e => setNewPin(e.target.value)}/>
                  <input type="password" inputMode="numeric" maxLength={6}
                    autoComplete="new-password" placeholder="Confirm PIN"
                    value={confirmPin} onChange={e => setConfirmPin(e.target.value)}/>
                  <button className="ufc-primary ufc-full" onClick={createPin}
                    disabled={!!busy}>
                    {busy ? "Creating…" : "Create secure PIN"}
                  </button>
                </>
              ) : pinModal === "change" ? (
                <>
                  <h2>Change transaction PIN</h2>
                  <input type="password" inputMode="numeric" maxLength={6}
                    placeholder="Current PIN" value={pin}
                    onChange={e => setPin(e.target.value)}/>
                  <input type="password" inputMode="numeric" maxLength={6}
                    placeholder="New six-digit PIN" value={newPin}
                    onChange={e => setNewPin(e.target.value)}/>
                  <input type="password" inputMode="numeric" maxLength={6}
                    placeholder="Confirm new PIN" value={confirmPin}
                    onChange={e => setConfirmPin(e.target.value)}/>
                  <button className="ufc-primary ufc-full"
                    onClick={changeTransactionPin} disabled={!!busy}>
                    {busy ? "Updating…" : "Update transaction PIN"}
                  </button>
                </>
              ) : (
                <>
                  <h2>Enter transaction PIN</h2>
                  <p>Verify your identity to continue.</p>
                  <input type="password" inputMode="numeric" maxLength={6}
                    autoComplete="current-password" placeholder="••••••"
                    value={pin} onChange={e => setPin(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === "Enter") submitPin();
                    }}/>
                  <button className="ufc-primary ufc-full"
                    onClick={submitPin} disabled={!!busy}>
                    {busy ? "Verifying…" : "Verify PIN"}
                  </button>
                </>
              )}

              {errorMessage && <p className="ufc-modal-error">{errorMessage}</p>}
              <button className="ufc-text-btn ufc-full"
                onClick={() => {
                  setPinModal(null);
                  setPendingAction(null);
                  setPin("");
                  setNewPin("");
                  setConfirmPin("");
                  setErrorMessage("");
                }}>
                Cancel
              </button>
            </section>
          </div>
        )}

        {otp && (
          <div className="ufc-modal-backdrop">
            <section className="ufc-pin-modal">
              <span className="ufc-live-tag">LIVE CARD SECURITY ALERT</span>
              <h2>Online payment OTP</h2>
              <p>Verification code received for your virtual card.</p>
              <div className="ufc-otp-code">{otp.code}</div>
              <p>Merchant: {otp.source}</p>
              <p>Time: {dateTime(otp.time)}</p>
              <p className="ufc-muted">
                Never share this code with anyone.
              </p>
              <button className="ufc-primary ufc-full" onClick={() => setOtp(null)}>
                Close
              </button>
            </section>
          </div>
        )}
      </div>
    </InnerPage>
  );
}
