
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";
import { Link } from "react-router-dom";
import {
  Copy,
  Gift,
  Users,
  Wallet,
  CheckCircle2,
  Clock3,
  RefreshCw,
  ArrowDownToLine,
  Share2,
  X,
  Building2,
  CalendarDays,
  UserRound
} from "lucide-react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";

const money = value =>
  "₦" + Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const dateLabel = value =>
  value
    ? new Date(value).toLocaleDateString("en-NG", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      })
    : "—";

const PRODUCTION_URL = "https://moscat.vercel.app";

export default function AffiliateDashboard() {
  const [user, setUser] = useState(null);
  const [application, setApplication] = useState(null);
  const [referrals, setReferrals] = useState([]);
  const [referredUsers, setReferredUsers] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [payoutDetails, setPayoutDetails] = useState(null);

  const [tab, setTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState("");

  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [loadingPayoutDetails, setLoadingPayoutDetails] = useState(false);
  const [submittingPayout, setSubmittingPayout] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);

    setNotice("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const currentUser = authData?.user;

      if (!currentUser) {
        throw new Error("Please sign in again.");
      }

      setUser(currentUser);

      const [
        statusResult,
        referralResult,
        commissionResult,
        payoutResult
      ] = await Promise.all([
        supabase
          .from("affiliate_application_status")
          .select("status,affiliate_code,reviewed_at")
          .eq("user_id", currentUser.id)
          .maybeSingle(),

        supabase
          .from("referrals")
          .select(
            "id,referrer_id,referred_user_id,referral_code,referral_type,status,reward_amount,created_at,first_deposit_at,rewarded_at"
          )
          .eq("referrer_id", currentUser.id)
          .eq("referral_type", "affiliate")
          .order("created_at", { ascending: false }),

        supabase
          .from("affiliate_commissions")
          .select("id,referral_id,amount,currency,status,created_at")
          .eq("affiliate_user_id", currentUser.id)
          .order("created_at", { ascending: false }),

        supabase
          .from("affiliate_payout_requests")
          .select(
            "id,amount,bank_name,account_name,account_number,status,admin_note,transaction_reference,created_at,reviewed_at,paid_at"
          )
          .eq("user_id", currentUser.id)
          .order("created_at", { ascending: false })
      ]);

      if (statusResult.error) throw statusResult.error;
      if (referralResult.error) throw referralResult.error;
      if (commissionResult.error) throw commissionResult.error;
      if (payoutResult.error) throw payoutResult.error;

      const referralRows = referralResult.data || [];

      setApplication(statusResult.data || null);
      setReferrals(referralRows);
      setCommissions(commissionResult.data || []);
      setPayouts(payoutResult.data || []);

      // Load the profile details for users attributed to this affiliate.
      // The referral records remain the source of truth for attribution.
      const referredIds = [
        ...new Set(
          referralRows
            .map(item => item.referred_user_id)
            .filter(Boolean)
        )
      ];

      if (referredIds.length) {
        const { data: profiles, error: profilesError } =
          await supabase
            .from("profiles")
            .select("id,full_name,username,email")
            .in("id", referredIds);

        if (profilesError) {
          // Do not fail the entire affiliate dashboard if profile
          // visibility is restricted by the current RLS policies.
          setReferredUsers([]);
        } else {
          const profileMap = new Map(
            (profiles || []).map(profile => [
              profile.id,
              profile
            ])
          );

          setReferredUsers(
            referralRows.map(referral => ({
              ...referral,
              profile:
                profileMap.get(referral.referred_user_id) || null
            }))
          );
        }
      } else {
        setReferredUsers([]);
      }
    } catch (error) {
      setNotice(
        error.message || "Unable to load affiliate dashboard."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();

    let channel;
    let active = true;

    (async () => {
      const { data } = await supabase.auth.getUser();

      if (!active || !data?.user) return;

      const id = data.user.id;

      channel = supabase
        .channel("moscat-affiliate-dashboard-" + id)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "referrals",
            filter: "referrer_id=eq." + id
          },
          () => load(true)
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "affiliate_commissions",
            filter: "affiliate_user_id=eq." + id
          },
          () => load(true)
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "affiliate_payout_requests",
            filter: "user_id=eq." + id
          },
          () => load(true)
        )
        .subscribe();
    })();

    return () => {
      active = false;

      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [load]);

  const approved = application?.status === "approved";
  const affiliateCode = application?.affiliate_code || "";

  // Always generate the production invite link. This avoids links
  // being copied from preview deployments or alternate hostnames.
  const inviteLink = affiliateCode
    ? `${PRODUCTION_URL}/register?ref=${encodeURIComponent(
        affiliateCode.trim()
      )}`
    : "";

  const commissionByReferral = useMemo(() => {
    const map = new Map();

    commissions.forEach(item => {
      map.set(item.referral_id, item);
    });

    return map;
  }, [commissions]);

  const earned = useMemo(
    () =>
      commissions
        .filter(item => item.status === "earned")
        .reduce(
          (sum, item) => sum + Number(item.amount || 0),
          0
        ),
    [commissions]
  );

  const reserved = useMemo(
    () =>
      payouts
        .filter(item =>
          ["pending", "successful"].includes(item.status)
        )
        .reduce(
          (sum, item) => sum + Number(item.amount || 0),
          0
        ),
    [payouts]
  );

  const available = Math.max(0, earned - reserved);

  const pendingReferrals = referrals.filter(
    item => item.status === "pending"
  );

  const successfulReferrals = referrals.filter(
    item => item.status === "rewarded"
  );

  const transactionRows = useMemo(() => {
    const referralRows = referrals.map(item => {
      const commission = commissionByReferral.get(item.id);

      return {
        id: "ref-" + item.id,
        kind: "referral",
        title: "Affiliate referral",
        description:
          item.status === "rewarded"
            ? "First successful funding completed"
            : "Waiting for first successful funding",
        amount: Number(
          commission?.amount ?? item.reward_amount ?? 100
        ),
        status:
          item.status === "rewarded" && commission
            ? "successful"
            : "pending",
        created_at: item.rewarded_at || item.created_at
      };
    });

    const payoutRows = payouts.map(item => ({
      id: "pay-" + item.id,
      kind: "payout",
      title: "Withdrawal",
      description: item.transaction_reference
        ? "Transfer reference: " + item.transaction_reference
        : item.status === "pending"
          ? "Awaiting administrator payment"
          : item.status === "successful"
            ? "Payment completed"
            : "Withdrawal rejected",
      amount: -Number(item.amount || 0),
      status: item.status,
      created_at: item.paid_at || item.created_at
    }));

    return [...referralRows, ...payoutRows].sort(
      (a, b) =>
        new Date(b.created_at) - new Date(a.created_at)
    );
  }, [referrals, payouts, commissionByReferral]);

  const filteredRows = transactionRows.filter(row => {
    if (tab === "pending") return row.status === "pending";
    if (tab === "successful") return row.status === "successful";

    return true;
  });

  async function copyLink() {
    if (!inviteLink) return;

    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);

      setTimeout(() => setCopied(false), 1800);
    } catch {
      setNotice(
        "Copy failed. You can select and copy the link manually."
      );
    }
  }

  async function shareLink() {
    if (!inviteLink) return;

    const message =
      `Join MOSCAT using my affiliate link: ${inviteLink}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: "Join MOSCAT",
          text: message,
          url: inviteLink
        });
      } catch (error) {
        if (error.name !== "AbortError") {
          setNotice(
            error.message || "Unable to share link."
          );
        }
      }
    } else {
      copyLink();
    }
  }

  async function openWithdrawal() {
    if (available < 1000 || loadingPayoutDetails) return;

    setLoadingPayoutDetails(true);
    setNotice("");

    try {
      const { data, error } = await supabase.rpc(
        "get_my_affiliate_payout_details"
      );

      if (error) throw error;

      setPayoutDetails(data);
      setWithdrawAmount(String(Math.floor(available)));
      setWithdrawOpen(true);
    } catch (error) {
      setNotice(
        error.message || "Could not load your payout details."
      );
    } finally {
      setLoadingPayoutDetails(false);
    }
  }

  async function confirmWithdrawal() {
    if (submittingPayout) return;

    const amount = Number(withdrawAmount);

    if (!Number.isFinite(amount) || amount < 1000) {
      setNotice("The minimum withdrawal is ₦1,000.");
      return;
    }

    if (amount > available) {
      setNotice(
        "Your withdrawal amount exceeds your available balance."
      );
      return;
    }

    setSubmittingPayout(true);
    setNotice("");

    try {
      const { error } = await supabase.rpc(
        "request_affiliate_payout",
        { p_amount: amount }
      );

      if (error) throw error;

      setWithdrawOpen(false);
      setPayoutDetails(null);

      setNotice(
        "Withdrawal request submitted. It is now pending administrator payment."
      );

      await load(true);
    } catch (error) {
      setNotice(
        error.message || "Could not submit withdrawal request."
      );
    } finally {
      setSubmittingPayout(false);
    }
  }

  if (loading) {
    return (
      <InnerPage
        title="Affiliate Dashboard"
        desc="Loading your affiliate account."
      >
        <div className="mad-loading">
          Loading affiliate dashboard…
        </div>
      </InnerPage>
    );
  }

  if (!approved) {
    return (
      <InnerPage
        title="Affiliate Programme"
        desc="Your application status."
      >
        <style>{styles}</style>

        <div className="mad-page">
          <section className="mad-status-card">
            <Clock3 size={35} />

            <h2>
              {application?.status === "rejected"
                ? "Application not approved"
                : "Application awaiting approval"}
            </h2>

            <p>
              {application?.status === "rejected"
                ? "Please contact MOSCAT support if you need help with your application."
                : "Your affiliate dashboard and unique link will become available after administrator approval."}
            </p>

            <span className="mad-pill">
              {application?.status || "No application"}
            </span>

            {!application && (
              <Link
                to="/dashboard/affiliate-application"
                className="mad-primary-link"
              >
                Apply to become an affiliate
              </Link>
            )}
          </section>
        </div>
      </InnerPage>
    );
  }

  return (
    <InnerPage
      title="Affiliate Dashboard"
      desc="Track your referrals, commissions and withdrawals."
    >
      <style>{styles}</style>

      <div className="mad-page">
        <section className="mad-hero">
          <div className="mad-hero-top">
            <div>
              <span className="mad-eyebrow">
                MOSCAT AFFILIATE PROGRAMME
              </span>

              <h2>Your affiliate earnings</h2>

              <p>
                Earn ₦100 for each eligible first successful funding.
              </p>
            </div>

            <span className="mad-hero-icon">
              <Gift size={25} />
            </span>
          </div>

          <small>AVAILABLE BALANCE</small>

          <strong className="mad-balance">
            {money(available)}
          </strong>

          <div className="mad-hero-actions">
            <button
              type="button"
              className="mad-withdraw"
              disabled={
                available < 1000 || loadingPayoutDetails
              }
              onClick={openWithdrawal}
            >
              <ArrowDownToLine size={16} />

              {loadingPayoutDetails
                ? "Loading…"
                : available >= 1000
                  ? "Withdraw"
                  : "Withdraw from ₦1,000"}
            </button>

            <span className="mad-minimum">
              Minimum ₦1,000
            </span>
          </div>
        </section>

        <section className="mad-link-card">
          <div className="mad-card-heading">
            <span className="mad-card-icon">
              <Share2 size={18} />
            </span>

            <div>
              <b>Your unique affiliate link</b>
              <small>
                Share this link to invite new MOSCAT users.
              </small>
            </div>
          </div>

          <div className="mad-link-value">
            <span>
              {inviteLink || "Your affiliate link is unavailable."}
            </span>

            <button
              type="button"
              onClick={copyLink}
              disabled={!inviteLink}
            >
              <Copy size={15} />
              {copied ? "Copied" : "Copy"}
            </button>
          </div>

          <div className="mad-code-line">
            <span>Affiliate code</span>
            <b>{affiliateCode}</b>
          </div>

          <button
            type="button"
            className="mad-share"
            onClick={shareLink}
            disabled={!inviteLink}
          >
            <Share2 size={16} />
            Share affiliate link
          </button>
        </section>

        <section className="mad-stats">
          <article>
            <Users />
            <small>Total referred users</small>
            <b>{referrals.length}</b>
          </article>

          <article>
            <Clock3 />
            <small>Pending referrals</small>
            <b>{pendingReferrals.length}</b>
          </article>

          <article>
            <CheckCircle2 />
            <small>Successful referrals</small>
            <b>{successfulReferrals.length}</b>
          </article>

          <article>
            <Wallet />
            <small>Total commissions</small>
            <b>{money(earned)}</b>
          </article>
        </section>

        <section className="mad-referred-card">
          <div className="mad-referred-heading">
            <div>
              <span>YOUR NETWORK</span>
              <h3>Referred users</h3>
            </div>

            <span className="mad-referred-count">
              {referrals.length} users
            </span>
          </div>

          {!referrals.length ? (
            <div className="mad-empty">
              No users have joined through your affiliate link yet.
            </div>
          ) : (
            <div className="mad-referred-list">
              {referrals.map(item => {
                const profile = referredUsers.find(
                  referred => referred.id === item.id
                )?.profile;

                const displayName =
                  profile?.full_name ||
                  profile?.username ||
                  "MOSCAT user";

                return (
                  <article
                    className="mad-referred-row"
                    key={item.id}
                  >
                    <span className="mad-referred-avatar">
                      <UserRound size={18} />
                    </span>

                    <div className="mad-referred-copy">
                      <b>{displayName}</b>

                      <small>
                        {profile?.username
                          ? "@" + profile.username
                          : profile?.email || "Joined through your link"}
                      </small>

                      <small>
                        Joined {dateLabel(item.created_at)}
                      </small>
                    </div>

                    <span
                      className={
                        "mad-pill " +
                        (item.status === "rewarded"
                          ? "successful"
                          : "pending")
                      }
                    >
                      {item.status === "rewarded"
                        ? "Successful"
                        : "Pending"}
                    </span>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="mad-history">
          <div className="mad-history-heading">
            <div>
              <span>ACCOUNT ACTIVITY</span>
              <h3>Affiliate transactions</h3>
            </div>

            <button
              type="button"
              onClick={() => load(true)}
              disabled={refreshing}
              aria-label="Refresh transactions"
            >
              <RefreshCw size={16} />
            </button>
          </div>

          <div className="mad-tabs">
            {[
              ["all", "All"],
              ["pending", "Pending"],
              ["successful", "Successful"]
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

          {filteredRows.length === 0 ? (
            <div className="mad-empty">
              No {tab === "all" ? "" : tab + " "}transactions yet.
            </div>
          ) : (
            <div className="mad-transaction-list">
              {filteredRows.map(row => (
                <article
                  className="mad-transaction-row"
                  key={row.id}
                >
                  <span
                    className={
                      "mad-transaction-icon " + row.kind
                    }
                  >
                    {row.kind === "payout"
                      ? <ArrowDownToLine size={17} />
                      : <Users size={17} />}
                  </span>

                  <div className="mad-transaction-copy">
                    <b>{row.title}</b>
                    <small>{row.description}</small>

                    <small>
                      <CalendarDays size={11} />
                      {dateLabel(row.created_at)}
                    </small>
                  </div>

                  <div className="mad-transaction-right">
                    <b
                      className={
                        row.amount < 0 ? "debit" : "credit"
                      }
                    >
                      {row.amount < 0 ? "−" : "+"}
                      {money(Math.abs(row.amount))}
                    </b>

                    <span
                      className={"mad-pill " + row.status}
                    >
                      {row.status}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="mad-payout-history">
          <h3>RECENT WITHDRAWALS</h3>

          {!payouts.length ? (
            <p>No withdrawals requested yet.</p>
          ) : (
            payouts.slice(0, 5).map(item => (
              <article
                className="mad-payout-row"
                key={item.id}
              >
                <span>
                  <b>{money(item.amount)}</b>

                  <small>
                    {item.status === "successful"
                      ? "Paid " +
                        dateLabel(item.paid_at || item.reviewed_at)
                      : "Requested " +
                        dateLabel(item.created_at)}
                  </small>
                </span>

                <span className={"mad-pill " + item.status}>
                  {item.status}
                </span>
              </article>
            ))
          )}
        </section>

        {notice && (
          <div className="mad-notice" role="status">
            {notice}
          </div>
        )}

        <p className="mad-footnote">
          Affiliate commissions are recorded after the referred
          user's first verified successful wallet funding. Pending
          withdrawals reduce your available balance until they are
          paid or rejected.
        </p>
      </div>

      {withdrawOpen && (
        <div
          className="mad-modal-backdrop"
          role="presentation"
        >
          <section
            className="mad-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mad-withdraw-title"
          >
            <button
              type="button"
              className="mad-modal-close"
              onClick={() => setWithdrawOpen(false)}
              aria-label="Close withdrawal confirmation"
            >
              <X size={19} />
            </button>

            <span className="mad-modal-icon">
              <ArrowDownToLine size={23} />
            </span>

            <h2 id="mad-withdraw-title">
              Confirm withdrawal
            </h2>

            <p className="mad-modal-intro">
              Check your payout account carefully before submitting.
            </p>

            <div className="mad-payout-details">
              <h3>
                <Building2 size={16} />
                PAYOUT ACCOUNT
              </h3>

              <div>
                <small>Bank</small>
                <b>{payoutDetails?.bank_name || "—"}</b>
              </div>

              <div>
                <small>Account name</small>
                <b>{payoutDetails?.account_name || "—"}</b>
              </div>

              <div>
                <small>Account number</small>
                <b>{payoutDetails?.account_number || "—"}</b>
              </div>
            </div>

            <label className="mad-amount-field">
              Withdrawal amount (₦)

              <input
                type="number"
                min="1000"
                max={available}
                step="1"
                value={withdrawAmount}
                onChange={event =>
                  setWithdrawAmount(event.target.value)
                }
              />
            </label>

            <div className="mad-available-line">
              Available balance
              <b>{money(available)}</b>
            </div>

            <p className="mad-modal-warning">
              Your request will remain pending until MOSCAT
              administration confirms the bank transfer.
            </p>

            <button
              type="button"
              className="mad-confirm"
              disabled={
                submittingPayout ||
                Number(withdrawAmount) < 1000 ||
                Number(withdrawAmount) > available
              }
              onClick={confirmWithdrawal}
            >
              {submittingPayout
                ? "Submitting…"
                : "Confirm withdrawal request"}
            </button>

            <button
              type="button"
              className="mad-cancel"
              onClick={() => setWithdrawOpen(false)}
              disabled={submittingPayout}
            >
              Cancel
            </button>
          </section>
        </div>
      )}
    </InnerPage>
  );
}

const styles = `
.mad-page{color:#f5efff;padding:4px 0 30px}
.mad-page *{box-sizing:border-box}
.mad-loading{padding:25px;text-align:center;color:#bda9d1;background:#15101d;border:1px solid #30213e;border-radius:14px}
.mad-hero{padding:19px;border:1px solid #49305f;border-radius:18px;background:radial-gradient(circle at 95% 0%,#51307855,transparent 43%),linear-gradient(145deg,#211333,#100b19);margin-bottom:14px}
.mad-hero-top{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
.mad-eyebrow,.mad-history-heading>div>span,.mad-referred-heading>div>span{font-size:9px;font-weight:900;letter-spacing:1.2px;color:#b89bdb}
.mad-hero h2{font-size:19px;margin:8px 0 5px}
.mad-hero p{font-size:11px;color:#b6a8c5;margin:0 0 18px;line-height:1.6}
.mad-hero-icon{width:43px;height:43px;display:grid;place-items:center;border-radius:13px;background:#493064;color:#d7b9ff}
.mad-hero>small{font-size:9px;letter-spacing:1px;color:#ad9bbb;font-weight:800}
.mad-balance{display:block;font-size:30px;letter-spacing:-.8px;color:#a8ff80;margin:5px 0 15px}
.mad-hero-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.mad-withdraw{border:0;border-radius:10px;padding:12px 15px;background:linear-gradient(100deg,#8c48df,#a85be8);color:#fff;font-size:11px;font-weight:900;display:flex;align-items:center;gap:8px;cursor:pointer}
.mad-withdraw:disabled{opacity:.48;cursor:not-allowed;background:#40334d}
.mad-minimum{font-size:9px;color:#a99ab8}
.mad-link-card,.mad-history,.mad-payout-history,.mad-referred-card{padding:16px;border:1px solid #30213e;border-radius:16px;background:#15101d;margin-bottom:14px}
.mad-card-heading{display:flex;align-items:center;gap:10px;margin-bottom:13px}
.mad-card-icon{width:36px;height:36px;display:grid;place-items:center;border-radius:11px;background:#302044;color:#c99aff}
.mad-card-heading b{display:block;font-size:12px}
.mad-card-heading small{display:block;color:#9f91ad;font-size:9px;margin-top:4px}
.mad-link-value{display:flex;align-items:center;gap:8px;padding:9px;background:#0d0913;border:1px solid #3a2a49;border-radius:10px}
.mad-link-value span{min-width:0;flex:1;overflow-wrap:anywhere;color:#d7c8e8;font-size:10px;line-height:1.5}
.mad-link-value button,.mad-share{border:0;border-radius:8px;padding:9px 10px;background:#59377b;color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;gap:6px}
.mad-link-value button:disabled,.mad-share:disabled{opacity:.45;cursor:not-allowed}
.mad-code-line{display:flex;justify-content:space-between;gap:8px;margin:12px 0;color:#9f91ad;font-size:10px}
.mad-code-line b{color:#baff9d;letter-spacing:1px}
.mad-share{width:100%;justify-content:center;padding:12px;background:#261a35;border:1px solid #4b3763}
.mad-stats{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-bottom:14px}
.mad-stats article{min-width:0;padding:13px;border:1px solid #30213e;border-radius:13px;background:#171020}
.mad-stats svg{width:18px;height:18px;color:#c59aff;margin-bottom:8px}
.mad-stats small{display:block;color:#a99ab8;font-size:9px;line-height:1.4}
.mad-stats b{display:block;color:#f5efff;font-size:17px;margin-top:5px;overflow-wrap:anywhere}
.mad-referred-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.mad-referred-heading h3{font-size:13px;margin:6px 0 0}
.mad-referred-count{padding:6px 9px;border:1px solid #49345d;border-radius:20px;background:#21172c;color:#d7c3eb;font-size:9px;font-weight:800}
.mad-referred-list{display:grid}
.mad-referred-row{display:flex;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid #30213e}
.mad-referred-row:last-child{border-bottom:0}
.mad-referred-avatar{width:35px;height:35px;flex:0 0 35px;display:grid;place-items:center;border-radius:11px;background:#302044;color:#c99aff}
.mad-referred-copy{min-width:0;flex:1}
.mad-referred-copy b{display:block;color:#f5efff;font-size:11px;overflow-wrap:anywhere}
.mad-referred-copy small{display:block;color:#9f91ad;font-size:9px;margin-top:4px;overflow-wrap:anywhere}
.mad-history-heading{display:flex;justify-content:space-between;align-items:center;gap:10px}
.mad-history-heading h3,.mad-payout-history h3{font-size:13px;margin:6px 0 14px}
.mad-history-heading button{border:1px solid #49345d;border-radius:9px;background:#21172c;color:#d6c0ec;padding:9px}
.mad-tabs{display:flex;gap:7px;border-bottom:1px solid #342442;padding-bottom:10px;margin-bottom:8px}
.mad-tabs button{flex:1;border:1px solid #382847;border-radius:9px;background:#1b1425;color:#a99ab8;padding:9px 5px;font-size:10px;font-weight:800}
.mad-tabs button.active{background:#543574;border-color:#9b70c6;color:#fff}
.mad-empty{padding:24px 8px;text-align:center;color:#9f91ad;font-size:11px}
.mad-transaction-list{display:grid}
.mad-transaction-row{min-width:0;display:flex;align-items:center;gap:9px;padding:12px 0;border-bottom:1px solid #30213e}
.mad-transaction-row:last-child{border-bottom:0}
.mad-transaction-icon{width:34px;height:34px;flex:0 0 34px;display:grid;place-items:center;border-radius:10px;background:#302044;color:#c99aff}
.mad-transaction-icon.payout{background:#39202c;color:#ff9bb1}
.mad-transaction-copy{flex:1;min-width:0}
.mad-transaction-copy b{display:block;font-size:11px}
.mad-transaction-copy small{display:flex;align-items:center;gap:4px;color:#9f91ad;font-size:9px;margin-top:4px;overflow-wrap:anywhere}
.mad-transaction-right{display:flex;flex-direction:column;align-items:flex-end;gap:6px;flex:0 0 auto}
.mad-transaction-right>b{font-size:11px;white-space:nowrap}
.mad-transaction-right .credit{color:#a8ff80}
.mad-transaction-right .debit{color:#ff9bb1}
.mad-pill{display:inline-flex;align-items:center;border-radius:20px;padding:5px 8px;background:#30213d;color:#d7c3eb;font-size:8px;font-weight:900;text-transform:uppercase;white-space:nowrap}
.mad-pill.pending{background:#392e1d;color:#f5d58c}
.mad-pill.successful{background:#183326;color:#9bf0b5}
.mad-pill.rejected{background:#3b2027;color:#ffaaaa}
.mad-payout-history>p{font-size:11px;color:#9f91ad}
.mad-payout-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid #30213e}
.mad-payout-row:last-child{border-bottom:0}
.mad-payout-row b{display:block;font-size:12px;color:#a8ff80}
.mad-payout-row small{display:block;font-size:9px;color:#9f91ad;margin-top:4px}
.mad-notice{margin:12px 0;padding:12px;border:1px solid #59416e;border-radius:10px;background:#21172d;color:#e0cefa;font-size:11px;line-height:1.6}
.mad-footnote{font-size:9px;color:#857790;line-height:1.7;text-align:center;margin:16px 4px}
.mad-status-card{padding:25px 18px;text-align:center;background:#171020;border:1px solid #39264d;border-radius:17px;color:#c99aff}
.mad-status-card h2{color:#fff;font-size:19px}
.mad-status-card p{color:#b3a4c1;font-size:12px;line-height:1.7}
.mad-primary-link{display:inline-block;margin-top:12px;padding:12px 16px;border-radius:10px;background:#7545a5;color:white;text-decoration:none;font-size:11px;font-weight:800}
.mad-modal-backdrop{position:fixed;z-index:9999;inset:0;background:#05030bdc;display:flex;align-items:center;justify-content:center;padding:16px}
.mad-modal{position:relative;width:100%;max-width:420px;max-height:90vh;overflow-y:auto;padding:21px;border:1px solid #594071;border-radius:19px;background:linear-gradient(150deg,#21152f,#100b18);box-shadow:0 20px 70px #0009}
.mad-modal-close{position:absolute;right:14px;top:14px;border:0;background:#30213e;color:#d8c5e9;border-radius:9px;padding:7px}
.mad-modal-icon{width:43px;height:43px;display:grid;place-items:center;border-radius:13px;background:#39244e;color:#d2aaff}
.mad-modal h2{font-size:19px;margin:13px 0 5px}
.mad-modal-intro{font-size:11px;color:#aa9ab8;line-height:1.6}
.mad-payout-details{margin:15px 0;padding:13px;border:1px solid #3b2a4b;border-radius:12px;background:#130d1d}
.mad-payout-details h3{display:flex;align-items:center;gap:7px;color:#cba7ef;font-size:10px;letter-spacing:.8px;margin:0 0 12px}
.mad-payout-details>div{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid #30213e}
.mad-payout-details>div:last-child{border:0}
.mad-payout-details small{color:#9f91ad;font-size:10px}
.mad-payout-details b{color:#f3eaff;font-size:10px;text-align:right;overflow-wrap:anywhere}
.mad-amount-field{display:block;margin:14px 0;color:#cbbbd9;font-size:11px}
.mad-amount-field input{display:block;width:100%;margin-top:7px;padding:12px;border:1px solid #49345d;border-radius:10px;background:#0d0913;color:#fff;font:inherit}
.mad-available-line{display:flex;justify-content:space-between;color:#a99ab8;font-size:10px}
.mad-available-line b{color:#a8ff80}
.mad-modal-warning{font-size:10px;color:#e8c88e;line-height:1.6;padding:10px;border-radius:9px;background:#302719;margin:13px 0}
.mad-confirm{width:100%;padding:13px;border:0;border-radius:11px;background:linear-gradient(100deg,#8c48df,#a85be8);color:#fff;font-size:11px;font-weight:900}
.mad-confirm:disabled{opacity:.45}
.mad-cancel{width:100%;padding:11px;margin-top:7px;border:1px solid #49345d;border-radius:10px;background:transparent;color:#c5b3d7;font-size:11px}
@media(max-width:370px){.mad-hero{padding:15px}.mad-balance{font-size:26px}.mad-transaction-row{gap:7px}.mad-transaction-icon{width:30px;height:30px;flex-basis:30px}.mad-transaction-copy b{font-size:10px}.mad-transaction-copy small{font-size:8px}.mad-transaction-right>b{font-size:10px}.mad-referred-row{gap:7px}.mad-referred-copy b{font-size:10px}}
`;
