
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, RefreshCw, CheckCircle2, XCircle, Clock3,
  ShieldCheck, Handshake, Copy, Wallet, Building2,
  CreditCard, Search, X, Banknote, Users, Receipt,
  ExternalLink
} from "lucide-react";
import { adminSupabase as supabase } from "../lib/adminSupabase";

const ADMIN_EMAIL = "developer.mosco.dev@gmail.com";

const money = value =>
  "₦" + Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const dateLabel = value =>
  value ? new Date(value).toLocaleString("en-NG") : "—";

const statusLabel = value => String(value || "pending").toUpperCase();

function generateAffiliateCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const values = new Uint8Array(8);
  window.crypto.getRandomValues(values);

  return "MOS" + Array.from(values)
    .map(value => alphabet[value % alphabet.length])
    .join("");
}

function Status({ value }) {
  const status = String(value || "pending").toLowerCase();

  return (
    <span className={"maa-status " + status}>
      {statusLabel(status)}
    </span>
  );
}

function Info({ label, value }) {
  return (
    <div className="maa-info-item">
      <small>{label}</small>
      <b>{value || "—"}</b>
    </div>
  );
}

function Answer({ title, value }) {
  return (
    <div className="maa-answer">
      <small>{title}</small>
      <p>{value || "Not provided."}</p>
    </div>
  );
}

function Empty({ children }) {
  return <div className="maa-empty">{children}</div>;
}

function SearchBox({ value, onChange }) {
  return (
    <label className="maa-search">
      <Search size={16} />
      <input
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder="Search records…"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
        >
          <X size={15} />
        </button>
      )}
    </label>
  );
}

export default function AdminAffiliateApplications() {
  const [tab, setTab] = useState("applications");

  const [applications, setApplications] = useState([]);
  const [applicationFilter, setApplicationFilter] = useState("pending");
  const [selected, setSelected] = useState(null);
  const [adminNote, setAdminNote] = useState("");

  const [payouts, setPayouts] = useState([]);
  const [payoutFilter, setPayoutFilter] = useState("pending");
  const [selectedPayout, setSelectedPayout] = useState(null);
  const [payoutNote, setPayoutNote] = useState("");
  const [transferReference, setTransferReference] = useState("");

  const [referrals, setReferrals] = useState([]);
  const [commissions, setCommissions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  const verifyAdmin = useCallback(async () => {
    const { data, error } = await adminSupabase.auth.getUser();

    if (error) throw error;

    const user = data?.user;

    if (
      user?.email?.toLowerCase() !== ADMIN_EMAIL ||
      user?.app_metadata?.role !== "admin"
    ) {
      throw new Error("Administrator access is required.");
    }

    return user;
  }, []);

  const loadApplications = useCallback(async () => {
    await verifyAdmin();

    let request = adminSupabase
      .from("affiliate_applications")
      .select(
        "id,user_id,full_name,phone,whatsapp,email,reason,interest,country,state,local_area,terms_accepted,terms_version,payout_account_name,bank_name,bank_code,account_number,status,affiliate_code,admin_note,reviewed_by,reviewed_at,created_at,updated_at"
      )
      .order("created_at", { ascending: false })
      .limit(500);

    if (applicationFilter !== "all") {
      request = request.eq("status", applicationFilter);
    }

    const { data, error } = await request;

    if (error) throw error;

    const rows = data || [];
    setApplications(rows);

    if (selected) {
      const refreshed = rows.find(item => item.id === selected.id);

      if (refreshed) {
        setSelected(refreshed);
        setAdminNote(refreshed.admin_note || "");
      } else {
        setSelected(null);
        setAdminNote("");
      }
    }
  }, [verifyAdmin, applicationFilter, selected]);

  const loadPayouts = useCallback(async () => {
    await verifyAdmin();

    let request = adminSupabase
      .from("affiliate_payout_requests")
      .select(
        "id,user_id,amount,bank_name,account_name,account_number,status,admin_note,reviewed_by,reviewed_at,transaction_reference,paid_at,created_at,updated_at"
      )
      .order("created_at", { ascending: false })
      .limit(500);

    if (payoutFilter !== "all") {
      request = request.eq("status", payoutFilter);
    }

    const { data, error } = await request;

    if (error) throw error;

    const rows = data || [];
    setPayouts(rows);

    if (selectedPayout) {
      const refreshed = rows.find(item => item.id === selectedPayout.id);

      if (refreshed) {
        setSelectedPayout(refreshed);
        setPayoutNote(refreshed.admin_note || "");
        setTransferReference(refreshed.transaction_reference || "");
      } else {
        setSelectedPayout(null);
      }
    }
  }, [verifyAdmin, payoutFilter, selectedPayout]);

  const loadReferrals = useCallback(async () => {
    await verifyAdmin();

    const [referralResult, commissionResult] = await Promise.all([
      adminSupabase
        .from("referrals")
        .select(
          "id,referrer_id,referred_user_id,referral_code,status,first_deposit_at,first_deposit_transaction_id,reward_amount,reward_transaction_id,created_at,rewarded_at,referral_type"
        )
        .order("created_at", { ascending: false })
        .limit(1000),

      adminSupabase
        .from("affiliate_commissions")
        .select(
          "id,affiliate_user_id,referral_id,referred_user_id,amount,currency,status,created_at"
        )
        .order("created_at", { ascending: false })
        .limit(1000)
    ]);

    if (referralResult.error) throw referralResult.error;
    if (commissionResult.error) throw commissionResult.error;

    setReferrals(referralResult.data || []);
    setCommissions(commissionResult.data || []);
  }, [verifyAdmin]);

  const load = useCallback(async () => {
    setLoading(true);
    setMessage("");

    try {
      await verifyAdmin();

      if (tab === "applications") {
        await loadApplications();
      } else if (tab === "payouts") {
        await loadPayouts();
      } else {
        await loadReferrals();
      }
    } catch (error) {
      setMessage(error.message || "Unable to load affiliate management.");
    } finally {
      setLoading(false);
    }
  }, [
    verifyAdmin,
    tab,
    loadApplications,
    loadPayouts,
    loadReferrals
  ]);

  useEffect(() => {
    load();
  }, [load]);

  function openApplication(item) {
    setSelected(item);
    setAdminNote(item.admin_note || "");
    setMessage("");
  }

  async function reviewApplication(nextStatus) {
    if (!selected || busy) return;

    if (!["approved", "rejected", "pending"].includes(nextStatus)) {
      return;
    }

    if (nextStatus === "rejected" && !adminNote.trim()) {
      setMessage("Add a reason before rejecting this application.");
      return;
    }

    if (
      nextStatus === "approved" &&
      !window.confirm("Approve this affiliate application and issue an affiliate code?")
    ) {
      return;
    }

    if (
      nextStatus === "rejected" &&
      !window.confirm("Reject this affiliate application?")
    ) {
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const admin = await verifyAdmin();

      let affiliateCode = selected.affiliate_code || null;

      if (nextStatus === "approved" && !affiliateCode) {
        affiliateCode = generateAffiliateCode();
      }

      const update = {
        status: nextStatus,
        admin_note: adminNote.trim() || null,
        reviewed_by: admin.id,
        reviewed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        affiliate_code:
          nextStatus === "approved"
            ? affiliateCode
            : selected.affiliate_code || null
      };

      const { data, error } = await adminSupabase
        .from("affiliate_applications")
        .update(update)
        .eq("id", selected.id)
        .select(
          "id,user_id,full_name,email,status,affiliate_code,admin_note,reviewed_at"
        )
        .single();

      if (error) throw error;

      setSelected({ ...selected, ...data });

      setMessage(
        nextStatus === "approved"
          ? "Application approved and affiliate code issued."
          : nextStatus === "rejected"
            ? "Application rejected."
            : "Application returned to pending."
      );

      await loadApplications();
    } catch (error) {
      setMessage(error.message || "Could not review this application.");
    } finally {
      setBusy(false);
    }
  }

  function openPayout(item) {
    setSelectedPayout(item);
    setPayoutNote(item.admin_note || "");
    setTransferReference(item.transaction_reference || "");
    setMessage("");
  }

  async function reviewPayout(nextStatus) {
    if (!selectedPayout || busy) return;

    if (!["successful", "rejected"].includes(nextStatus)) return;

    if (
      nextStatus === "successful" &&
      !transferReference.trim()
    ) {
      setMessage("Enter the bank transfer reference before confirming payment.");
      return;
    }

    if (nextStatus === "rejected" && !payoutNote.trim()) {
      setMessage("Enter a reason before rejecting this payout.");
      return;
    }

    const confirmed = window.confirm(
      nextStatus === "successful"
        ? "Confirm that the bank transfer has actually been completed?"
        : "Reject this affiliate withdrawal request?"
    );

    if (!confirmed) return;

    setBusy(true);
    setMessage("");

    try {
      await verifyAdmin();

      const { error } = await adminSupabase.rpc(
        "admin_review_affiliate_payout",
        {
          p_request_id: selectedPayout.id,
          p_status: nextStatus,
          p_admin_note: payoutNote.trim() || null,
          p_transaction_reference:
            nextStatus === "successful"
              ? transferReference.trim()
              : null
        }
      );

      if (error) throw error;

      setMessage(
        nextStatus === "successful"
          ? "Withdrawal marked successful. Payment date and reference saved."
          : "Withdrawal rejected. The reserved amount is released."
      );

      setSelectedPayout(null);
      setPayoutNote("");
      setTransferReference("");

      await loadPayouts();
    } catch (error) {
      setMessage(error.message || "Could not update payout request.");
    } finally {
      setBusy(false);
    }
  }

  const filteredApplications = useMemo(() => {
    const term = search.toLowerCase();

    return applications.filter(item =>
      !term ||
      String(item.full_name || "").toLowerCase().includes(term) ||
      String(item.email || "").toLowerCase().includes(term) ||
      String(item.phone || "").toLowerCase().includes(term) ||
      String(item.affiliate_code || "").toLowerCase().includes(term)
    );
  }, [applications, search]);

  const filteredPayouts = useMemo(() => {
    const term = search.toLowerCase();

    return payouts.filter(item =>
      !term ||
      String(item.account_name || "").toLowerCase().includes(term) ||
      String(item.bank_name || "").toLowerCase().includes(term) ||
      String(item.account_number || "").includes(term) ||
      String(item.transaction_reference || "").toLowerCase().includes(term) ||
      String(item.user_id || "").toLowerCase().includes(term)
    );
  }, [payouts, search]);

  const filteredReferrals = useMemo(() => {
    const term = search.toLowerCase();

    return referrals.filter(item =>
      !term ||
      String(item.referral_code || "").toLowerCase().includes(term) ||
      String(item.referrer_id || "").toLowerCase().includes(term) ||
      String(item.referred_user_id || "").toLowerCase().includes(term) ||
      String(item.status || "").toLowerCase().includes(term)
    );
  }, [referrals, search]);

  const filteredCommissions = useMemo(() => {
    const term = search.toLowerCase();

    return commissions.filter(item =>
      !term ||
      String(item.affiliate_user_id || "").toLowerCase().includes(term) ||
      String(item.referred_user_id || "").toLowerCase().includes(term) ||
      String(item.referral_id || "").toLowerCase().includes(term) ||
      String(item.status || "").toLowerCase().includes(term)
    );
  }, [commissions, search]);

  const count = (rows, status) =>
    rows.filter(item => item.status === status).length;

  const totalReward = referrals.reduce(
    (sum, item) => sum + Number(item.reward_amount || 0),
    0
  );

  const totalCommission = commissions.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  async function copyValue(value, label) {
    try {
      await navigator.clipboard.writeText(String(value || ""));
      setMessage(label + " copied.");
    } catch {
      setMessage("Unable to copy. Please select and copy the value manually.");
    }
  }

  return (
    <main className="maa-page">
      <style>{styles}</style>

      <header className="maa-header">
        <div>
          <Link to="/admin" className="maa-back">
            <ArrowLeft size={16} /> Admin dashboard
          </Link>

          <span className="maa-eyebrow">MOSCAT BUSINESS MANAGEMENT</span>
          <h1>Affiliate management</h1>
          <p>Review applications, manage withdrawals and inspect referral activity.</p>
        </div>

        <button
          type="button"
          className="maa-button maa-secondary"
          onClick={load}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      {message && (
        <div className="maa-notice" role="status">
          {message}
        </div>
      )}

      <nav className="maa-main-tabs">
        <button
          type="button"
          className={tab === "applications" ? "active" : ""}
          onClick={() => {
            setSelected(null);
            setSearch("");
            setTab("applications");
          }}
        >
          <Handshake size={16} /> Applications
        </button>

        <button
          type="button"
          className={tab === "payouts" ? "active" : ""}
          onClick={() => {
            setSelectedPayout(null);
            setSearch("");
            setTab("payouts");
          }}
        >
          <Wallet size={16} /> Payouts
        </button>

        <button
          type="button"
          className={tab === "referrals" ? "active" : ""}
          onClick={() => {
            setSearch("");
            setTab("referrals");
          }}
        >
          <Users size={16} /> Referrals
        </button>
      </nav>

      {tab === "applications" && (
        <>
          <section className="maa-stats">
            <article>
              <Clock3 />
              <small>Pending applications</small>
              <strong>{count(applications, "pending")}</strong>
            </article>

            <article>
              <CheckCircle2 />
              <small>Approved applications</small>
              <strong>{count(applications, "approved")}</strong>
            </article>

            <article>
              <XCircle />
              <small>Rejected applications</small>
              <strong>{count(applications, "rejected")}</strong>
            </article>

            <article>
              <Handshake />
              <small>Applications loaded</small>
              <strong>{applications.length}</strong>
            </article>
          </section>

          <section className="maa-panel">
            <div className="maa-panel-heading">
              <div>
                <span>APPLICATION REGISTER</span>
                <h2>Submitted applications</h2>
              </div>

              <select
                value={applicationFilter}
                onChange={event => {
                  setSelected(null);
                  setApplicationFilter(event.target.value);
                }}
              >
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="all">All applications</option>
              </select>
            </div>

            <SearchBox value={search} onChange={setSearch} />

            {loading ? (
              <Empty>Loading applications…</Empty>
            ) : !filteredApplications.length ? (
              <Empty>No applications found.</Empty>
            ) : (
              <div className="maa-list">
                {filteredApplications.map(item => (
                  <button
                    type="button"
                    key={item.id}
                    className={
                      "maa-list-item" +
                      (selected?.id === item.id ? " selected" : "")
                    }
                    onClick={() => openApplication(item)}
                  >
                    <span className="maa-avatar">
                      {(item.full_name || "M").trim().slice(0, 1).toUpperCase()}
                    </span>

                    <span className="maa-list-copy">
                      <b>{item.full_name || "Applicant"}</b>
                      <small>{item.email || "No email"}</small>
                      <small>Submitted {dateLabel(item.created_at)}</small>
                    </span>

                    <Status value={item.status} />
                  </button>
                ))}
              </div>
            )}
          </section>

          {selected && (
            <section className="maa-panel maa-detail">
              <div className="maa-panel-heading">
                <div>
                  <span>APPLICATION DETAILS</span>
                  <h2>{selected.full_name}</h2>
                  <p>{selected.email}</p>
                </div>
                <Status value={selected.status} />
              </div>

              <div className="maa-information">
                <Info label="PHONE" value={selected.phone} />
                <Info label="WHATSAPP" value={selected.whatsapp} />
                <Info label="COUNTRY" value={selected.country} />
                <Info label="STATE" value={selected.state} />
                <Info label="LOCAL AREA" value={selected.local_area} />
                <Info label="SUBMITTED" value={dateLabel(selected.created_at)} />
              </div>

              <Answer
                title="WHY THE APPLICANT WANTS TO JOIN"
                value={selected.reason}
              />

              <Answer
                title="PROMOTION INTEREST"
                value={selected.interest}
              />

              <div className="maa-bank">
                <h3><Building2 size={16} /> PAYOUT ACCOUNT DETAILS</h3>

                <div className="maa-information">
                  <Info
                    label="ACCOUNT NAME"
                    value={selected.payout_account_name}
                  />
                  <Info label="BANK" value={selected.bank_name} />
                  <Info
                    label="ACCOUNT NUMBER"
                    value={selected.account_number}
                  />
                </div>

                <p className="maa-private-note">
                  BVN and NIN are intentionally not displayed in this management page.
                </p>
              </div>

              <div className="maa-terms">
                <ShieldCheck size={18} />
                Terms accepted: {selected.terms_accepted ? "Yes" : "No"}
                {" · "}Version: {selected.terms_version || "—"}
              </div>

              {selected.affiliate_code && (
                <div className="maa-code">
                  <div>
                    <small>ISSUED AFFILIATE CODE</small>
                    <strong>{selected.affiliate_code}</strong>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      copyValue(selected.affiliate_code, "Affiliate code")
                    }
                  >
                    <Copy size={15} /> Copy
                  </button>
                </div>
              )}

              <label className="maa-note-label">
                Administrator note
                <textarea
                  rows={4}
                  maxLength={1000}
                  value={adminNote}
                  onChange={event => setAdminNote(event.target.value)}
                  placeholder="Add review notes or rejection reason…"
                />
              </label>

              <div className="maa-actions">
                <button
                  type="button"
                  className="maa-button maa-approve"
                  disabled={busy || selected.status === "approved"}
                  onClick={() => reviewApplication("approved")}
                >
                  <CheckCircle2 size={17} />
                  {busy ? "Saving…" : "Approve application"}
                </button>

                <button
                  type="button"
                  className="maa-button maa-reject"
                  disabled={busy || selected.status === "rejected"}
                  onClick={() => reviewApplication("rejected")}
                >
                  <XCircle size={17} /> Reject application
                </button>

                <button
                  type="button"
                  className="maa-button maa-secondary"
                  disabled={busy || selected.status === "pending"}
                  onClick={() => reviewApplication("pending")}
                >
                  Return to pending
                </button>
              </div>

              {selected.reviewed_at && (
                <p className="maa-reviewed">
                  Last reviewed: {dateLabel(selected.reviewed_at)}
                </p>
              )}
            </section>
          )}
        </>
      )}

      {tab === "payouts" && (
        <>
          <section className="maa-stats">
            <article>
              <Clock3 />
              <small>Pending payouts</small>
              <strong>{count(payouts, "pending")}</strong>
            </article>

            <article>
              <CheckCircle2 />
              <small>Successful payouts</small>
              <strong>{count(payouts, "successful")}</strong>
            </article>

            <article>
              <XCircle />
              <small>Rejected payouts</small>
              <strong>{count(payouts, "rejected")}</strong>
            </article>

            <article>
              <Banknote />
              <small>Requests loaded</small>
              <strong>{payouts.length}</strong>
            </article>
          </section>

          <section className="maa-panel">
            <div className="maa-panel-heading">
              <div>
                <span>WITHDRAWAL REGISTER</span>
                <h2>Affiliate payout requests</h2>
                <p>Confirm payment only after the bank transfer is complete.</p>
              </div>

              <select
                value={payoutFilter}
                onChange={event => {
                  setSelectedPayout(null);
                  setPayoutFilter(event.target.value);
                }}
              >
                <option value="pending">Pending</option>
                <option value="successful">Successful</option>
                <option value="rejected">Rejected</option>
                <option value="all">All payouts</option>
              </select>
            </div>

            <SearchBox value={search} onChange={setSearch} />

            {loading ? (
              <Empty>Loading payout requests…</Empty>
            ) : !filteredPayouts.length ? (
              <Empty>No payout requests found.</Empty>
            ) : (
              <div className="maa-list">
                {filteredPayouts.map(item => (
                  <button
                    type="button"
                    key={item.id}
                    className={
                      "maa-list-item" +
                      (selectedPayout?.id === item.id ? " selected" : "")
                    }
                    onClick={() => openPayout(item)}
                  >
                    <span className="maa-avatar payout-avatar">
                      <Wallet size={18} />
                    </span>

                    <span className="maa-list-copy">
                      <b>{item.account_name || "Affiliate payout"}</b>
                      <small>
                        {item.bank_name || "Bank not listed"} · {item.account_number || "—"}
                      </small>
                      <small>Requested {dateLabel(item.created_at)}</small>
                    </span>

                    <span className="maa-payout-amount">
                      {money(item.amount)}
                      <Status value={item.status} />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {selectedPayout && (
            <section className="maa-panel maa-detail">
              <div className="maa-panel-heading">
                <div>
                  <span>PAYOUT REQUEST DETAILS</span>
                  <h2>{money(selectedPayout.amount)}</h2>
                  <p>Request ID: {selectedPayout.id}</p>
                </div>
                <Status value={selectedPayout.status} />
              </div>

              <div className="maa-bank">
                <h3><CreditCard size={16} /> BENEFICIARY ACCOUNT</h3>

                <div className="maa-information">
                  <Info
                    label="ACCOUNT NAME"
                    value={selectedPayout.account_name}
                  />
                  <Info label="BANK" value={selectedPayout.bank_name} />
                  <Info
                    label="ACCOUNT NUMBER"
                    value={selectedPayout.account_number}
                  />
                </div>
              </div>

              <div className="maa-information">
                <Info label="USER ID" value={selectedPayout.user_id} />
                <Info
                  label="REQUESTED"
                  value={dateLabel(selectedPayout.created_at)}
                />
                <Info
                  label="LAST REVIEWED"
                  value={dateLabel(selectedPayout.reviewed_at)}
                />
                <Info
                  label="PAID AT"
                  value={dateLabel(selectedPayout.paid_at)}
                />
              </div>

              {selectedPayout.transaction_reference && (
                <Answer
                  title="TRANSFER REFERENCE"
                  value={selectedPayout.transaction_reference}
                />
              )}

              {selectedPayout.status === "pending" ? (
                <>
                  <label className="maa-note-label">
                    Bank transfer reference
                    <input
                      value={transferReference}
                      onChange={event =>
                        setTransferReference(event.target.value)
                      }
                      placeholder="Enter the actual bank transfer reference"
                    />
                  </label>

                  <label className="maa-note-label">
                    Administrator note
                    <textarea
                      rows={3}
                      maxLength={1000}
                      value={payoutNote}
                      onChange={event => setPayoutNote(event.target.value)}
                      placeholder="Optional note for this payout…"
                    />
                  </label>

                  <div className="maa-payment-warning">
                    <ShieldCheck size={17} />
                    Mark successful only after you have sent the money to the beneficiary account.
                  </div>

                  <div className="maa-actions">
                    <button
                      type="button"
                      className="maa-button maa-approve"
                      disabled={busy || !transferReference.trim()}
                      onClick={() => reviewPayout("successful")}
                    >
                      <CheckCircle2 size={17} />
                      {busy ? "Saving…" : "Confirm bank payment"}
                    </button>

                    <button
                      type="button"
                      className="maa-button maa-reject"
                      disabled={busy}
                      onClick={() => reviewPayout("rejected")}
                    >
                      <XCircle size={17} /> Reject request
                    </button>
                  </div>
                </>
              ) : (
                <div className="maa-reviewed-box">
                  <CheckCircle2 size={18} />
                  This payout has already been reviewed. Its status is {selectedPayout.status}.
                </div>
              )}

              {selectedPayout.admin_note && (
                <Answer
                  title="PREVIOUS ADMINISTRATOR NOTE"
                  value={selectedPayout.admin_note}
                />
              )}
            </section>
          )}
        </>
      )}

      {tab === "referrals" && (
        <>
          <section className="maa-stats">
            <article>
              <Users />
              <small>Referral records</small>
              <strong>{referrals.length}</strong>
            </article>

            <article>
              <CheckCircle2 />
              <small>Qualified referrals</small>
              <strong>
                {referrals.filter(item =>
                  ["successful", "completed", "rewarded"].includes(
                    String(item.status || "").toLowerCase()
                  )
                ).length}
              </strong>
            </article>

            <article>
              <Banknote />
              <small>Referral rewards</small>
              <strong>{money(totalReward)}</strong>
            </article>

            <article>
              <Receipt />
              <small>Commission total</small>
              <strong>{money(totalCommission)}</strong>
            </article>
          </section>

          <section className="maa-panel">
            <div className="maa-panel-heading">
              <div>
                <span>REFERRAL REGISTER</span>
                <h2>All referral activity</h2>
                <p>Review referral ownership, qualification and reward records.</p>
              </div>
            </div>

            <SearchBox value={search} onChange={setSearch} />

            {loading ? (
              <Empty>Loading referral records…</Empty>
            ) : !filteredReferrals.length ? (
              <Empty>No referral records found.</Empty>
            ) : (
              <div className="maa-table-wrap">
                <table className="maa-table">
                  <thead>
                    <tr>
                      <th>Referral</th>
                      <th>Referrer user ID</th>
                      <th>Referred user ID</th>
                      <th>Status</th>
                      <th>Reward</th>
                      <th>First deposit</th>
                      <th>Created</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredReferrals.map(item => (
                      <tr key={item.id}>
                        <td>
                          <b>{item.referral_code || "—"}</b>
                          <small>{item.referral_type || "Referral"}</small>
                        </td>
                        <td className="maa-id">{item.referrer_id}</td>
                        <td className="maa-id">{item.referred_user_id}</td>
                        <td><Status value={item.status} /></td>
                        <td>{money(item.reward_amount)}</td>
                        <td>{dateLabel(item.first_deposit_at)}</td>
                        <td>{dateLabel(item.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="maa-panel">
            <div className="maa-panel-heading">
              <div>
                <span>COMMISSION REGISTER</span>
                <h2>Affiliate commission records</h2>
                <p>Commission records stored for affiliate accounts.</p>
              </div>
            </div>

            {loading ? (
              <Empty>Loading commission records…</Empty>
            ) : !filteredCommissions.length ? (
              <Empty>No commission records found.</Empty>
            ) : (
              <div className="maa-table-wrap">
                <table className="maa-table">
                  <thead>
                    <tr>
                      <th>Affiliate user ID</th>
                      <th>Referred user ID</th>
                      <th>Referral ID</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Created</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredCommissions.map(item => (
                      <tr key={item.id}>
                        <td className="maa-id">{item.affiliate_user_id}</td>
                        <td className="maa-id">{item.referred_user_id}</td>
                        <td className="maa-id">{item.referral_id}</td>
                        <td>
                          {item.currency === "NGN"
                            ? money(item.amount)
                            : `${item.currency} ${Number(item.amount || 0).toLocaleString()}`}
                        </td>
                        <td><Status value={item.status} /></td>
                        <td>{dateLabel(item.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}

const styles = `
.maa-page{min-height:100vh;padding:24px;color:#f7f2ff;background:#0b0711;font-family:inherit}
.maa-page *{box-sizing:border-box}
.maa-header{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;margin-bottom:22px}
.maa-back{display:inline-flex;align-items:center;gap:7px;color:#c7a7ff;text-decoration:none;font-size:13px;margin-bottom:18px}
.maa-eyebrow,.maa-panel-heading>div>span{display:block;color:#a98bd0;font-size:10px;font-weight:800;letter-spacing:1.5px}
.maa-header h1{font-size:clamp(24px,4vw,34px);margin:8px 0}
.maa-header p,.maa-panel-heading p{color:#a99db7;margin:0;font-size:12px;line-height:1.6}
.maa-button{min-height:42px;padding:10px 14px;border:1px solid #46345b;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;gap:8px;font-weight:800;font-size:11px;cursor:pointer;color:#fff;background:#21152e}
.maa-button:disabled{opacity:.45;cursor:not-allowed}
.maa-secondary{background:#21152e;border-color:#4b3763}
.maa-notice{padding:13px 15px;border:1px solid #60477b;border-radius:11px;background:#1c1426;color:#e4d3ff;margin-bottom:17px;font-size:12px;line-height:1.6;overflow-wrap:anywhere}
.maa-main-tabs{display:flex;gap:8px;padding:5px;background:#15101d;border:1px solid #30213e;border-radius:13px;margin-bottom:16px}
.maa-main-tabs button{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;padding:12px 7px;border:1px solid transparent;border-radius:9px;background:transparent;color:#a99ab8;font-size:11px;font-weight:900;cursor:pointer}
.maa-main-tabs button.active{background:#38234d;border-color:#77539a;color:#fff}
.maa-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:16px}
.maa-stats article{min-width:0;display:flex;flex-direction:column;gap:8px;padding:15px;border:1px solid #30213e;border-radius:13px;background:#15101d}
.maa-stats article svg{width:18px;height:18px;color:#c3a1ff}
.maa-stats small{color:#9b8ba9;font-size:9px;letter-spacing:.6px;font-weight:800}
.maa-stats strong{font-size:20px;overflow-wrap:anywhere}
.maa-panel{background:#15101d;border:1px solid #30213e;border-radius:16px;padding:18px;margin-bottom:16px;min-width:0}
.maa-panel-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:16px}
.maa-panel-heading h2{font-size:18px;margin:7px 0}
.maa-panel-heading select{max-width:160px;background:#21172c;border:1px solid #49345d;color:#fff;padding:10px;border-radius:9px;font-size:11px}
.maa-empty{padding:26px 10px;color:#a99db7;text-align:center;font-size:12px}
.maa-search{display:flex;align-items:center;gap:9px;padding:0 11px;margin-bottom:13px;background:#100b17;border:1px solid #3a2a49;border-radius:10px;color:#a98bd0}
.maa-search input{flex:1;min-width:0;padding:12px 0;background:transparent;border:0;outline:0;color:#fff;font:inherit;font-size:12px}
.maa-search button{border:0;background:transparent;color:#c7b5d9;padding:5px}
.maa-list{display:grid;gap:8px}
.maa-list-item{width:100%;display:flex;align-items:center;gap:11px;padding:12px;text-align:left;color:#fff;background:#1c1426;border:1px solid #342442;border-radius:11px;cursor:pointer}
.maa-list-item.selected{border-color:#a47bd4;background:#241832}
.maa-avatar{width:39px;height:39px;flex:0 0 39px;display:grid;place-items:center;border-radius:50%;color:#fff;background:#62428a;font-weight:800}
.payout-avatar{background:#3c2b53;color:#d5b5ff}
.maa-list-copy{display:flex;flex:1;min-width:0;flex-direction:column;gap:4px}
.maa-list-copy b{font-size:12px;overflow-wrap:anywhere}
.maa-list-copy small{color:#a99db7;font-size:10px;overflow-wrap:anywhere}
.maa-status{flex:0 0 auto;font-size:8px;font-weight:900;letter-spacing:.4px;padding:6px 8px;border-radius:20px;background:#292033;color:#d7c5eb}
.maa-status.pending,.maa-status.under_review{color:#f6d58a;background:#3a2d1c}
.maa-status.approved,.maa-status.successful,.maa-status.earned,.maa-status.rewarded,.maa-status.completed{color:#9af0b5;background:#173326}
.maa-status.rejected,.maa-status.failed,.maa-status.cancelled{color:#ffaaaa;background:#3b2027}
.maa-payout-amount{display:flex;flex-direction:column;align-items:flex-end;gap:7px;font-size:11px;font-weight:900;color:#a8ff80;white-space:nowrap}
.maa-information{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:16px 0}
.maa-info-item{min-width:0;padding:11px;background:#1d1528;border:1px solid #332440;border-radius:10px}
.maa-info-item small,.maa-answer small,.maa-code small{color:#9b8ba9;font-size:9px;letter-spacing:.6px;font-weight:800}
.maa-info-item b{display:block;margin-top:7px;font-size:12px;overflow-wrap:anywhere}
.maa-answer{padding:13px;background:#1d1528;border:1px solid #332440;border-radius:10px;margin:11px 0}
.maa-answer p{color:#e3d9ed;font-size:12px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;margin:7px 0 0}
.maa-bank{border-top:1px solid #382747;padding-top:14px;margin-top:16px}
.maa-bank h3{display:flex;align-items:center;gap:8px;font-size:11px;letter-spacing:.8px}
.maa-private-note,.maa-reviewed{color:#a99db7;font-size:10px;line-height:1.6}
.maa-terms{display:flex;align-items:center;gap:8px;color:#c9b9d8;font-size:11px;margin:16px 0}
.maa-terms svg{color:#a98bd0;flex:0 0 auto}
.maa-code{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px;margin:13px 0;background:#1d1528;border:1px solid #4c3960;border-radius:11px}
.maa-code strong{display:block;margin-top:5px;letter-spacing:1.5px;font-size:16px}
.maa-code button{display:flex;gap:7px;align-items:center;color:#fff;background:#38264a;border:1px solid #5c4374;border-radius:8px;padding:9px 12px;font-size:10px}
.maa-note-label{display:grid;gap:8px;margin-top:17px;color:#d9cce7;font-size:11px;font-weight:800}
.maa-note-label textarea,.maa-note-label input{width:100%;box-sizing:border-box;padding:12px;border:1px solid #49345d;border-radius:10px;color:#fff;background:#100b17;font:inherit;font-size:12px}
.maa-note-label textarea{min-height:85px;resize:vertical}
.maa-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:15px}
.maa-approve{background:#17432d;border-color:#286c48;color:#a9f2c1}
.maa-reject{background:#48232c;border-color:#743745;color:#ffb6bd}
.maa-payment-warning{display:flex;align-items:flex-start;gap:9px;padding:12px;margin-top:14px;border:1px solid #5a4928;border-radius:10px;background:#302719;color:#f2dba6;font-size:10px;line-height:1.6}
.maa-payment-warning svg{flex:0 0 auto}
.maa-reviewed-box{display:flex;align-items:center;gap:9px;padding:13px;border:1px solid #28563d;border-radius:10px;background:#173326;color:#a9f2c1;font-size:11px;line-height:1.6}
.maa-table-wrap{width:100%;overflow-x:auto;border:1px solid #342442;border-radius:11px}
.maa-table{width:100%;border-collapse:collapse;min-width:850px;text-align:left}
.maa-table th{padding:12px;background:#21172c;color:#bca7d1;font-size:9px;letter-spacing:.7px;white-space:nowrap}
.maa-table td{padding:12px;border-top:1px solid #30213e;color:#e8dff0;font-size:10px;vertical-align:middle}
.maa-table td small{display:block;color:#9b8ba9;margin-top:5px}
.maa-id{max-width:160px;overflow-wrap:anywhere}
@media(max-width:650px){
 .maa-page{padding:15px}
 .maa-header{flex-direction:column}
 .maa-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
 .maa-panel{padding:13px}
 .maa-information{grid-template-columns:repeat(2,minmax(0,1fr))}
 .maa-main-tabs button{font-size:9px;padding:11px 3px;gap:4px}
 .maa-list-item{align-items:flex-start;flex-wrap:wrap}
 .maa-list-copy{width:calc(100% - 54px)}
 .maa-list-item>.maa-status,.maa-payout-amount{margin-left:50px}
 .maa-panel-heading{flex-wrap:wrap}
 .maa-panel-heading select{max-width:100%}
}
`;
