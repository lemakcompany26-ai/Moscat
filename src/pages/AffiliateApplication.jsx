
import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Clock3,
  ShieldCheck,
  ChevronRight,
  RefreshCw,
  Handshake
} from "lucide-react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";

const STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi",
  "Bayelsa", "Benue", "Borno", "Cross River", "Delta",
  "Ebonyi", "Edo", "Ekiti", "Enugu", "Gombe", "Imo",
  "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi",
  "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger",
  "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers",
  "Sokoto", "Taraba", "Yobe", "Zamfara",
  "Federal Capital Territory"
];

const BANKS = [
  "Access Bank", "Citibank Nigeria", "Ecobank Nigeria",
  "Fidelity Bank", "First Bank of Nigeria",
  "First City Monument Bank (FCMB)", "Globus Bank",
  "Guaranty Trust Bank (GTBank)", "Jaiz Bank",
  "Keystone Bank", "Lotus Bank", "Moniepoint Microfinance Bank",
  "Opay Digital Services", "Optimus Bank", "Parallex Bank",
  "Polaris Bank", "PremiumTrust Bank", "Providus Bank",
  "Stanbic IBTC Bank", "Standard Chartered Bank",
  "Sterling Bank", "SunTrust Bank", "TajBank",
  "Union Bank of Nigeria", "United Bank for Africa (UBA)",
  "Unity Bank", "Wema Bank", "Zenith Bank",
  "Kuda Microfinance Bank", "PalmPay", "Paga",
  "Carbon Microfinance Bank", "FairMoney Microfinance Bank",
  "VFD Microfinance Bank", "Other / Enter bank manually"
];

const EMPTY = {
  full_name: "",
  phone: "",
  whatsapp: "",
  email: "",
  reason: "",
  interest: "",
  country: "Nigeria",
  state: "",
  local_area: "",
  bank_name: "",
  manual_bank: "",
  payout_account_name: "",
  account_number: "",
  bvn: "",
  nin: ""
};

function normalizeAffiliatePhone(value, country = "Nigeria") {
  const raw = String(value || "").trim();
  const digits = raw.replace(/\D/g, "");

  if (!digits) return "";

  if (raw.startsWith("+")) {
    if (digits.length >= 10 && digits.length <= 15) {
      return `+${digits}`;
    }
    return "";
  }

  if (String(country).trim().toLowerCase() === "nigeria") {
    if (digits.startsWith("234") && digits.length === 13) {
      return `+${digits}`;
    }

    if (digits.startsWith("0") && digits.length === 11) {
      return `+234${digits.slice(1)}`;
    }

    if (digits.length === 10) {
      return `+234${digits}`;
    }

    return "";
  }

  if (digits.length >= 10 && digits.length <= 15) {
    return `+${digits}`;
  }

  return "";
}

const css = `
.affiliate-page{color:#f5f0ff;padding-bottom:28px}
.affiliate-page *{box-sizing:border-box}
.affiliate-intro{background:linear-gradient(135deg,#211333,#120b1d);border:1px solid #39234f;border-radius:20px;padding:20px;margin-bottom:18px}
.affiliate-icon{width:48px;height:48px;border-radius:15px;background:#3b2454;color:#c5a1ff;display:grid;place-items:center;margin-bottom:13px}
.affiliate-intro h2{font-size:21px;margin:0 0 8px}
.affiliate-intro p{color:#b9abc9;font-size:13px;line-height:1.65;margin:0}
.affiliate-benefits{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0 20px}
.affiliate-benefit{background:#171020;border:1px solid #30213d;border-radius:13px;padding:13px}
.affiliate-benefit b{display:block;color:#a8ff80;font-size:16px;margin-bottom:5px}
.affiliate-benefit small{color:#b9abc9;font-size:11px;line-height:1.5}
.affiliate-form-section{background:#140e1c;border:1px solid #30213d;border-radius:18px;padding:17px;margin:14px 0}
.affiliate-form-section h3{font-size:13px;letter-spacing:.8px;margin:0 0 15px;color:#d9c5f4}
.affiliate-field{display:block;margin:13px 0}
.affiliate-field>span{display:block;font-size:12px;color:#cbbdd9;margin-bottom:7px}
.affiliate-field input,.affiliate-field select,.affiliate-field textarea{width:100%;background:#0d0913;border:1px solid #3a2a49;border-radius:11px;color:#fff;padding:13px;font:inherit;font-size:13px;outline:none}
.affiliate-field input:focus,.affiliate-field select:focus,.affiliate-field textarea:focus{border-color:#a66cff}
.affiliate-field input::placeholder,.affiliate-field textarea::placeholder{color:#776b84}
.affiliate-field textarea{min-height:95px;resize:vertical}
.affiliate-field select option{background:#171020}
.affiliate-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.affiliate-phone{display:flex;align-items:center;background:#0d0913;border:1px solid #3a2a49;border-radius:11px;overflow:hidden}
.affiliate-phone strong{padding:0 11px;color:#a8ff80;font-size:13px;border-right:1px solid #3a2a49}
.affiliate-phone input{border:0;border-radius:0;min-width:0}
.affiliate-check{display:flex;align-items:flex-start;gap:10px;margin-top:14px;color:#d8cbe5;font-size:12px;line-height:1.6}
.affiliate-check input{width:18px;height:18px;accent-color:#a66cff;flex-shrink:0;margin-top:2px}
.affiliate-submit{width:100%;border:0;border-radius:13px;padding:15px;background:linear-gradient(100deg,#8c48df,#b15cff);color:white;font-size:14px;font-weight:800;cursor:pointer;margin-top:12px}
.affiliate-submit:disabled{opacity:.5;cursor:not-allowed}
.affiliate-notice{padding:13px;border-radius:12px;margin:14px 0;font-size:12px;line-height:1.6;background:#21152d;border:1px solid #68458a;color:#e5d4f7;overflow-wrap:anywhere}
.affiliate-status-card{padding:24px;background:#171020;border:1px solid #49345e;border-radius:18px;text-align:center;margin:18px 0}
.affiliate-status-card.pending{background:#211a12;border-color:#66502c}
.affiliate-status-card.approved{background:#132018;border-color:#315a3d}
.affiliate-status-card.rejected{background:#25151a;border-color:#633541}
.affiliate-status-card svg{color:#b99aff}
.affiliate-status-card.approved svg{color:#a8ff80}
.affiliate-status-card h2{font-size:20px;margin:13px 0 8px}
.affiliate-status-card p{font-size:13px;color:#c5b8d1;line-height:1.7}
.affiliate-status-pill{display:inline-flex;padding:8px 14px;border-radius:30px;background:#30213d;color:#e4d2ff;font-size:11px;font-weight:900;text-transform:uppercase}
.affiliate-status-card.approved .affiliate-status-pill{background:#173326;color:#a8ff80}
.affiliate-status-card.pending .affiliate-status-pill{background:#3a2d1c;color:#f6d58a}
.affiliate-dashboard-link{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:13px 18px;margin-top:12px;border-radius:11px;background:#8c48df;color:white;text-decoration:none;font-size:12px;font-weight:800}
.affiliate-small-note{font-size:11px;color:#9e90ad;line-height:1.6}
.affiliate-refresh{display:inline-flex;align-items:center;gap:7px;margin-top:12px;padding:9px 13px;border:1px solid #59436f;border-radius:9px;background:#21152d;color:#e5d4f7;font-size:11px}
.affiliate-terms{padding:13px;background:#0d0913;border:1px solid #3a2a49;border-radius:12px;color:#bcaecb;font-size:11px;line-height:1.7}
@media(max-width:430px){.affiliate-grid{grid-template-columns:1fr}.affiliate-benefits{grid-template-columns:1fr 1fr}.affiliate-form-section{padding:14px}}
`;

function Field({ label, children }) {
  return (
    <label className="affiliate-field">
      <span>{label} *</span>
      {children}
    </label>
  );
}

function friendlyError(error) {
  const message = String(error?.message || "");

  if (error?.code === "23505") {
    return "An application has already been submitted for this account. Your application status has been refreshed.";
  }

  if (
    error?.code === "23514" &&
    message.includes("affiliate_phone_format")
  ) {
    return "Your phone number format is invalid. Enter a valid number with country code.";
  }

  if (
    error?.code === "42501" ||
    /permission denied|row.level security|rls/i.test(message)
  ) {
    return "Your application could not be saved because account access needs attention. Please contact MOSCAT support. You do not need to submit multiple applications.";
  }

  if (/network|fetch/i.test(message)) {
    return "A connection problem prevented submission. Check your internet connection and try again.";
  }

  return message || "Your application could not be submitted. Please try again.";
}

export default function AffiliateApplication() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [application, setApplication] = useState(null);
  const [notice, setNotice] = useState("");

  const loadStatus = useCallback(async (userId, silent = false) => {
    if (!userId) return null;

    if (!silent) setRefreshing(true);

    try {
      const { data: statusData, error: statusError } = await supabase
        .from("affiliate_application_status")
        .select("status,affiliate_code,reviewed_at,updated_at")
        .eq("user_id", userId)
        .maybeSingle();

      if (statusError) throw statusError;

      const { data: applicationData, error: applicationError } =
        await supabase
          .from("affiliate_applications")
          .select("status,affiliate_code,reviewed_at,updated_at")
          .eq("user_id", userId)
          .maybeSingle();

      if (applicationError) throw applicationError;

      // Approval from either source takes priority over a stale status result.
      const records = [statusData, applicationData].filter(Boolean);

      const approvedRecord = records.find(
        record => String(record.status || "").toLowerCase() === "approved"
      );

      const latestRecord = approvedRecord || records.sort(
        (a, b) =>
          new Date(b.updated_at || b.reviewed_at || 0) -
          new Date(a.updated_at || a.reviewed_at || 0)
      )[0] || null;

      setApplication(latestRecord);
      return latestRecord;
    } catch (error) {
      console.warn("Affiliate application status lookup failed:", error);

      if (!silent) {
        setNotice(
          "We could not refresh your application status. Please try again."
        );
      }

      return null;
    } finally {
      if (!silent) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function initialise() {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (error) throw error;
        if (!data?.user) throw new Error("Please sign in to apply.");

        if (!active) return;

        setUser(data.user);

        setForm(previous => ({
          ...previous,
          full_name:
            data.user.user_metadata?.full_name ||
            data.user.user_metadata?.name ||
            "",
          email: data.user.email || ""
        }));

        await loadStatus(data.user.id, true);
      } catch (error) {
        if (active) {
          setNotice(error.message || "Unable to load your application.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    initialise();

    return () => {
      active = false;
    };
  }, [loadStatus]);

  // Redirect immediately once an approved status is detected.
  useEffect(() => {
    if (
      String(application?.status || "").toLowerCase() !== "approved"
    ) {
      return;
    }

    navigate("/dashboard/affiliate", { replace: true });
  }, [application?.status, navigate]);

  // Listen to both application records and poll as a fallback.
  useEffect(() => {
    if (!user?.id || !application) return;

    const status = String(application.status || "").toLowerCase();

    if (status !== "pending" && status !== "under_review") {
      return;
    }

    const channel = supabase
      .channel("affiliate-status-" + user.id)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "affiliate_application_status",
          filter: "user_id=eq." + user.id
        },
        () => loadStatus(user.id, true)
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "affiliate_applications",
          filter: "user_id=eq." + user.id
        },
        () => loadStatus(user.id, true)
      )
      .subscribe();

    const timer = window.setInterval(
      () => loadStatus(user.id, true),
      5000
    );

    return () => {
      window.clearInterval(timer);
      supabase.removeChannel(channel);
    };
  }, [user?.id, application?.status, loadStatus]);

  function update(field, value) {
    setForm(previous => ({
      ...previous,
      [field]: value
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setNotice("");

    if (submitting) return;

    if (!user) {
      setNotice("Please sign in again before submitting.");
      return;
    }

    if (!accepted) {
      setNotice("Please accept the affiliate programme terms.");
      return;
    }

    const phone = normalizeAffiliatePhone(form.phone, form.country);
    const whatsappDigits = form.whatsapp.replace(/\D/g, "");
    const accountNumber = form.account_number.replace(/\D/g, "");
    const bvn = form.bvn.replace(/\D/g, "");
    const nin = form.nin.replace(/\D/g, "");

    const bankName =
      form.bank_name === "Other / Enter bank manually"
        ? form.manual_bank.trim()
        : form.bank_name;

    if (form.full_name.trim().length < 3) {
      setNotice("Enter your full legal name.");
      return;
    }

    if (!/^\+[1-9]\d{9,14}$/.test(phone)) {
      setNotice(
        "Enter a valid phone number. For Nigeria, use 08031234567 or +2348031234567."
      );
      return;
    }

    if (whatsappDigits.length !== 10) {
      setNotice("Enter the 10 digits of your WhatsApp number after +234.");
      return;
    }

    if (!form.state || !form.local_area.trim()) {
      setNotice("Select your state and enter your local area.");
      return;
    }

    if (
      form.reason.trim().length < 20 ||
      form.interest.trim().length < 10
    ) {
      setNotice(
        "Please provide more details about your application and promotion plans."
      );
      return;
    }

    if (!bankName || form.payout_account_name.trim().length < 3) {
      setNotice("Complete your bank name and account name.");
      return;
    }

    if (accountNumber.length !== 10) {
      setNotice("Your Nigerian bank account number must contain 10 digits.");
      return;
    }

    if (bvn.length !== 11 && nin.length !== 11) {
      setNotice("Enter either your 11-digit BVN or your 11-digit NIN.");
      return;
    }

    if ((bvn && bvn.length !== 11) || (nin && nin.length !== 11)) {
      setNotice("BVN and NIN must contain exactly 11 digits when provided.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setNotice("Enter a valid email address.");
      return;
    }

    setSubmitting(true);

    try {
      const existing = await loadStatus(user.id, true);

      if (existing) {
        setNotice(
          "An application already exists. Your application status has been refreshed."
        );
        return;
      }

      const payload = {
        user_id: user.id,
        full_name: form.full_name.trim(),
        phone,
        whatsapp: "+234" + whatsappDigits,
        email: form.email.trim().toLowerCase(),
        reason: form.reason.trim(),
        interest: form.interest.trim(),
        country: form.country.trim() || "Nigeria",
        state: form.state,
        local_area: form.local_area.trim(),
        terms_accepted: true,
        terms_version: "2026-12",
        payout_account_name: form.payout_account_name.trim(),
        bank_name: bankName,
        account_number: accountNumber,
        bvn: bvn || null,
        nin: nin || null,
        status: "pending"
      };

      const { data, error } = await supabase
        .from("affiliate_applications")
        .insert(payload)
        .select("status,affiliate_code,reviewed_at,updated_at")
        .single();

      if (error) throw error;

      setApplication(
        data || {
          status: "pending",
          affiliate_code: null,
          updated_at: new Date().toISOString()
        }
      );

      setAccepted(false);
      setNotice("");

      const refreshed = await loadStatus(user.id, true);

      if (!refreshed) {
        setApplication({
          status: "pending",
          affiliate_code: null,
          updated_at: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error("Affiliate application submission failed:", error);
      setNotice(friendlyError(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <InnerPage
        title="Affiliate Programme"
        desc="Your affiliate application."
      >
        <style>{css}</style>
        <div className="affiliate-notice">
          Loading your application…
        </div>
      </InnerPage>
    );
  }

  if (application) {
    const approved =
      String(application.status || "").toLowerCase() === "approved";

    const rejected =
      String(application.status || "").toLowerCase() === "rejected";

    return (
      <InnerPage
        title="Affiliate Programme"
        desc="Your application status."
      >
        <style>{css}</style>

        <div className="affiliate-page">
          <section className={"affiliate-status-card " + application.status}>
            {approved ? (
              <CheckCircle2 size={45} />
            ) : rejected ? (
              <ShieldCheck size={45} />
            ) : (
              <Clock3 size={45} />
            )}

            <h2>
              {approved
                ? "Your application is approved!"
                : rejected
                  ? "Application review completed"
                  : "Application successfully submitted"}
            </h2>

            <p>
              {approved
                ? "Your affiliate access has been approved. Opening your dashboard…"
                : rejected
                  ? "Your application was not approved. Please contact MOSCAT support if you need clarification."
                  : "Your application is now with our review team. You do not need to submit another application. This page will update when a decision is made."}
            </p>

            <span className="affiliate-status-pill">
              {application.status}
            </span>

            {approved && (
              <div>
                <Link
                  to="/dashboard/affiliate"
                  className="affiliate-dashboard-link"
                >
                  Open Affiliate Dashboard
                  <ChevronRight size={17} />
                </Link>
              </div>
            )}

            {!approved && (
              <button
                type="button"
                className="affiliate-refresh"
                disabled={refreshing}
                onClick={() => loadStatus(user?.id)}
              >
                <RefreshCw size={14} />
                {refreshing ? "Checking…" : "Check application status"}
              </button>
            )}
          </section>

          <p className="affiliate-small-note">
            Your application form is hidden after submission. Your saved
            application status will remain available here when you return.
          </p>
        </div>
      </InnerPage>
    );
  }

  return (
    <InnerPage
      title="Affiliate Programme"
      desc="Apply to earn ₦100 for every qualified referral."
    >
      <style>{css}</style>

      <div className="affiliate-page">
        <section className="affiliate-intro">
          <div className="affiliate-icon">
            <Handshake size={25} />
          </div>

          <h2>Become a MOSCAT Affiliate</h2>

          <p>
            Introduce people to MOSCAT, share your approved referral link
            and earn a reward when each referred user completes their first
            successful wallet funding.
          </p>

          <div className="affiliate-benefits">
            <div className="affiliate-benefit">
              <b>₦100</b>
              <small>For every qualified referral.</small>
            </div>

            <div className="affiliate-benefit">
              <b>₦1,000</b>
              <small>Minimum withdrawal request.</small>
            </div>
          </div>
        </section>

        {notice && (
          <div className="affiliate-notice" role="alert">
            {notice}
          </div>
        )}

        <form onSubmit={submit}>
          <section className="affiliate-form-section">
            <h3>01 · PERSONAL INFORMATION</h3>

            <Field label="Full legal name">
              <input
                required
                value={form.full_name}
                onChange={e => update("full_name", e.target.value)}
                placeholder="Enter your full name"
                autoComplete="name"
              />
            </Field>

            <Field label="Email address">
              <input
                required
                type="email"
                value={form.email}
                onChange={e => update("email", e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </Field>

            <div className="affiliate-grid">
              <Field label="Phone number">
                <input
                  required
                  type="tel"
                  inputMode="tel"
                  value={form.phone}
                  onChange={e => update("phone", e.target.value)}
                  placeholder="+2348012345678"
                  autoComplete="tel"
                />
              </Field>

              <Field label="WhatsApp number">
                <div className="affiliate-phone">
                  <strong>+234</strong>
                  <input
                    required
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={form.whatsapp}
                    onChange={e =>
                      update(
                        "whatsapp",
                        e.target.value.replace(/\D/g, "").slice(0, 10)
                      )
                    }
                    placeholder="8012345678"
                  />
                </div>
              </Field>
            </div>
          </section>

          <section className="affiliate-form-section">
            <h3>02 · LOCATION</h3>

            <Field label="Country">
              <input
                required
                value={form.country}
                onChange={e => update("country", e.target.value)}
                placeholder="Enter your country"
              />
            </Field>

            <Field label="State / Territory">
              <select
                required
                value={form.state}
                onChange={e => update("state", e.target.value)}
              >
                <option value="">Select your state</option>
                {STATES.map(state => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Local government / Area">
              <input
                required
                value={form.local_area}
                onChange={e => update("local_area", e.target.value)}
                placeholder="Enter your local area"
              />
            </Field>
          </section>

          <section className="affiliate-form-section">
            <h3>03 · AFFILIATE INTEREST</h3>

            <Field label="Why do you want to become a MOSCAT affiliate?">
              <textarea
                required
                minLength={20}
                value={form.reason}
                onChange={e => update("reason", e.target.value)}
                placeholder="Tell us why you want to join…"
              />
            </Field>

            <Field label="How do you plan to promote MOSCAT?">
              <textarea
                required
                minLength={10}
                value={form.interest}
                onChange={e => update("interest", e.target.value)}
                placeholder="Describe your promotion plans…"
              />
            </Field>
          </section>

          <section className="affiliate-form-section">
            <h3>04 · PAYOUT ACCOUNT DETAILS</h3>

            <Field label="Bank">
              <select
                required
                value={form.bank_name}
                onChange={e => update("bank_name", e.target.value)}
              >
                <option value="">Select your bank</option>
                {BANKS.map(bank => (
                  <option key={bank} value={bank}>
                    {bank}
                  </option>
                ))}
              </select>
            </Field>

            {form.bank_name === "Other / Enter bank manually" && (
              <Field label="Enter bank name">
                <input
                  required
                  value={form.manual_bank}
                  onChange={e => update("manual_bank", e.target.value)}
                  placeholder="Enter your bank name"
                />
              </Field>
            )}

            <Field label="Account name">
              <input
                required
                value={form.payout_account_name}
                onChange={e =>
                  update("payout_account_name", e.target.value)
                }
                placeholder="Name registered with your bank"
                autoComplete="name"
              />
            </Field>

            <Field label="10-digit account number">
              <input
                required
                inputMode="numeric"
                maxLength={10}
                value={form.account_number}
                onChange={e =>
                  update(
                    "account_number",
                    e.target.value.replace(/\D/g, "").slice(0, 10)
                  )
                }
                placeholder="0123456789"
                autoComplete="off"
              />
            </Field>

            <Field label="BVN (11 digits) — optional if NIN is provided">
              <input
                inputMode="numeric"
                maxLength={11}
                value={form.bvn}
                onChange={e =>
                  update("bvn", e.target.value.replace(/\D/g, "").slice(0, 11))
                }
                placeholder="Enter BVN"
                autoComplete="off"
              />
            </Field>

            <Field label="NIN (11 digits) — optional if BVN is provided">
              <input
                inputMode="numeric"
                maxLength={11}
                value={form.nin}
                onChange={e =>
                  update("nin", e.target.value.replace(/\D/g, "").slice(0, 11))
                }
                placeholder="Enter NIN"
                autoComplete="off"
              />
            </Field>

            <p className="affiliate-small-note">
              Provide only the identity information required for your
              application. These details should be accessible only to
              authorized personnel.
            </p>
          </section>

          <section className="affiliate-form-section">
            <h3>05 · PROGRAMME TERMS</h3>

            <div className="affiliate-terms">
              By submitting, you confirm that the information you provide is
              accurate, that you will promote MOSCAT honestly, and that rewards
              are subject to verified qualifying referrals and the programme
              rules. Applications are reviewed by MOSCAT administrators.
              Approval is required before an affiliate referral link becomes
              active. The minimum withdrawal request is ₦1,000. Payout requests
              remain pending until reviewed and paid by an administrator.
            </div>

            <label className="affiliate-check">
              <input
                type="checkbox"
                checked={accepted}
                onChange={e => setAccepted(e.target.checked)}
              />
              <span>
                I have read and agree to the affiliate programme terms.
              </span>
            </label>
          </section>

          <button
            type="submit"
            className="affiliate-submit"
            disabled={submitting || !accepted}
          >
            {submitting
              ? "Submitting application…"
              : "Submit Affiliate Application"}
          </button>
        </form>
      </div>
    </InnerPage>
  );
}
