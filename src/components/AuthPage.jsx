import React, { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { startCustomerSession, isMobileBuild } from "../lib/mobileSession";
import {
  Eye,
  EyeOff,
  Lock,
  Fingerprint,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { MoscatLogo, MoscatAvatar } from "./MoscatBrand";
import "./AuthPage.css";
import "./AuthExperience.css";

const CUSTOMER_EXPIRY_KEY = "moscat_customer_expires_at";
const CUSTOMER_SESSION_DURATION = 20 * 60 * 1000;

const rules = [
  ["length", (p) => p.length >= 8, "At least 8 characters"],
  ["number", (p) => /[0-9]/.test(p), "One number"],
  ["lower", (p) => /[a-z]/.test(p), "One lowercase letter"],
  ["upper", (p) => /[A-Z]/.test(p), "One uppercase letter"],
];

function startCustomerSession() {
  localStorage.setItem(
    CUSTOMER_EXPIRY_KEY,
    String(Date.now() + CUSTOMER_SESSION_DURATION)
  );

}

export default function AuthPage({ type = "login" }) {
  const nav = useNavigate();
  const location = useLocation();

  const register = type === "register";
  const forgot = type === "forgot";

  const [step, setStep] = useState("form");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [show, setShow] = useState(false);
  const [promo, setPromo] = useState("");
  const [promoState, setPromoState] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    username: "",
    email: "",
    password: "",
    confirm: "",
    token: "",
  });

  const email = form.email.trim().toLowerCase();
  const password = form.password;

  const validPassword =
    rules.every(([, fn]) => fn(password)) &&
    password === form.confirm;

  const verifying = step.startsWith("verify");

  // Restore an existing customer browser session.
  // Admin authentication uses a separate Supabase client.
  useEffect(() => {
    if (type !== "login") return;

    let active = true;

    async function restoreCustomerSession() {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;

        const session = data?.session;

        if (!session?.user) {
          localStorage.removeItem(CUSTOMER_EXPIRY_KEY);
          return;
        }

        const expiry = Number(
          localStorage.getItem(CUSTOMER_EXPIRY_KEY) || 0
        );

        if (!isMobileBuild && (!expiry || Date.now() >= expiry)) {
          localStorage.removeItem(CUSTOMER_EXPIRY_KEY);
          await supabase.auth.signOut();
          return;
        }

        const { data: userData, error: userError } =
          await supabase.auth.getUser(session.access_token);

        if (userError) throw userError;

        if (
          !userData?.user ||
          userData.user.app_metadata?.role === "admin"
        ) {
          localStorage.removeItem(CUSTOMER_EXPIRY_KEY);
          await supabase.auth.signOut();
          return;
        }

        if (active) {
          nav("/dashboard", {
            replace: true,
            state: { welcome: false },
          });
        }
      } catch (error) {
        console.error("Customer session restore failed:", error);
      }
    }

    restoreCustomerSession();

    return () => {
      active = false;
    };
  }, [type, nav]);

  const change = (e) =>
    setForm((p) => ({
      ...p,
      [e.target.name]: e.target.value,
    }));

  async function validatePromo() {
    if (!promo.trim()) {
      setPromoState("");
      return true;
    }

    setPromoState("checking");

    try {
      const { data, error } = await supabase.functions.invoke(
        "validate-promo-code",
        {
          body: {
            code: promo.trim().toUpperCase(),
          },
        }
      );

      const valid =
        !error &&
        (data?.valid === true ||
          data?.is_valid === true ||
          data?.result?.is_valid === true);

      setPromoState(valid ? "valid" : "invalid");

      return valid;
    } catch {
      setPromoState("invalid");
      return false;
    }
  }

  async function submit(e) {
    e.preventDefault();

    setBusy(true);
    setMessage("");

    try {
      if (register) {
        if (form.fullName.trim().length < 3) {
          throw Error("Enter your full name.");
        }

        if (
          !/^[a-z0-9_]{3,30}$/i.test(form.username.trim())
        ) {
          throw Error(
            "Username must be 3–30 characters using letters, numbers or underscores."
          );
        }

        if (!validPassword) {
          throw Error(
            "Complete the password checks and confirm your password."
          );
        }

        if (promo.trim() && !(await validatePromo())) {
          throw Error("The promo code is invalid or inactive.");
        }

        const referralCode =
          new URLSearchParams(window.location.search)
            .get("ref")
            ?.trim()
            .toUpperCase() || "";

        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: form.fullName.trim(),
              username: form.username.trim().toLowerCase(),
              promo_code: promo.trim().toUpperCase(),
              referral_code: referralCode,
            },
            emailRedirectTo:
              window.location.origin + "/login",
          },
        });

        if (error) throw error;

        setStep("verify-register");
        setMessage(
          "Enter the verification code sent to your email."
        );
      } else if (forgot) {
        const { error } =
          await supabase.auth.resetPasswordForEmail(email, {
            redirectTo:
              window.location.origin +
              "/login?mode=recovery",
          });

        if (error) throw error;

        setStep("verify-recovery");
        setMessage(
          "Enter the recovery code sent to your email."
        );
      } else {
        const { data, error } =
          await supabase.auth.signInWithPassword({
            email,
            password,
          });

        if (error) throw error;

        if (data.user?.app_metadata?.role === "admin") {
          await supabase.auth.signOut();

          throw Error(
            "Use the administrator login page to access the admin dashboard."
          );
        }

        startCustomerSession();

        nav(
          location.state?.from || "/dashboard",
          {
            replace: true,
            state: { welcome: true },
          }
        );
      }
    } catch (err) {
      setMessage(err.message || "Unable to continue.");
    } finally {
      setBusy(false);
    }
  }

  async function verify(e) {
    e.preventDefault();

    setBusy(true);
    setMessage("");

    try {
      const token = form.token
        .replace(/\D/g, "")
        .slice(0, 6);

      if (token.length !== 6) {
        throw Error("Enter the complete 6-digit code.");
      }

      const recovery = step === "verify-recovery";

      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: recovery ? "recovery" : "signup",
      });

      if (error) throw error;

      if (recovery) {
        setStep("new-password");

        setForm((p) => ({
          ...p,
          token: "",
          password: "",
          confirm: "",
        }));
      } else {
        if (
          data.user?.app_metadata?.role === "admin"
        ) {
          await supabase.auth.signOut();
          throw Error(
            "Administrator accounts must use administrator login."
          );
        }

        startCustomerSession();

        nav("/dashboard", {
          replace: true,
          state: { welcome: true },
        });
      }
    } catch (err) {
      setMessage(
        err.message || "Code verification failed."
      );
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    setMessage("");

    try {
      const result =
        step === "verify-recovery"
          ? await supabase.auth.resetPasswordForEmail(email, {
              redirectTo:
                window.location.origin +
                "/login?mode=recovery",
            })
          : await supabase.auth.resend({
              type: "signup",
              email,
            });

      if (result.error) throw result.error;

      setMessage("A new code has been requested.");
    } catch (err) {
      setMessage(
        err.message || "Unable to resend code."
      );
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    setMessage("");

    try {
      const ref =
        new URLSearchParams(window.location.search)
          .get("ref")
          ?.trim()
          .toUpperCase() || "";

      if (ref) {
        sessionStorage.setItem(
          "moscat_pending_referral_code",
          ref
        );
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo:
            window.location.origin + "/complete-profile",
          queryParams: {
            prompt: "select_account",
          },
        },
      });

      if (error) throw error;
    } catch (err) {
      setMessage(err.message || "Google sign-in failed.");
      setBusy(false);
    }
  }

  async function biometric() {
    setBusy(true);
    setMessage("");

    try {
      if (!supabase.auth.signInWithPasskey) {
        throw Error(
          "Biometric sign-in is not available."
        );
      }

      const { error } =
        await supabase.auth.signInWithPasskey();

      if (error) throw error;

      const { data } = await supabase.auth.getUser();

      if (
        data.user?.app_metadata?.role === "admin"
      ) {
        await supabase.auth.signOut();

        throw Error(
          "Use administrator login for this account."
        );
      }

      startCustomerSession();

      nav("/dashboard", {
        replace: true,
        state: { welcome: true },
      });
    } catch (err) {
      setMessage(
        err.message || "Biometric sign-in failed."
      );
    } finally {
      setBusy(false);
    }
  }

  async function savePassword(e) {
    e.preventDefault();

    setBusy(true);
    setMessage("");

    try {
      if (!validPassword) {
        throw Error("Complete the password checks.");
      }

      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) throw error;

      await supabase.auth.signOut();

      localStorage.removeItem(CUSTOMER_EXPIRY_KEY);

      nav("/login", { replace: true });
    } catch (err) {
      setMessage(
        err.message || "Password update failed."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mos-auth">
      <MoscatLogo />

      <section className="mos-auth-card">
        <div className="mos-auth-welcome">
          <MoscatAvatar
            name={form.fullName || email || "MOSCAT User"}
            size={96}
          />

          <div>
            <small>
              {register
                ? "JOIN MOSCAT"
                : forgot
                  ? "ACCOUNT RECOVERY"
                  : verifying
                    ? "EMAIL VERIFICATION"
                    : "YOUR MOSCAT ACCOUNT"}
            </small>

            <h1>
              {verifying
                ? "Verify Your Email"
                : step === "new-password"
                  ? "Reset Your Password"
                  : register
                    ? "Create Your Account"
                    : forgot
                      ? "Reset Password"
                      : "Welcome Back"}
            </h1>
          </div>
        </div>

        <p className="auth-intro">
          {verifying
            ? `Enter the verification code sent to ${email}.`
            : step === "new-password"
              ? "Create a new password for your account."
              : register
                ? "Join MOSCAT and unlock our services."
                : forgot
                  ? "We will send a recovery code to your email."
                  : "Sign in to your MOSCAT account."}
        </p>

        {step === "form" && (
          <form onSubmit={submit}>
            {register && (
              <>
                <label>
                  FULL NAME
                  <input
                    name="fullName"
                    value={form.fullName}
                    onChange={change}
                    placeholder="Your full name"
                    autoComplete="name"
                    required
                  />
                </label>

                <label>
                  USERNAME
                  <input
                    name="username"
                    value={form.username}
                    onChange={change}
                    placeholder="Choose your username"
                    required
                  />
                </label>
              </>
            )}

            <label>
              EMAIL ADDRESS
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={change}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </label>

            {!forgot && (
              <label>
                <span className="auth-label-row">
                  PASSWORD{" "}
                  {!register && (
                    <Link to="/forgot-password">
                      FORGOT?
                    </Link>
                  )}
                </span>

                <div className="mos-password">
                  <Lock size={18} />

                  <input
                    name="password"
                    value={password}
                    onChange={change}
                    type={show ? "text" : "password"}
                    autoComplete={
                      register
                        ? "new-password"
                        : "current-password"
                    }
                    placeholder="Password"
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                  >
                    {show ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </label>
            )}

            {register && (
              <>
                <label>
                  CONFIRM PASSWORD

                  <div className="mos-password">
                    <Lock size={18} />

                    <input
                      name="confirm"
                      value={form.confirm}
                      onChange={change}
                      type={show ? "text" : "password"}
                      placeholder="Confirm password"
                      required
                    />
                  </div>
                </label>

                <div className="mos-password-checks">
                  {rules.map(([id, fn, label]) => (
                    <span
                      key={id}
                      className={fn(password) ? "passed" : ""}
                    >
                      <CheckCircle2 size={14} />
                      {label}
                    </span>
                  ))}
                </div>

                <label>
                  PROMO CODE <small>(OPTIONAL)</small>

                  <div className="promo-input-wrap">
                    <input
                      value={promo}
                      onChange={(e) => {
                        setPromo(
                          e.target.value.toUpperCase()
                        );
                        setPromoState("");
                      }}
                      onBlur={() =>
                        promo.trim() && validatePromo()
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
              </>
            )}

            <button
              className="mos-primary-btn"
              disabled={busy}
            >
              {busy
                ? "Please wait…"
                : register
                  ? "Create Account"
                  : forgot
                    ? "Send Reset Code"
                    : "Sign In"}

              <ArrowRight size={18} />
            </button>

            {!forgot && (
              <>
                <div className="auth-divider">
                  <span>OR CONTINUE WITH</span>
                </div>

                <button
                  type="button"
                  className="auth-google-btn"
                  onClick={google}
                  disabled={busy}
                >
                  <b className="google-g">G</b>
                  Continue with Google
                </button>
              </>
            )}

            {!register && !forgot && (
              <button
                type="button"
                className="auth-biometric-btn"
                onClick={biometric}
                disabled={busy}
              >
                <Fingerprint size={21} />
                Sign in with Biometrics
              </button>
            )}
          </form>
        )}

        {verifying && (
          <form onSubmit={verify}>
            <label>
              6-DIGIT VERIFICATION CODE

              <input
                className="otp-code-input"
                value={form.token}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    token: e.target.value
                      .replace(/\D/g, "")
                      .slice(0, 6),
                  }))
                }
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                required
              />
            </label>

            <button
              className="mos-primary-btn"
              disabled={busy}
            >
              {busy ? "Verifying…" : "Verify Code"}
              <ArrowRight size={18} />
            </button>

            <button
              type="button"
              className="auth-text-btn"
              onClick={resend}
              disabled={busy}
            >
              Resend code
            </button>
          </form>
        )}

        {step === "new-password" && (
          <form onSubmit={savePassword}>
            <label>
              NEW PASSWORD
              <input
                name="password"
                type={show ? "text" : "password"}
                value={password}
                onChange={change}
                required
              />
            </label>

            <label>
              CONFIRM PASSWORD
              <input
                name="confirm"
                type={show ? "text" : "password"}
                value={form.confirm}
                onChange={change}
                required
              />
            </label>

            <button
              className="mos-primary-btn"
              disabled={busy}
            >
              {busy ? "Updating…" : "Update Password"}
            </button>
          </form>
        )}

        {message && (
          <p className="mos-message" role="status">
            {message}
          </p>
        )}

        {step === "form" && (
          <div className="mos-auth-links">
            {register ? (
              <span>
                Already have an account?{" "}
                <Link to="/login">Sign in</Link>
              </span>
            ) : (
              <span>
                Don't have an account?{" "}
                <Link to="/register">Sign up</Link>
              </span>
            )}
          </div>
        )}

        <Link to="/" className="mos-back">
          ← Back to MOSCAT
        </Link>
      </section>
    </main>
  );
}
