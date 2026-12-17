
import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import "./VirtualCards.css";

const ENDPOINT = "ufitpay-cards";

const emptyForm = {
  first_name: "",
  last_name: "",
  phone: "",
  address: "",
  state: "",
  country: "Nigeria",
  postal_code: "",
  kyc_method: "BVN",
  bvn: "",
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

async function imageData(file) {
  if (!file) return "";
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file.");
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error("Each KYC image must be below 4MB.");
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.readAsDataURL(file);
  });
}

export default function VirtualCards() {
  const [user, setUser] = useState(null);
  const [cards, setCards] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [cardDetails, setCardDetails] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [currency, setCurrency] = useState("USD");
  const [form, setForm] = useState(emptyForm);
  const [idFile, setIdFile] = useState(null);
  const [backFile, setBackFile] = useState(null);
  const [selfieFile, setSelfieFile] = useState(null);
  const [amount, setAmount] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [otp, setOtp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState("card");

  const selectedCard = cards.find(card => card.id === selectedId);

  const callApi = useCallback(async (body) => {
    const { data, error } = await supabase.functions.invoke(ENDPOINT, {
      body
    });

    if (error) {
      let detail = error.message || "Virtual card request failed.";
      try {
        const response = error.context;
        if (response && typeof response.json === "function") {
          const payload = await response.json();
          detail = payload.error || payload.message || detail;
        }
      } catch {}
      throw new Error(data?.error || detail);
    }

    if (data?.error) throw new Error(data.error);
    return data;
  }, []);

  const loadCards = useCallback(async (preferredId) => {
    const result = await callApi({ action: "list_cards" });
    const rows = result.cards || [];
    setCards(rows);

    const nextId =
      preferredId ||
      (rows.some(card => card.id === selectedId) ? selectedId : rows[0]?.id);

    setSelectedId(nextId || "");
    return rows;
  }, [callApi, selectedId]);

  const loadTransactions = useCallback(async (cardId) => {
    if (!cardId) return;
    const result = await callApi({
      action: "transactions",
      card_id: cardId
    });
    setTransactions(result.transactions || []);
  }, [callApi]);

  const loadNotifications = useCallback(async (cardId) => {
    if (!cardId) return;
    const result = await callApi({
      action: "notifications",
      card_id: cardId
    });
    setNotifications(result.notifications || []);
  }, [callApi]);

  const refreshAll = useCallback(async (cardId) => {
    if (!cardId) return;
    await Promise.all([
      loadTransactions(cardId),
      loadNotifications(cardId)
    ]);
  }, [loadTransactions, loadNotifications]);

  useEffect(() => {
    let alive = true;

    async function init() {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!data.user) throw new Error("Please sign in to use virtual cards.");

        if (!alive) return;
        setUser(data.user);

        const result = await callApi({ action: "list_cards" });
        if (!alive) return;

        const rows = result.cards || [];
        setCards(rows);
        if (rows[0]) setSelectedId(rows[0].id);
      } catch (error) {
        if (alive) setMessage(error.message);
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
      setCardDetails(null);
      setShowDetails(false);
      return;
    }

    let alive = true;
    setCardDetails(null);
    setShowDetails(false);

    Promise.all([
      loadTransactions(selectedId),
      loadNotifications(selectedId)
    ]).catch(error => {
      if (alive) setMessage(error.message);
    });

    return () => { alive = false; };
  }, [selectedId, loadTransactions, loadNotifications]);

  // Private, owner-specific card OTP delivery.
  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`ufitpay-card:${user.id}`, {
        config: { private: true }
      })
      .on("broadcast", { event: "card_otp" }, ({ payload }) => {
        setOtp({
          code: String(payload?.otp || ""),
          source: payload?.request_source || "Online merchant",
          time: payload?.datetime || new Date().toISOString(),
          pan: payload?.card_pan || ""
        });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      setOtp(null);
    };
  }, [user?.id]);

  async function createCard(event) {
    event.preventDefault();
    setBusy("create");
    setMessage("");

    try {
      const firstName = form.first_name.trim();
      const lastName = form.last_name.trim();

      if (!firstName || !lastName) {
        throw new Error("Enter your first and last legal names.");
      }

      const payload = { ...form };

      if (form.kyc_method === "SELFIE_IMAGE") {
        if (!selfieFile) throw new Error("Upload your selfie image.");
        payload.selfie_image = await imageData(selfieFile);
      } else {
        if (!idFile) throw new Error("Upload your identity document.");
        if (!form.id_number.trim()) throw new Error("Enter your ID number.");
        payload.id_image = await imageData(idFile);
        if (backFile) payload.back_id_image = await imageData(backFile);
      }

      const result = await callApi({
        action: "create_card",
        currency,
        form: payload
      });

      await loadCards(result.card?.id);
      setCardDetails(result.card_details || null);
      setShowDetails(Boolean(result.card_details));
      setForm(emptyForm);
      setIdFile(null);
      setBackFile(null);
      setSelfieFile(null);
      setTab("card");
      setMessage("UfitPay card creation response received. Keep the card details secure.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy("");
    }
  }

  async function revealDetails() {
    if (!selectedId) return;
    setBusy("details");
    setMessage("");

    try {
      const result = await callApi({
        action: "details",
        card_id: selectedId
      });
      setCardDetails(result.card);
      setShowDetails(true);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy("");
    }
  }

  async function fundCard(event) {
    event.preventDefault();
    if (!selectedId) return;

    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setMessage("Enter a valid top-up amount in naira.");
      return;
    }

    if (!window.confirm(
      `Transfer ${money(value)} from your MOSCAT main wallet to this card?`
    )) return;

    setBusy("fund");
    setMessage("");

    try {
      const result = await callApi({
        action: "fund",
        card_id: selectedId,
        amount: value
      });

      setAmount("");
      await loadCards(selectedId);
      await refreshAll(selectedId);
      setMessage(
        `Card funding request successful. Provider balance: ${
          money(result.card_balance, selectedCard?.currency || "NGN")
        }`
      );
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy("");
    }
  }

  async function changeStatus() {
    if (!selectedCard) return;

    const next = selectedCard.status === "active" ? "inactive" : "active";
    const verb = next === "inactive" ? "block" : "unblock";

    if (!window.confirm(`Are you sure you want to ${verb} this card?`)) return;

    setBusy("status");
    setMessage("");

    try {
      await callApi({
        action: "status",
        card_id: selectedId,
        status: next
      });
      await loadCards(selectedId);
      setMessage(`Card ${verb} request completed.`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy("");
    }
  }

  function printReceipt(transaction) {
    const receiptWindow = window.open("", "_blank", "width=650,height=750");
    if (!receiptWindow) {
      setMessage("Allow pop-ups to print your receipt.");
      return;
    }

    const safe = value =>
      String(value ?? "—").replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#39;"
      })[char]);

    receiptWindow.document.write(`
      <!doctype html><html><head><title>MOSCAT Card Receipt</title>
      <style>
      body{font:14px Arial,sans-serif;padding:35px;color:#171323}
      h1{margin:0;color:#6541a5}small{color:#777}
      .line{display:flex;justify-content:space-between;gap:15px;
      padding:13px 0;border-bottom:1px solid #ddd}
      strong{overflow-wrap:anywhere;text-align:right}
      footer{margin-top:30px;color:#777;font-size:11px}
      </style></head><body>
      <h1>MOSCAT</h1><small>Virtual card transaction receipt</small>
      <h2>${safe(transaction.narration || "Card payment")}</h2>
      <div class="line"><span>Amount</span><strong>${safe(money(transaction.amount, transaction.currency))}</strong></div>
      <div class="line"><span>Fees</span><strong>${safe(money(transaction.fees, transaction.currency))}</strong></div>
      <div class="line"><span>Merchant</span><strong>${safe(transaction.merchant || "—")}</strong></div>
      <div class="line"><span>Status</span><strong>${safe(transaction.status)}</strong></div>
      <div class="line"><span>Reference</span><strong>${safe(transaction.provider_reference)}</strong></div>
      <div class="line"><span>Date and time</span><strong>${safe(dateTime(transaction.occurred_at))}</strong></div>
      <footer>Generated from MOSCAT's recorded UfitPay card transaction. This receipt is not proof of settlement beyond the transaction status shown.</footer>
      <script>window.onload=()=>window.print()<\/script>
      </body></html>
    `);
    receiptWindow.document.close();
  }

  function closeOtp() {
    setOtp(null);
  }

  return (
    <InnerPage title="Virtual Cards" subtitle="UfitPay virtual card issuing and management">
      <div className="ufc-page">
        <section className="ufc-hero">
          <div>
            <span className="ufc-eyebrow">MOSCAT • UFITPAY</span>
            <h2>Your virtual card wallet</h2>
            <p>Create cards, move funds from your main wallet and monitor card payments.</p>
          </div>
          <div className="ufc-brand-mark">M</div>
        </section>

        {message && <div className="ufc-message" role="status">{message}</div>}

        {loading ? (
          <div className="ufc-panel">Loading your card account…</div>
        ) : (
          <>
            <div className="ufc-tabs">
              {[
                ["card", "My cards"],
                ["create", "Create card"],
                ["history", "Transactions"],
                ["alerts", "Notifications"]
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
            </div>

            {tab === "create" && (
              <form className="ufc-panel ufc-form" onSubmit={createCard}>
                <div className="ufc-section-heading">
                  <h3>Create a real virtual card</h3>
                  <p>Complete your cardholder information and issuer KYC requirements.</p>
                </div>

                <label>Card currency</label>
                <div className="ufc-currency-select">
                  <button type="button" className={currency === "USD" ? "chosen" : ""}
                    onClick={() => setCurrency("USD")}>🇺🇸 USD Mastercard</button>
                  <button type="button" className={currency === "NGN" ? "chosen" : ""}
                    onClick={() => setCurrency("NGN")}>🇳🇬 NGN Mastercard</button>
                </div>

                <div className="ufc-two-col">
                  <label>First name
                    <input required value={form.first_name}
                      onChange={e => setForm({ ...form, first_name: e.target.value })}
                      autoComplete="given-name" />
                  </label>
                  <label>Last name
                    <input required value={form.last_name}
                      onChange={e => setForm({ ...form, last_name: e.target.value })}
                      autoComplete="family-name" />
                  </label>
                </div>

                <label>Phone number
                  <input required type="tel" value={form.phone}
                    onChange={e => setForm({ ...form, phone: e.target.value })}
                    placeholder="+234..." />
                </label>

                <label>Residential address
                  <input required value={form.address}
                    onChange={e => setForm({ ...form, address: e.target.value })} />
                </label>

                <div className="ufc-two-col">
                  <label>State
                    <input required value={form.state}
                      onChange={e => setForm({ ...form, state: e.target.value })} />
                  </label>
                  <label>Country
                    <input required value={form.country}
                      onChange={e => setForm({ ...form, country: e.target.value })} />
                  </label>
                </div>

                <label>Postal / ZIP code
                  <input required value={form.postal_code}
                    onChange={e => setForm({ ...form, postal_code: e.target.value })} />
                </label>

                <label>KYC verification method
                  <select value={form.kyc_method}
                    onChange={e => setForm({
                      ...form,
                      kyc_method: e.target.value,
                      id_number: "",
                      bvn: ""
                    })}>
                    <option value="BVN">BVN</option>
                    <option value="NIN">NIN</option>
                    <option value="PASSPORT">International passport</option>
                    <option value="DRIVERS_LICENSE">Driver's licence</option>
                    <option value="VOTERS_CARD">Voter's card</option>
                    <option value="SELFIE_IMAGE">Selfie verification</option>
                  </select>
                </label>

                {form.kyc_method !== "SELFIE_IMAGE" ? (
                  <>
                    {form.kyc_method === "BVN" && (
                      <label>BVN
                        <input required inputMode="numeric" value={form.bvn}
                          onChange={e => setForm({ ...form, bvn: e.target.value })}
                          maxLength={11} />
                      </label>
                    )}
                    <label>Identity document number
                      <input required value={form.id_number}
                        onChange={e => setForm({ ...form, id_number: e.target.value })} />
                    </label>
                    <label>Front of identity document
                      <input required type="file" accept="image/*"
                        onChange={e => setIdFile(e.target.files?.[0] || null)} />
                    </label>
                    <label>Back of identity document (if applicable)
                      <input type="file" accept="image/*"
                        onChange={e => setBackFile(e.target.files?.[0] || null)} />
                    </label>
                  </>
                ) : (
                  <label>Selfie image
                    <input required type="file" accept="image/*"
                      onChange={e => setSelfieFile(e.target.files?.[0] || null)} />
                  </label>
                )}

                <div className="ufc-privacy-note">
                  Your identity details are sent to UfitPay for issuer verification.
                  Do not upload another person's identity documents.
                </div>

                <button className="ufc-primary" disabled={busy === "create"}>
                  {busy === "create" ? "Submitting to UfitPay…" : "Create virtual card"}
                </button>
              </form>
            )}

            {tab === "card" && (
              <div className="ufc-layout">
                <section className="ufc-panel">
                  <div className="ufc-section-heading">
                    <h3>My issued cards</h3>
                    <button type="button" className="ufc-text-btn"
                      onClick={() => loadCards(selectedId).catch(e => setMessage(e.message))}>
                      Refresh
                    </button>
                  </div>

                  {!cards.length ? (
                    <div className="ufc-empty">
                      <div className="ufc-empty-icon">▣</div>
                      <h3>No virtual card yet</h3>
                      <p>Create your first UfitPay virtual card to get started.</p>
                      <button className="ufc-primary" onClick={() => setTab("create")}>
                        Create card
                      </button>
                    </div>
                  ) : (
                    <div className="ufc-card-list">
                      {cards.map(card => (
                        <button type="button" key={card.id}
                          className={`ufc-card-tile ${selectedId === card.id ? "selected" : ""}`}
                          onClick={() => setSelectedId(card.id)}>
                          <div className="ufc-card-tile-top">
                            <span>MOSCAT</span><b>{card.brand || "MASTERCARD"}</b>
                          </div>
                          <div className="ufc-pan">{card.masked_pan || "•••• •••• •••• ••••"}</div>
                          <div className="ufc-card-tile-bottom">
                            <span>{card.currency} • {card.status}</span>
                            <strong>{money(card.provider_balance, card.currency)}</strong>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </section>

                {selectedCard && (
                  <>
                    <section className="ufc-panel">
                      <div className="ufc-section-heading">
                        <h3>Card information</h3>
                        <span className={`ufc-status ${selectedCard.status}`}>
                          {selectedCard.status}
                        </span>
                      </div>

                      <div className="ufc-balance">
                        <small>UfitPay card balance</small>
                        <strong>{money(selectedCard.provider_balance, selectedCard.currency)}</strong>
                        <span>{selectedCard.currency} card • {selectedCard.brand}</span>
                      </div>

                      <div className="ufc-detail-actions">
                        <button type="button" className="ufc-primary"
                          disabled={busy === "details"} onClick={revealDetails}>
                          {busy === "details" ? "Loading…" : "View card details"}
                        </button>
                        <button type="button" className="ufc-secondary"
                          disabled={busy === "status"} onClick={changeStatus}>
                          {busy === "status" ? "Updating…" :
                            selectedCard.status === "active" ? "Freeze card" : "Unfreeze card"}
                        </button>
                      </div>

                      {showDetails && cardDetails && (
                        <div className="ufc-sensitive-details">
                          <div className="ufc-sensitive-head">
                            <b>Private card details</b>
                            <button type="button" onClick={() => {
                              setShowDetails(false);
                              setCardDetails(null);
                            }}>Hide</button>
                          </div>
                          <div className="ufc-detail-row">
                            <span>Card number</span>
                            <strong>{cardDetails.card_number || "Not returned by issuer"}</strong>
                          </div>
                          <div className="ufc-detail-row">
                            <span>Expiry</span>
                            <strong>{cardDetails.expiry_month || "—"}/{cardDetails.expiry_year || "—"}</strong>
                          </div>
                          <div className="ufc-detail-row">
                            <span>CVV</span><strong>{cardDetails.cvv || "Not returned"}</strong>
                          </div>
                          <div className="ufc-detail-row">
                            <span>Card PIN</span><strong>{cardDetails.pin || "Not returned"}</strong>
                          </div>
                          <p>Keep these details private. They are displayed only in this session.</p>
                        </div>
                      )}
                    </section>

                    <section className="ufc-panel">
                      <div className="ufc-section-heading">
                        <h3>Top up card wallet</h3>
                        <span className="ufc-live-tag">MAIN WALLET → CARD</span>
                      </div>
                      <p className="ufc-muted">
                        Funding is requested in NGN from your MOSCAT main wallet.
                        The issuer applies its conversion for USD cards.
                      </p>
                      <form className="ufc-fund-form" onSubmit={fundCard}>
                        <label>Amount in NGN
                          <input type="number" min="1" step="0.01" required
                            value={amount} onChange={e => setAmount(e.target.value)}
                            placeholder="Enter amount" />
                        </label>
                        <button className="ufc-primary" disabled={busy === "fund"}>
                          {busy === "fund" ? "Funding card…" : "Top up card"}
                        </button>
                      </form>
                    </section>
                  </>
                )}
              </div>
            )}

            {tab === "history" && (
              <section className="ufc-panel">
                <div className="ufc-section-heading">
                  <h3>Card transactions</h3>
                  <button type="button" className="ufc-text-btn"
                    disabled={!selectedId || busy === "history"}
                    onClick={async () => {
                      setBusy("history");
                      try { await loadTransactions(selectedId); }
                      catch (e) { setMessage(e.message); }
                      finally { setBusy(""); }
                    }}>
                    {busy === "history" ? "Syncing…" : "Sync history"}
                  </button>
                </div>

                {!selectedId ? <p className="ufc-muted">Create or select a card first.</p> :
                  !transactions.length ? <p className="ufc-muted">No card transactions returned yet.</p> :
                  <div className="ufc-transactions">
                    {transactions.map(tx => (
                      <article className="ufc-transaction" key={tx.id}>
                        <div className="ufc-transaction-icon">
                          {tx.transaction_type === "credit" ? "↓" : "↑"}
                        </div>
                        <div className="ufc-transaction-main">
                          <strong>{tx.merchant || tx.narration || "Card transaction"}</strong>
                          <small>{dateTime(tx.occurred_at)}</small>
                          <small>Ref: {tx.provider_reference || "—"}</small>
                        </div>
                        <div className="ufc-transaction-end">
                          <strong>{money(tx.amount, tx.currency)}</strong>
                          <span className={`ufc-status ${tx.status}`}>{tx.status}</span>
                          <button type="button" className="ufc-text-btn"
                            onClick={() => printReceipt(tx)}>Receipt</button>
                        </div>
                      </article>
                    ))}
                  </div>}
              </section>
            )}

            {tab === "alerts" && (
              <section className="ufc-panel">
                <div className="ufc-section-heading">
                  <h3>Card notifications</h3>
                  <button type="button" className="ufc-text-btn"
                    disabled={!selectedId}
                    onClick={() => loadNotifications(selectedId).catch(e => setMessage(e.message))}>
                    Refresh
                  </button>
                </div>
                {!notifications.length ? <p className="ufc-muted">No card notifications yet.</p> :
                  notifications.map(item => (
                    <article className="ufc-notification" key={item.id}>
                      <span className="ufc-notification-dot" />
                      <div>
                        <strong>{item.title}</strong>
                        <p>{item.message}</p>
                        <small>{dateTime(item.created_at)}</small>
                      </div>
                    </article>
                  ))}
              </section>
            )}
          </>
        )}

        {otp && (
          <div className="ufc-modal-backdrop">
            <section className="ufc-otp-modal" role="dialog" aria-modal="true"
              aria-label="Card payment verification code">
              <span className="ufc-live-tag">LIVE CARD SECURITY ALERT</span>
              <h2>Online payment OTP</h2>
              <p>A verification code was received for your virtual card.</p>
              <div className="ufc-otp-code">{otp.code || "No code received"}</div>
              <div className="ufc-detail-row"><span>Merchant</span><strong>{otp.source}</strong></div>
              <div className="ufc-detail-row"><span>Time</span><strong>{dateTime(otp.time)}</strong></div>
              <p className="ufc-privacy-note">Never share this code with anyone, including MOSCAT support.</p>
              <button className="ufc-primary" onClick={closeOtp}>Close</button>
            </section>
          </div>
        )}
      </div>
    </InnerPage>
  );
}
