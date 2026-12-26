import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import {
  MoscatLogo,
  MoscatAvatar,
} from "../components/MoscatBrand";
import "../components/AuthPage.css";
import "../components/AuthExperience.css";

const CUSTOMER_EXPIRY_KEY =
  "moscat_customer_expires_at";

const CUSTOMER_SESSION_DURATION =
  20 * 60 * 1000;

function startCustomerSession() {
  localStorage.setItem(
    CUSTOMER_EXPIRY_KEY,
    String(Date.now() + CUSTOMER_SESSION_DURATION)
  );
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

        if (
          currentUser.app_metadata?.role === "admin"
        ) {
          await supabase.auth.signOut();

          navigate("/login", { replace: true });
          return;
        }

        setUser(currentUser);

        const urlCode =
          new URLSearchParams(window.location.search)
            .get("ref")
            ?.trim()
            .toUpperCase() || "";

        const storedCode =
          sessionStorage.getItem(
            "moscat_pending_referral_code"
          ) || "";

        const meta = currentUser.user_metadata || {};

        const code = (
          urlCode ||
          storedCode ||
          meta.referral_code ||
          ""
        )
          .trim()
          .toUpperCase();

        setReferralCode(code);

        const metadataName =
          meta.full_name || meta.name || "";

        const metadataUsername =
          meta.username || "";

        // Look up the existing profile before showing the form.
        // Existing Google users with a completed profile go
        // directly to the dashboard.
        let existingProfile = null;

        const { data: profile, error: profileError } =
          await supabase
            .from("profiles")
            .select(
              "id,full_name,username,profile_completed"
            )
            .eq("id", currentUser.id)
            .maybeSingle();

        if (!profileError) {
          existingProfile = profile;
        }

        if (!active) return;

        const savedName =
          existingProfile?.full_name ||
          metadataName;

        const savedUsername =
          existingProfile?.username ||
          metadataUsername;

        const profileIsComplete =
          existingProfile?.profile_completed === true ||
          Boolean(
            savedName?.trim() &&
            savedUsername?.trim()
          );

        if (profileIsComplete) {
          startCustomerSession();

          sessionStorage.removeItem(
            "moscat_pending_referral_code"
          );

          navigate("/dashboard", {
            replace: true,
            state: { welcome: false },
          });

          return;
        }

        setForm({
          full_name: savedName,
          username: savedUsername,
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
        throw Error("Enter your full name.");
      }

      if (!/^[a-z0-9_]{3,30}$/.test(username)) {
        throw Error(
          "Username must be 3–30 characters using letters, numbers or underscores."
        );
      }

      if (promo_code && !(await checkPromo())) {
        throw Error(
          "This promo code is invalid or inactive."
        );
      }

      // Save profile details to authentication metadata.
      const { error: metaError } =
        await supabase.auth.updateUser({
          data: {
            full_name,
            username,
            promo_code,
            ...(referralCode
              ? { referral_code: referralCode }
              : {}),
          },
        });

      if (metaError) throw metaError;

      // Save the customer's profile.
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

      if (referralCode) {
        const { error: refError } =
          await supabase.rpc(
            "moscat_attach_referral",
            {
              p_referral_code: referralCode,
            }
          );

        if (refError) throw refError;

        sessionStorage.removeItem(
          "moscat_pending_referral_code"
        );
      }

      // Start the 20-minute customer session only after
      // the profile has been saved successfully.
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
