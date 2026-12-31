
import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  LockKeyhole,
  KeyRound,
  ShieldCheck,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";

const styles = `
.login-settings{color:#f5efff;padding-bottom:25px}
.ls-intro{padding:19px;border:1px solid #39264b;border-radius:18px;background:linear-gradient(135deg,#241433,#120b1c);margin-bottom:17px}
.ls-intro-icon{width:47px;height:47px;border-radius:14px;background:#42275d;color:#d9b9ff;display:grid;place-items:center;margin-bottom:12px}
.ls-intro h2{font-size:19px;margin:0 0 7px}
.ls-intro p{font-size:12px;line-height:1.65;color:#bcaecb;margin:0}
.ls-card{background:#150f1e;border:1px solid #30213e;border-radius:17px;padding:17px;margin:14px 0}
.ls-card-head{display:flex;align-items:center;gap:11px;margin-bottom:14px}
.ls-card-icon{width:40px;height:40px;border-radius:12px;background:#30203e;color:#c99aff;display:grid;place-items:center;flex-shrink:0}
.ls-card-head h3{font-size:14px;margin:0 0 4px}
.ls-card-head p{font-size:11px;color:#a99ab8;margin:0}
.ls-field{display:block;margin:13px 0}
.ls-field>span{display:block;font-size:12px;color:#cbbdd9;margin-bottom:7px}
.ls-password-wrap{position:relative}
.ls-password-wrap input,.ls-field>input{width:100%;box-sizing:border-box;background:#0d0913;border:1px solid #3a2a49;border-radius:11px;color:white;padding:13px;font-size:13px;outline:none}
.ls-password-wrap input{padding-right:46px}
.ls-password-wrap input:focus,.ls-field>input:focus{border-color:#a66cff}
.ls-password-wrap button{position:absolute;right:8px;top:50%;transform:translateY(-50%);border:0;background:transparent;color:#b9a6ca;padding:7px;cursor:pointer}
.ls-primary{width:100%;border:0;border-radius:12px;padding:14px;background:linear-gradient(100deg,#8d48df,#b15cff);color:white;font-size:13px;font-weight:800;cursor:pointer;margin-top:8px}
.ls-primary:disabled{opacity:.55;cursor:not-allowed}
.ls-secondary{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:14px;border:1px solid #49335b;border-radius:12px;background:#21152d;color:#e9dcf8;text-decoration:none;font-size:12px;font-weight:700}
.ls-secondary svg{color:#b98aff;flex-shrink:0}
.ls-notice{display:flex;gap:9px;align-items:flex-start;padding:12px;border-radius:11px;margin:13px 0;font-size:12px;line-height:1.55;background:#21152d;border:1px solid #62427e;color:#e4d4f3}
.ls-notice.success{background:#132018;border-color:#315a3d;color:#c9f5d0}
.ls-muted{font-size:11px;line-height:1.65;color:#9f91ad;margin-top:12px}
.ls-disabled{opacity:.7}
.ls-disabled .ls-card-icon{background:#24202a;color:#a89eaf}
@media(max-width:420px){.ls-card{padding:14px}}
`;

export default function LoginSettings() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [success, setSuccess] = useState(false);

  async function changePassword(event) {
    event.preventDefault();
    setNotice("");
    setSuccess(false);

    if (password.length < 8) {
      setNotice("Your new password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setNotice("The password confirmation does not match.");
      return;
    }

    setSaving(true);

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;
      if (!userData?.user) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const { error } = await supabase.auth.updateUser({
        password
      });

      if (error) throw error;

      setPassword("");
      setConfirmPassword("");
      setSuccess(true);
      setNotice("Your account password has been updated successfully.");
    } catch (error) {
      setNotice(error.message || "Password update failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <InnerPage
      title="Login Settings"
      desc="Manage your MOSCAT sign-in and account recovery."
    >
      <style>{styles}</style>

      <div className="login-settings">
        <section className="ls-intro">
          <div className="ls-intro-icon">
            <ShieldCheck size={25} />
          </div>
          <h2>Protect your MOSCAT account</h2>
          <p>
            Keep your login credentials private. Use a strong password
            and update it whenever you believe your account may be at risk.
          </p>
        </section>

        <section className="ls-card">
          <div className="ls-card-head">
            <span className="ls-card-icon">
              <KeyRound size={21} />
            </span>
            <div>
              <h3>Change password</h3>
              <p>Set a new password for your account.</p>
            </div>
          </div>

          <form onSubmit={changePassword}>
            <label className="ls-field">
              <span>New password</span>
              <div className="ls-password-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(value => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword
                    ? <EyeOff size={18} />
                    : <Eye size={18} />
                  }
                </button>
              </div>
            </label>

            <label className="ls-field">
              <span>Confirm new password</span>
              <div className="ls-password-wrap">
                <input
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(value => !value)}
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                >
                  {showConfirm
                    ? <EyeOff size={18} />
                    : <Eye size={18} />
                  }
                </button>
              </div>
            </label>

            <p className="ls-muted">
              Use at least 8 characters. A combination of letters,
              numbers and symbols is recommended.
            </p>

            <button
              className="ls-primary"
              type="submit"
              disabled={saving || !password || !confirmPassword}
            >
              {saving ? "Updating password…" : "Update password"}
            </button>
          </form>
        </section>

        <section className="ls-card">
          <div className="ls-card-head">
            <span className="ls-card-icon">
              <LockKeyhole size={21} />
            </span>
            <div>
              <h3>Forgot password?</h3>
              <p>Recover access if you cannot sign in.</p>
            </div>
          </div>

          <Link to="/forgot-password" className="ls-secondary">
            <span>Open password recovery</span>
            <ArrowRight size={17} />
          </Link>
          <p className="ls-muted">
            MOSCAT will use its existing password recovery process
            to help verify your account and reset your password.
          </p>
        </section>

        <section className="ls-card ls-disabled">
          <div className="ls-card-head">
            <span className="ls-card-icon">
              <ShieldCheck size={21} />
            </span>
            <div>
              <h3>Security questions</h3>
              <p>Additional account recovery verification.</p>
            </div>
          </div>

          <div className="ls-notice">
            <AlertCircle size={18} />
            <span>
              Security questions are not enabled yet. This feature
              requires a secure server-side verification system before
              questions and answers can safely be registered.
            </span>
          </div>

          <p className="ls-muted">
            For your protection, MOSCAT will not save security answers
            in browser storage, public profile fields or unprotected
            account metadata.
          </p>
        </section>

        {notice && (
          <div className={"ls-notice" + (success ? " success" : "")} role="status">
            {success
              ? <CheckCircle2 size={18} />
              : <AlertCircle size={18} />
            }
            <span>{notice}</span>
          </div>
        )}
      </div>
    </InnerPage>
  );
}
