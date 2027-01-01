
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import {
  MoscatLogo,
  MoscatAvatar,
} from "../components/MoscatBrand";
import "../components/AuthPage.css";
import "../components/AuthExperience.css";

const CUSTOMER_EXPIRY_KEY = "moscat_customer_expires_at";
const CUSTOMER_SESSION_DURATION = 20 * 60 * 1000;
const REFERRAL_KEY = "moscat_pending_referral_code";

function startCustomerSession() {
  localStorage.setItem(
    CUSTOMER_EXPIRY_KEY,
    String(Date.now() + CUSTOMER_SESSION_DURATION)
  );
}

function getReferralCode() {
  const urlCode =
    new URLSearchParams(window.location.search)
      .get("ref")
      ?.trim()
      .toUpperCase() || "";

  const sessionCode =
    sessionStorage.getItem(REFERRAL_KEY) || "";

  const localCode =
    localStorage.getItem(REFERRAL_KEY) || "";

  const code = (
    urlCode ||
    sessionCode ||
    localCode
  )
    .trim()
    .toUpperCase();

  if (code) {
    sessionStorage.setItem(REFERRAL_KEY, code);
    localStorage.setItem(REFERRAL_KEY, code);
  }

  return code;
}

function clearReferralCode() {
  sessionStorage.removeItem(REFERRAL_KEY);
  localStorage.removeItem(REFERRAL_KEY);
}

export default function ProfileCompletion() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [promoState, setPromoState] = useState("");
  const [referralCode, setReferralCode] = useState("");

  const [form, setForm] = useState({
    full_name: "",
    username: "",
    promo_code: "",
  });

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const {
          data: { user: currentUser },
          error,
        } = await supabase.auth.getUser();

        if (error || !currentUser) {
          navigate("/login", { replace: true });
          return;
        }

        if (!active) return;

        if (currentUser.app_metadata?.role === "admin") {
          await supabase.auth.signOut();
          navigate("/login", { replace: true });
          return;
        }

        setUser(currentUser);

        const code = getReferralCode();
        const meta = currentUser.user_metadata || {};

        setReferralCode(code);

        const metadataName =
          meta.full_name || meta.name || "";

        const metadataUsername =
          meta.username || "";

        const {
          data: existingProfile,
          error: profileError,
        } = await supabase
          .from("profiles")
          .select(
            "id,full_name,username,profile_completed"
          )
          .eq("id", currentUser.id)
          .maybeSingle();

        if (profileError) throw profileError;

        if (!active) return;

        // The database flag is the only authority for completion.
        // Google metadata containing a name or username is not
        // sufficient to bypass this screen.
        if (existingProfile?.profile_completed === true) {
          // If a referral code was carried through Google OAuth,
          // attempt attribution before leaving this page.
          if (code) {
            const { error: referralError } =
              await supabase.rpc(
                "moscat_attach_referral",
                {
                  p_referral_code: code,
                }
              );

            if (referralError) {
              throw new Error(
                "Your profile is complete, but your referral could not be linked yet. Please try again."
              );
            }

            clearReferralCode();
          }

          startCustomerSession();

          navigate("/dashboard", {
            replace: true,
            state: { welcome: false },
          });

          return;
        }

        setForm({
          full_name:
            existingProfile?.full_name ||
            metadataName,
          username:
            existingProfile?.username ||
            metadataUsername,
          promo_code: meta.promo_code || "",
        });
      } catch (error) {
        if (active) {
          setMessage(
            error.message || "Could not load your account."
          );
        }
      } finally {
        if (active) setLoaded(true);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [navigate]);

  async function checkPromo() {
    const code = form.promo_code
      .trim()
      .toUpperCase();

    if (!code) {
      setPromoState("");
      return true;
    }

    setPromoState("checking");

    try {
      const { data, error } =
        await supabase.functions.invoke(
          "validate-promo-code",
          {
            body: { code },
          }
        );

      if (error) throw error;

      const valid =
        data?.valid === true ||
        data?.is_valid === true ||
        data?.result?.is_valid === true;

      setPromoState(valid ? "valid" : "invalid");

      return valid;
    } catch {
      setPromoState("invalid");
      return false;
    }
  }

  async function submit(e) {
    e.preventDefault();

    if (!user) return;

    setBusy(true);
    setMessage("");

    try {
      const full_name = form.full_name.trim();

      const username = form.username
        .trim()
        .toLowerCase();

      const promo_code = form.promo_code
        .trim()
        .toUpperCase();

      if (full_name.length < 3) {
        throw new Error("Enter your full name.");
      }

      if (!/^[a-z0-9_]{3,30}$/.test(username)) {
        throw new Error(
          "Username must be 3–30 characters using letters, numbers or underscores."
        );
      }

      if (promo_code && !(await checkPromo())) {
        throw new Error(
          "This promo code is invalid or inactive."
        );
      }

      // Keep the referral code available through profile saving
      // and OAuth/session transitions.
      const activeReferralCode =
        referralCode || getReferralCode();

      if (activeReferralCode) {
        sessionStorage.setItem(
          REFERRAL_KEY,
          activeReferralCode
        );

        localStorage.setItem(
          REFERRAL_KEY,
          activeReferralCode
        );
      }

      // Update authentication metadata.
      const { error: metaError } =
        await supabase.auth.updateUser({
          data: {
            full_name,
            username,
            promo_code,
            ...(activeReferralCode
              ? { referral_code: activeReferralCode }
              : {}),
          },
        });

      if (metaError) throw metaError;

      // Save the profile and mark it complete only after
      // the user has submitted valid details.
      const { error: profileError } =
        await supabase.from("profiles").upsert(
          {
            id: user.id,
            full_name,
            username,
            email: user.email,
            profile_completed: true,
          },
          {
            onConflict: "id",
          }
        );

      if (profileError) throw profileError;

      // Attach the referral to this authenticated user.
      if (activeReferralCode) {
        const { error: referralError } =
          await supabase.rpc(
            "moscat_attach_referral",
            {
              p_referral_code: activeReferralCode,
            }
          );

        if (referralError) {
          // Keep the referral code so attribution can be retried.
          throw new Error(
            "Your profile was saved, but the referral could not be linked. Please contact support before continuing."
          );
        }

        clearReferralCode();
      }

      startCustomerSession();

      navigate("/dashboard", {
        replace: true,
        state: { welcome: true },
      });
    } catch (error) {
      setMessage(
        error.message || "Unable to save your profile."
      );
    } finally {
      setBusy(false);
    }
  }

  if (!loaded) {
    return (
      <main className="mos-auth">
        <div className="mos-auth-card">
          Loading your account…
        </div>
      </main>
    );
  }

  return (
    <main className="mos-auth">
      <MoscatLogo />

      <section className="mos-auth-card">
        <div className="mos-auth-welcome">
          <MoscatAvatar
            name={
              form.full_name ||
              user?.email ||
              "MOSCAT User"
            }
            size={104}
          />

          <div>
            <small>MOSCAT ACCOUNT</small>
            <h1>Complete Your Profile</h1>
          </div>
        </div>

        <p className="auth-intro">
          Welcome to MOSCAT. Complete your profile to
          continue using our services.
        </p>

        <form onSubmit={submit}>
          <label>
            FULL NAME

            <input
              value={form.full_name}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  full_name: e.target.value,
                }))
              }
              placeholder="Your full name"
              required
            />
          </label>

          <label>
            USERNAME

            <input
              value={form.username}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  username: e.target.value.toLowerCase(),
                }))
              }
              placeholder="Choose your username"
              required
            />
          </label>

          <label>
            PROMO CODE (OPTIONAL)

            <div className="promo-input-wrap">
              <input
                value={form.promo_code}
                onChange={(e) => {
                  setForm((p) => ({
                    ...p,
                    promo_code:
                      e.target.value.toUpperCase(),
                  }));

                  setPromoState("");
                }}
                onBlur={() =>
                  form.promo_code.trim() && checkPromo()
                }
                placeholder="Enter promo code"
              />

              {promoState === "valid" && (
                <b className="promo-valid">
                  ✓ Active
                </b>
              )}

              {promoState === "invalid" && (
                <b className="promo-invalid">
                  Invalid
                </b>
              )}

              {promoState === "checking" && (
                <b className="promo-checking">
                  Checking…
                </b>
              )}
            </div>
          </label>

          <button
            className="mos-primary-btn"
            disabled={busy || !user}
          >
            {busy
              ? "Saving your profile…"
              : "Continue to Dashboard →"}
          </button>
        </form>

        {message && (
          <p className="mos-message" role="status">
            {message}
          </p>
        )}

        <p
          className="auth-intro"
          style={{
            marginTop: 16,
            fontSize: 11,
          }}
        >
          Your MOSCAT avatar will be used across the app.
          Your Google photo will only be available in Settings.
        </p>
      </section>
    </main>
  );
}
