import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { adminSupabase as supabase } from "../lib/adminSupabase";

import {
  ShieldCheck,
  ArrowRight,
  Lock,
  Mail,
} from "lucide-react";
import {
  MoscatLogo,
  MoscatAvatar,
} from "../components/MoscatBrand";
import "../components/AuthPage.css";
import "../components/AuthExperience.css";

const ADMIN_EMAIL = "developer.mosco.dev@gmail.com";

const EXPIRY_KEY = "moscat_admin_expires_at";
const ADMIN_SESSION_DURATION = 30 * 60 * 1000;

export default function AdminLogin() {
  const navigate = useNavigate();

  const [email] = useState(ADMIN_EMAIL);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");

  const [step, setStep] = useState("password");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const [activeSession, setActiveSession] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function checkAdminSession() {
      try {
        const { data, error } =
          await adminSupabase.auth.getSession();

        if (error) throw error;

        const session = data?.session;
        const expiry = Number(
          localStorage.getItem(EXPIRY_KEY) || 0
        );

        const user = session?.user;

        const isAdmin =
          user?.email?.toLowerCase() === ADMIN_EMAIL &&
          user?.app_metadata?.role === "admin";

        const isValid =
          Boolean(session) &&
          isAdmin &&
          expiry > Date.now();

        if (isValid) {
          if (mounted) {
            setActiveSession(true);
            setMessage(
              "Your administrator session is active. Enter your password to continue without another verification code."
            );
          }

          return;
        }

        // Remove expired or invalid administrator authentication.
        localStorage.removeItem(EXPIRY_KEY);

        if (session) {
          await adminSupabase.auth.signOut();
        }

        if (mounted) {
          setActiveSession(false);
          setMessage("");
        }
      } catch (error) {
        if (mounted) {
          setActiveSession(false);
          setMessage(
            error?.message ||
              "Could not check administrator session."
          );
        }
      }
    }

    checkAdminSession();

    return () => {
      mounted = false;
    };
  }, []);

  function checkAdministrator(user) {
    return (
      user?.email?.toLowerCase() === ADMIN_EMAIL &&
      user?.app_metadata?.role === "admin"
    );
  }

  async function handlePasswordLogin(event) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setMessage("");

    try {
      if (!password.trim()) {
        throw new Error("Enter your administrator password.");
      }

      const { data, error } =
        await adminSupabase.auth.signInWithPassword({
          email: ADMIN_EMAIL,
          password,
        });

      if (error) throw error;

      const user = data?.user;

      if (!checkAdministrator(user)) {
        await adminSupabase.auth.signOut();
        localStorage.removeItem(EXPIRY_KEY);

        throw new Error(
          "This account does not have administrator permissions."
        );
      }

      const expiry = Number(
        localStorage.getItem(EXPIRY_KEY) || 0
      );

      const sessionIsStillValid =
        activeSession && expiry > Date.now();

      // A valid 30-minute administrator session requires
      // the password, but does not require another OTP.
      if (sessionIsStillValid) {
        navigate("/admin", { replace: true });
        return;
      }

      // No valid administrator session: require OTP.
      localStorage.removeItem(EXPIRY_KEY);

      const { error: otpError } =
        await adminSupabase.auth.signInWithOtp({
          email: ADMIN_EMAIL,
          options: {
            shouldCreateUser: false,
          },
        });

      if (otpError) throw otpError;

      setStep("code");
      setMessage(
        "Your password was accepted. An eight-digit verification code has been requested. Check your administrator email."
      );
    } catch (error) {
      setMessage(
        error?.message ||
          "Administrator login failed. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyCode(event) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setMessage("");

    try {
      const cleanCode = code.trim();

      if (!/^\d{8}$/.test(cleanCode)) {
        throw new Error(
          "Enter the complete eight-digit verification code."
        );
      }

      const { data, error } =
        await adminSupabase.auth.verifyOtp({
          email: ADMIN_EMAIL,
          token: cleanCode,
          type: "email",
        });

      if (error) throw error;

      const user = data?.user;

      if (!checkAdministrator(user)) {
        await adminSupabase.auth.signOut();
        localStorage.removeItem(EXPIRY_KEY);

        throw new Error(
          "This account does not have administrator permissions."
        );
      }

      // Start the 30-minute administrator browser session
      // only after successful password and OTP verification.
      localStorage.setItem(
        EXPIRY_KEY,
        String(Date.now() + ADMIN_SESSION_DURATION)
      );

      navigate("/admin", { replace: true });
    } catch (error) {
      setMessage(
        error?.message ||
          "Verification failed. Check the code and try again."
      );
    } finally {
      setBusy(false);
    }
  }

  async function resendCode() {
    if (busy) return;

    setBusy(true);
    setMessage("");

    try {
      const { error } =
        await adminSupabase.auth.signInWithOtp({
          email: ADMIN_EMAIL,
          options: {
            shouldCreateUser: false,
          },
        });

      if (error) throw error;

      setCode("");
      setMessage(
        "A new eight-digit verification code has been requested."
      );
    } catch (error) {
      setMessage(
        error?.message ||
          "Could not resend the verification code."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mos-auth">
      <MoscatLogo admin />

      <section className="mos-auth-card">
        <div className="mos-auth-welcome">
          <MoscatAvatar
            name="MOSCAT Administrator"
            admin
            size={112}
          />

          <div>
            <small>RESTRICTED ACCESS</small>
            <h1>Administrator Login</h1>
          </div>
        </div>

        <p className="auth-intro">
          Secure access for authorised MOSCAT administrators.
        </p>

        {step === "password" ? (
          <form onSubmit={handlePasswordLogin}>
            <label>
              ADMIN EMAIL

              <div className="mos-password">
                <Mail size={18} />

                <input
                  type="email"
                  value={email}
                  readOnly
                  autoComplete="username"
                  required
                />
              </div>
            </label>

            <label>
              ADMIN PASSWORD

              <div className="mos-password">
                <Lock size={18} />

                <input
                  type="password"
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  placeholder="Enter administrator password"
                  autoComplete="current-password"
                  required
                />
              </div>
            </label>

            <button
              type="submit"
              className="mos-primary-btn"
              disabled={busy || !password.trim()}
            >
              {busy
                ? "Checking..."
                : activeSession
                  ? "Enter Admin Dashboard"
                  : "Continue to Verification"}

              <ArrowRight size={18} />
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode}>
            <label>
              8-DIGIT VERIFICATION CODE

              <div className="mos-password">
                <Lock size={18} />

                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={8}
                  placeholder="Enter 8-digit code"
                  value={code}
                  onChange={(event) =>
                    setCode(
                      event.target.value
                        .replace(/\D/g, "")
                        .slice(0, 8)
                    )
                  }
                  required
                />
              </div>
            </label>

            <button
              type="submit"
              className="mos-primary-btn"
              disabled={busy || code.length !== 8}
            >
              {busy
                ? "Verifying..."
                : "Verify & Enter Admin Panel"}

              <ShieldCheck size={18} />
            </button>

            <button
              type="button"
              className="auth-text-btn"
              disabled={busy}
              onClick={resendCode}
            >
              Resend code
            </button>

            <button
              type="button"
              className="auth-text-btn"
              disabled={busy}
              onClick={() => {
                setStep("password");
                setCode("");
                setPassword("");
                setMessage("");
              }}
            >
              Back to password
            </button>
          </form>
        )}

        {message && (
          <p className="mos-message" role="status">
            {message}
          </p>
        )}

        <Link to="/login" className="mos-back">
          ← Customer login
        </Link>
      </section>
    </main>
  );
}
