
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Clock3,
  ShieldCheck,
  FileText,
  ChevronRight
} from "lucide-react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";

const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi",
  "Bayelsa", "Benue", "Borno", "Cross River", "Delta",
  "Ebonyi", "Edo", "Ekiti", "Enugu", "Gombe", "Imo",
  "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi",
  "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger",
  "Ogun", "Ondo", "Osun", "Oyo", "Plateau",
  "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara",
  "Federal Capital Territory"
];

const NIGERIAN_BANKS = [
  "Access Bank",
  "Access Bank (Diamond)",
  "Citibank Nigeria",
  "Ecobank Nigeria",
  "Fidelity Bank",
  "First Bank of Nigeria",
  "First City Monument Bank (FCMB)",
  "Globus Bank",
  "Guaranty Trust Bank (GTBank)",
  "Heritage Bank",
  "Jaiz Bank",
  "Keystone Bank",
  "Lotus Bank",
  "Moniepoint Microfinance Bank",
  "Opay Digital Services",
  "Optimus Bank",
  "Parallex Bank",
  "Polaris Bank",
  "PremiumTrust Bank",
  "Providus Bank",
  "Raven Bank",
  "Signature Bank",
  "Stanbic IBTC Bank",
  "Standard Chartered Bank",
  "Sterling Bank",
  "SunTrust Bank",
  "TajBank",
  "Titan Trust Bank",
  "Union Bank of Nigeria",
  "United Bank for Africa (UBA)",
  "Unity Bank",
  "Wema Bank",
  "Zenith Bank",
  "9 Payment Service Bank",
  "Aella MFB",
  "Accion Microfinance Bank",
  "Carbon Microfinance Bank",
  "FairMoney Microfinance Bank",
  "FSDH Merchant Bank",
  "Hasal Microfinance Bank",
  "Kuda Microfinance Bank",
  "Lapo Microfinance Bank",
  "Mint Finex MFB",
  "Paga",
  "PalmPay",
  "Parkway Microfinance Bank",
  "Paystack Payments Limited",
  "VFD Microfinance Bank",
  "Worthy Microfinance Bank",
  "Other / Enter bank manually"
];

const initialForm = {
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

const styles = `
.affiliate-page{color:#f5f0ff;padding-bottom:28px}
.affiliate-intro{background:linear-gradient(135deg,#211333,#120b1d);border:1px solid #39234f;border-radius:20px;padding:20px;margin-bottom:18px}
.affiliate-intro .affiliate-icon{width:48px;height:48px;border-radius:15px;background:#3b2454;color:#c5a1ff;display:grid;place-items:center;margin-bottom:13px}
.affiliate-intro h2{font-size:21px;margin:0 0 8px}
.affiliate-intro p{color:#b9abc9;font-size:13px;line-height:1.65;margin:0}
.affiliate-benefits{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0 20px}
.affiliate-benefit{background:#171020;border:1px solid #30213d;border-radius:13px;padding:13px}
.affiliate-benefit b{display:block;color:#a8ff80;font-size:16px;margin-bottom:5px}
.affiliate-benefit small{color:#b9abc9;font-size:11px;line-height:1.5}
.affiliate-form-section{background:#140e1c;border:1px solid #30213d;border-radius:18px;padding:17px;margin:14px 0}
.affiliate-form-section h3{font-size:13px;letter-spacing:.8px;margin:0 0 15px;color:#d9c5f4}
.affiliate-form-section>p{font-size:12px;color:#ad9dbd;line-height:1.6}
.affiliate-field{display:block;margin:13px 0}
.affiliate-field>span{display:block;font-size:12px;color:#cbbdd9;margin-bottom:7px}
.affiliate-field input,.affiliate-field select,.affiliate-field textarea{width:100%;box-sizing:border-box;background:#0d0913;border:1px solid #3a2a49;border-radius:11px;color:#fff;padding:13px;font:inherit;font-size:13px;outline:none}
.affiliate-field input:focus,.affiliate-field select:focus,.affiliate-field textarea:focus{border-color:#a66cff;box-shadow:0 0 0 2px #a66cff22}
.affiliate-field input::placeholder,.affiliate-field textarea::placeholder{color:#776b84}
.affiliate-field textarea{min-height:100px;resize:vertical}
.affiliate-field select option{background:#171020;color:white}
.affiliate-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.affiliate-phone{display:flex;align-items:center;background:#0d0913;border:1px solid #3a2a49;border-radius:11px;overflow:hidden}
.affiliate-phone strong{padding:0 11px;color:#a8ff80;font-size:13px;border-right:1px solid #3a2a49}
.affiliate-phone input{border:0!important;box-shadow:none!important;border-radius:0!important;min-width:0}
.affiliate-terms{height:220px;overflow-y:auto;background:#0d0913;border:1px solid #3a2a49;border-radius:12px;padding:14px;color:#bcaecb;font-size:12px;line-height:1.75}
.affiliate-terms h4{color:#e9ddf7;font-size:13px;margin:12px 0 5px}
.affiliate-terms p{margin:5px 0 12px}
.affiliate-check{display:flex;align-items:flex-start;gap:10px;margin-top:14px;color:#d8cbe5;font-size:12px;line-height:1.6}
.affiliate-check input{width:18px;height:18px;accent-color:#a66cff;flex-shrink:0;margin-top:2px}
.affiliate-submit{width:100%;border:0;border-radius:13px;padding:15px;background:linear-gradient(100deg,#8c48df,#b15cff);color:white;font-size:14px;font-weight:800;cursor:pointer;margin-top:8px}
.affiliate-submit:disabled{opacity:.5;cursor:not-allowed}
.affiliate-notice{padding:13px;border-radius:12px;margin:14px 0;font-size:12px;line-height:1.6;background:#21152d;border:1px solid #68458a;color:#e5d4f7}
.affiliate-success{padding:22px;background:#132018;border:1px solid #315a3d;border-radius:18px;text-align:center;margin:18px 0}
.affiliate-success svg{color:#a8ff80}
.affiliate-success h2{font-size:20px;margin:12px 0 8px}
.affiliate-success p{font-size:13px;color:#c2d4c4;line-height:1.7}
.affiliate-status{display:inline-flex;align-items:center;gap:7px;padding:8px 12px;border-radius:30px;background:#30213d;color:#d9baff;font-size:11px;font-weight:800;text-transform:uppercase}
.affiliate-small-note{font-size:11px;color:#9e90ad;line-height:1.6}
@media(max-width:430px){.affiliate-grid{grid-template-columns:1fr}.affiliate-benefits{grid-template-columns:1fr 1fr}.affiliate-form-section{padding:14px}}
`;

export default function AffiliateApplication() {
  const [user, setUser] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [existingStatus, setExistingStatus] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function initialise() {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!data.user) throw new Error("Please sign in to apply.");

        if (!active) return;
        setUser(data.user);
        setForm(previous => ({
          ...previous,
          full_name:
            data.user.user_metadata?.full_name || "",
          email: data.user.email || ""
        }));

        // This table contains only safe application status information.
        const { data: status, error: statusError } = await supabase
          .from("affiliate_application_status")
          .select("status,affiliate_code,reviewed_at")
          .eq("user_id", data.user.id)
          .maybeSingle();

        if (statusError) throw statusError;
        if (active && status) setExistingStatus(status);
      } catch (error) {
        if (active) setNotice(error.message || "Unable to load application.");
      } finally {
        if (active) setLoading(false);
      }
    }

    initialise();
    return () => { active = false; };
  }, []);

  function update(field, value) {
    setForm(previous => ({ ...previous, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setNotice("");

    if (!user) {
      setNotice("Please sign in again before submitting.");
      return;
    }

    if (!accepted) {
      setNotice("Please read and accept the affiliate programme terms.");
      return;
    }

    const phone = form.phone.replace(/\D/g, "");
    const whatsapp = form.whatsapp.replace(/\D/g, "");
    const accountNumber = form.account_number.replace(/\D/g, "");
    const bvn = form.bvn.replace(/\D/g, "");
    const nin = form.nin.replace(/\D/g, "");
    const bankName = form.bank_name === "Other / Enter bank manually"
      ? form.manual_bank.trim()
      : form.bank_name;

    if (form.full_name.trim().length < 3) {
      setNotice("Enter your full legal name.");
      return;
    }
    if (phone.length < 10 || phone.length > 15) {
      setNotice("Enter a valid phone number with country code.");
      return;
    }
    if (whatsapp.length !== 10) {
      setNotice("Enter the 10 digits of your WhatsApp number after +234.");
      return;
    }
    if (!form.state || !form.local_area.trim()) {
      setNotice("Select your state and enter your local area.");
      return;
    }
    if (!form.reason.trim() || !form.interest.trim()) {
      setNotice("Complete the application reason and interest fields.");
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
    if (bvn && bvn.length !== 11) {
      setNotice("BVN must contain exactly 11 digits.");
      return;
    }
    if (nin && nin.length !== 11) {
      setNotice("NIN must contain exactly 11 digits.");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        user_id: user.id,
        full_name: form.full_name.trim(),
        phone: phone,
        whatsapp: "+234" + whatsapp,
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

      const { error } = await supabase
        .from("affiliate_applications")
        .insert(payload);

      if (error) {
        if (error.code === "23505") {
          throw new Error(
            "You already have an affiliate application. Check your application status."
          );
        }
        throw error;
      }

      setExistingStatus({ status: "pending", affiliate_code: null });
      setAccepted(false);

      // Clear sensitive form values immediately after successful submission.
      setForm({
        ...initialForm,
        full_name: "",
        email: user.email || ""
      });

      setNotice("");
    } catch (error) {
      setNotice(error.message || "Application could not be submitted.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <InnerPage title="Affiliate Programme" desc="Apply to become a MOSCAT affiliate.">
        <style>{styles}</style>
        <div className="affiliate-notice">Loading your application…</div>
      </InnerPage>
    );
  }

  if (existingStatus) {
    const approved = existingStatus.status === "approved";
    const rejected = existingStatus.status === "rejected";

    return (
      <InnerPage title="Affiliate Programme" desc="Your application status.">
        <style>{styles}</style>
        <div className="affiliate-page">
          <section className="affiliate-success">
            {approved
              ? <CheckCircle2 size={42} />
              : <Clock3 size={42} />
            }
            <h2>
              {approved
                ? "Your affiliate application is approved"
                : rejected
                  ? "Application not approved"
                  : "Application received"}
            </h2>
            <p>
              {approved
                ? "You can now access your affiliate dashboard and share your approved referral link."
                : rejected
                  ? "Your application was not approved. Please contact MOSCAT support for further information."
                  : "Your application is awaiting admin review. Your affiliate link will become available after approval."}
            </p>
            <div className="affiliate-status">
              {existingStatus.status}
            </div>

            {approved && (
              <p>
                <Link
                  to="/dashboard/referrals"
                  style={{ color: "#a8ff80", fontWeight: 800 }}
                >
                  Open affiliate dashboard <ChevronRight size={15} />
                </Link>
              </p>
            )}
          </section>

          <p className="affiliate-small-note">
            Your submitted identity and bank details are not displayed on
            this page. For account assistance, contact MOSCAT support.
          </p>
        </div>
      </InnerPage>
    );
  }

  return (
    <InnerPage
      title="Affiliate Programme"
      desc="Apply to earn ₦50 for every qualified referral."
    >
      <style>{styles}</style>

      <div className="affiliate-page">
        <section className="affiliate-intro">
          <div className="affiliate-icon">
            <ShieldCheck size={25} />
          </div>
          <h2>Become a MOSCAT Affiliate</h2>
          <p>
            Introduce people to MOSCAT, share your approved referral
            link and earn a reward when each referred user completes
            their first successful wallet funding.
          </p>

          <div className="affiliate-benefits">
            <div className="affiliate-benefit">
              <b>₦50</b>
              <small>For each qualified referral after first successful funding.</small>
            </div>
            <div className="affiliate-benefit">
              <b>₦1,000</b>
              <small>Minimum affiliate withdrawal request.</small>
            </div>
          </div>
        </section>

        <form onSubmit={submit}>
          <section className="affiliate-form-section">
            <h3>01 · PERSONAL INFORMATION</h3>

            <label className="affiliate-field">
              <span>Full legal name *</span>
              <input
                value={form.full_name}
                onChange={e => update("full_name", e.target.value)}
                placeholder="Enter your full name"
                autoComplete="name"
                required
              />
            </label>

            <label className="affiliate-field">
              <span>Email address *</span>
              <input
                type="email"
                value={form.email}
                onChange={e => update("email", e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </label>

            <div className="affiliate-grid">
              <label className="affiliate-field">
                <span>Phone number *</span>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={e => update("phone", e.target.value)}
                  placeholder="+2348012345678"
                  autoComplete="tel"
                  required
                />
              </label>

              <label className="affiliate-field">
                <span>WhatsApp number *</span>
                <div className="affiliate-phone">
                  <strong>+234</strong>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={form.whatsapp}
                    onChange={e =>
                      update("whatsapp", e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    placeholder="8012345678"
                    required
                  />
                </div>
              </label>
            </div>
          </section>

          <section className="affiliate-form-section">
            <h3>02 · LOCATION</h3>

            <label className="affiliate-field">
              <span>Country *</span>
              <input
                value={form.country}
                onChange={e => update("country", e.target.value)}
                required
              />
            </label>

            <label className="affiliate-field">
              <span>State / Territory *</span>
              <select
                value={form.state}
                onChange={e => update("state", e.target.value)}
                required
              >
                <option value="">Select your state</option>
                {NIGERIAN_STATES.map(state => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </select>
            </label>

            <label className="affiliate-field">
              <span>Local government / Area *</span>
              <input
                value={form.local_area}
                onChange={e => update("local_area", e.target.value)}
                placeholder="Enter your LGA or area"
                required
              />
            </label>
          </section>

          <section className="affiliate-form-section">
            <h3>03 · YOUR APPLICATION</h3>

            <label className="affiliate-field">
              <span>Why do you want to become a MOSCAT affiliate? *</span>
              <textarea
                value={form.reason}
                onChange={e => update("reason", e.target.value)}
                placeholder="Tell us why you want to join the programme…"
                minLength={20}
                required
              />
            </label>

            <label className="affiliate-field">
              <span>How do you plan to promote MOSCAT? *</span>
              <textarea
                value={form.interest}
                onChange={e => update("interest", e.target.value)}
                placeholder="For example: social media, community, business network…"
                minLength={10}
                required
              />
            </label>
          </section>

          <section className="affiliate-form-section">
            <h3>04 · PAYOUT ACCOUNT</h3>
            <p>
              These details are collected for payout administration.
              They will not be shown on your affiliate dashboard after
              submission.
            </p>

            <label className="affiliate-field">
              <span>Bank name *</span>
              <select
                value={form.bank_name}
                onChange={e => update("bank_name", e.target.value)}
                required
              >
                <option value="">Choose your bank</option>
                {NIGERIAN_BANKS.map(bank => (
                  <option key={bank} value={bank}>{bank}</option>
                ))}
              </select>
            </label>

            {form.bank_name === "Other / Enter bank manually" && (
              <label className="affiliate-field">
                <span>Enter bank name *</span>
                <input
                  value={form.manual_bank}
                  onChange={e => update("manual_bank", e.target.value)}
                  placeholder="Enter the bank or payment institution name"
                  required
                />
              </label>
            )}

            <label className="affiliate-field">
              <span>Account name *</span>
              <input
                value={form.payout_account_name}
                onChange={e => update("payout_account_name", e.target.value)}
                placeholder="Name registered on the bank account"
                required
              />
            </label>

            <label className="affiliate-field">
              <span>Account number *</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={form.account_number}
                onChange={e =>
                  update("account_number", e.target.value.replace(/\D/g, "").slice(0, 10))
                }
                placeholder="10-digit account number"
                required
              />
            </label>
          </section>

          <section className="affiliate-form-section">
            <h3>05 · IDENTITY VERIFICATION</h3>
            <p>
              Enter either your BVN or NIN. At least one is required
              for affiliate verification and payout review.
            </p>

            <label className="affiliate-field">
              <span>Bank Verification Number (BVN)</span>
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={11}
                value={form.bvn}
                onChange={e =>
                  update("bvn", e.target.value.replace(/\D/g, "").slice(0, 11))
                }
                placeholder="11 digits"
              />
            </label>

            <label className="affiliate-field">
              <span>National Identification Number (NIN)</span>
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={11}
                value={form.nin}
                onChange={e =>
                  update("nin", e.target.value.replace(/\D/g, "").slice(0, 11))
                }
                placeholder="11 digits"
              />
            </label>

            <p className="affiliate-small-note">
              Do not submit another person's identity information.
              These fields are not displayed in the applicant dashboard.
            </p>
          </section>

          <section className="affiliate-form-section">
            <h3>06 · AFFILIATE PROGRAMME TERMS</h3>

            <div className="affiliate-terms">
              <h4>1. Application and approval</h4>
              <p>
                Submitting an application does not automatically make
                you an approved MOSCAT affiliate. MOSCAT will review
                the information submitted and may approve or decline
                an application.
              </p>

              <h4>2. Referral reward</h4>
              <p>
                An approved affiliate earns ₦50 for each eligible
                referred user after that user completes their first
                successful wallet funding. A registration by itself
                does not qualify for a reward.
              </p>

              <h4>3. Referral tracking</h4>
              <p>
                Referrals must register through the affiliate's
                assigned referral link or code. The referral must
                be a genuine, separate user account. Self-referrals,
                duplicate accounts, fraudulent activity and attempts
                to manipulate the referral programme are not eligible.
              </p>

              <h4>4. Pending referrals</h4>
              <p>
                A referred user who has registered but has not yet
                completed their first successful wallet funding may
                appear as pending. No commission is earned until the
                qualifying funding is confirmed.
              </p>

              <h4>5. Commission and withdrawals</h4>
              <p>
                Eligible rewards are recorded in the affiliate
                commission balance. The minimum withdrawal request
                is ₦1,000 and the maximum is ₦100,000 per request.
                Withdrawal requests are subject to administrative
                review and remain pending until MOSCAT confirms
                successful payout.
              </p>

              <h4>6. Payout information</h4>
              <p>
                You must provide accurate payout account information
                belonging to you. MOSCAT may request additional
                verification before approving a payout. Incorrect
                details may delay or prevent payment.
              </p>

              <h4>7. Identity verification and privacy</h4>
              <p>
                BVN or NIN information and payout details are
                collected for verification, fraud prevention and
                payout administration. Access should be restricted
                to authorised administrators who need the information
                for these purposes. Do not submit information that
                belongs to another person.
              </p>

              <h4>8. Prohibited conduct</h4>
              <p>
                Affiliates must not make misleading claims, send
                unsolicited spam, impersonate MOSCAT, create fake
                accounts, promise unauthorised benefits or use
                deceptive methods to generate referrals.
              </p>

              <h4>9. Programme changes</h4>
              <p>
                MOSCAT may investigate suspicious referrals, correct
                errors, reject ineligible rewards, suspend an affiliate
                account or update programme rules where necessary.
                Material changes will be communicated through
                appropriate MOSCAT channels.
              </p>

              <h4>10. Acceptance</h4>
              <p>
                By accepting these terms and submitting your
                application, you confirm that the information you
                provide is accurate and that you understand the
                programme conditions described above.
              </p>
            </div>

            <label className="affiliate-check">
              <input
                type="checkbox"
                checked={accepted}
                onChange={e => setAccepted(e.target.checked)}
              />
              <span>
                I have read and agree to the MOSCAT Affiliate
                Programme Terms and confirm that the information
                I supplied is accurate.
              </span>
            </label>
          </section>

          {notice && (
            <div className="affiliate-notice" role="alert">
              {notice}
            </div>
          )}

          <button
            type="submit"
            className="affiliate-submit"
            disabled={submitting || !accepted}
          >
            {submitting ? "Submitting application…" : "Submit affiliate application"}
          </button>

          <p className="affiliate-small-note">
            Your application will be reviewed by MOSCAT administration.
            Your referral link will only be issued after approval.
          </p>
        </form>
      </div>
    </InnerPage>
  );
}
