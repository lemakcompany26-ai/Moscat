
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  UserRound,
  Mail,
  Fingerprint,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Trash2,
  Loader2
} from "lucide-react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";

const styles = `
.mps{color:#f5efff;padding-bottom:30px}
.mps *{box-sizing:border-box}
.mps-hero{padding:20px;border:1px solid #39264b;border-radius:19px;background:linear-gradient(135deg,#251437,#100a19);margin-bottom:16px}
.mps-avatar{width:62px;height:62px;border-radius:20px;background:linear-gradient(135deg,#9d5be8,#542b86);display:grid;place-items:center;color:white;font-size:25px;font-weight:900;margin-bottom:13px}
.mps-hero h2{font-size:19px;margin:0 0 6px}
.mps-hero p{font-size:12px;line-height:1.6;color:#bbaacb;margin:0}
.mps-card{padding:17px;background:#160f20;border:1px solid #352441;border-radius:17px;margin:14px 0}
.mps-card-head{display:flex;align-items:center;gap:11px;margin-bottom:15px}
.mps-icon{width:41px;height:41px;border-radius:13px;background:#30203f;color:#c99aff;display:grid;place-items:center;flex-shrink:0}
.mps-card-head h3{font-size:14px;margin:0 0 4px}
.mps-card-head p{font-size:11px;color:#a99ab8;margin:0;line-height:1.5}
.mps-field{display:block;margin:14px 0}
.mps-field span{display:block;color:#cbbdd9;font-size:11px;font-weight:700;margin-bottom:7px}
.mps-field input{width:100%;padding:13px;border:1px solid #3a2a49;border-radius:11px;background:#0d0913;color:#fff;font-size:13px;outline:none}
.mps-field input:focus{border-color:#a66cff}
.mps-field input:disabled{opacity:.65}
.mps-primary{width:100%;padding:14px;border:0;border-radius:12px;background:linear-gradient(100deg,#8d48df,#b15cff);color:white;font-size:13px;font-weight:800;cursor:pointer;margin-top:8px}
.mps-primary:disabled{opacity:.5;cursor:not-allowed}
.mps-passkey-row{display:flex;align-items:center;gap:10px;padding:12px 0;border-top:1px solid #30213e}
.mps-passkey-info{flex:1;min-width:0}
.mps-passkey-info b{display:block;font-size:12px}
.mps-passkey-info small{display:block;color:#a99ab8;font-size:10px;margin-top:4px}
.mps-delete{border:1px solid #713d4a;background:#2a1520;color:#ff9eae;border-radius:9px;padding:9px;cursor:pointer}
.mps-notice{display:flex;gap:9px;align-items:flex-start;padding:12px;border-radius:11px;background:#21152d;border:1px solid #62427e;color:#e4d4f3;font-size:11px;line-height:1.6;margin:12px 0}
.mps-notice.success{background:#132018;border-color:#315a3d;color:#c9f5d0}
.mps-notice.error{background:#29151b;border-color:#713d4a;color:#ffc0c9}
.mps-status{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px;border-radius:12px;background:#100b17;border:1px solid #352441;margin-bottom:13px}
.mps-status b{font-size:12px}
.mps-status small{display:block;color:#a99ab8;font-size:10px;margin-top:4px}
.mps-pill{font-size:10px;font-weight:800;padding:6px 9px;border-radius:20px;background:#29202f;color:#bca9cb;white-space:nowrap}
.mps-pill.on{background:#153322;color:#8cf0ad}
.mps-back{display:inline-flex;align-items:center;gap:7px;color:#c9a5f3;text-decoration:none;font-size:12px;font-weight:700;margin:3px 0 15px}
.mps-muted{font-size:10px;color:#a99ab8;line-height:1.65;margin-top:11px}
.mps-empty{padding:14px;border:1px dashed #49345b;border-radius:12px;color:#bcaecb;font-size:11px;line-height:1.6}
`;

export default function ProfileSettings() {
  const [user, setUser] = useState(null);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [removing, setRemoving] = useState("");
  const [passkeys, setPasskeys] = useState([]);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("");

  function showNotice(message, type = "error") {
    setNotice(message);
    setNoticeType(type);
  }

  async function loadPasskeys() {
    if (!supabase.auth.passkey?.list) {
      setPasskeys([]);
      return;
    }

    const { data, error } = await supabase.auth.passkey.list();

    if (error) throw error;

    const list = Array.isArray(data)
      ? data
      : Array.isArray(data?.passkeys)
        ? data.passkeys
        : [];

    setPasskeys(list);
  }

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (error) throw error;
        if (!data?.user) {
          throw new Error("Please sign in again.");
        }

        const currentUser = data.user;

        const { data: profile, error: profileError } =
          await supabase
            .from("profiles")
            .select("full_name,username")
            .eq("id", currentUser.id)
            .maybeSingle();

        if (!active) return;

        if (profileError) {
          console.warn("MOSCAT profile lookup:", profileError);
        }

        const metadata = currentUser.user_metadata || {};

        setUser(currentUser);
        setFullName(
          profile?.full_name ||
          metadata.full_name ||
          metadata.name ||
          ""
        );
        setUsername(
          profile?.username ||
          metadata.username ||
          ""
        );

        try {
          await loadPasskeys();
        } catch (error) {
          console.warn("Passkey list could not load:", error);
          if (active) {
            showNotice(
              error.message || "Could not check your registered passkeys."
            );
          }
        }
      } catch (error) {
        if (active) {
          showNotice(error.message || "Could not load your profile.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, []);

  async function saveProfile(event) {
    event.preventDefault();
    setNotice("");
    setSaving(true);

    try {
      if (!user) throw new Error("Your session has expired.");

      const name = fullName.trim();
      const handle = username.trim().toLowerCase();

      if (name.length < 3) {
        throw new Error("Enter your full name.");
      }

      if (!/^[a-z0-9_]{3,30}$/.test(handle)) {
        throw new Error(
          "Username must be 3–30 characters using letters, numbers or underscores."
        );
      }

      const { error: profileError } = await supabase
        .from("profiles")
        .upsert(
          {
            id: user.id,
            full_name: name,
            username: handle,
            email: user.email,
            profile_completed: true
          },
          { onConflict: "id" }
        );

      if (profileError) throw profileError;

      const { error: metadataError } =
        await supabase.auth.updateUser({
          data: {
            ...user.user_metadata,
            full_name: name,
            username: handle
          }
        });

      if (metadataError) throw metadataError;

      const { data: refreshed } = await supabase.auth.getUser();
      if (refreshed?.user) setUser(refreshed.user);

      showNotice("Your profile has been updated.", "success");
    } catch (error) {
      showNotice(error.message || "Profile update failed.");
    } finally {
      setSaving(false);
    }
  }

  async function enableBiometric() {
    setNotice("");
    setRegistering(true);

    try {
      if (!user) throw new Error("Please sign in again.");

      if (!supabase.auth.registerPasskey) {
        throw new Error(
          "Passkey registration is unavailable in this app version."
        );
      }

      const { data, error } =
        await supabase.auth.registerPasskey();

      if (error) throw error;

      await loadPasskeys();

      showNotice(
        "Your device passkey was registered successfully.",
        "success"
      );
    } catch (error) {
      showNotice(
        error.message ||
        "Could not register a passkey. Check your device security settings."
      );
    } finally {
      setRegistering(false);
    }
  }

  async function removePasskey(passkey) {
    const id = passkey?.id;

    if (!id || removing) return;

    const confirmed = window.confirm(
      "Remove this passkey from your MOSCAT account? You will no longer be able to use this credential to sign in."
    );

    if (!confirmed) return;

    setRemoving(id);
    setNotice("");

    try {
      const { error } = await supabase.auth.passkey.delete({
        passkeyId: id
      });

      if (error) throw error;

      await loadPasskeys();

      showNotice("Passkey removed successfully.", "success");
    } catch (error) {
      showNotice(error.message || "Could not remove this passkey.");
    } finally {
      setRemoving("");
    }
  }

  if (loading) {
    return (
      <InnerPage title="My Profile" desc="Your MOSCAT account details.">
        <div style={{ color: "#d8c2ed", padding: 25 }}>
          Loading your profile…
        </div>
      </InnerPage>
    );
  }

  const biometricEnabled = passkeys.length > 0;

  return (
    <InnerPage
      title="My Profile"
      desc="Manage your personal information and device security."
    >
      <style>{styles}</style>

      <div className="mps">
        <Link to="/dashboard/profile" className="mps-back">
          <ArrowLeft size={16} />
          Back to Settings
        </Link>

        <section className="mps-hero">
          <div className="mps-avatar">
            {(fullName || user?.email || "M")
              .trim()
              .charAt(0)
              .toUpperCase()}
          </div>
          <h2>{fullName || "MOSCAT Member"}</h2>
          <p>
            Manage your account information and protect your
            sign-in with your device's supported passkey security.
          </p>
        </section>

        <section className="mps-card">
          <div className="mps-card-head">
            <span className="mps-icon">
              <UserRound size={21} />
            </span>
            <div>
              <h3>Personal information</h3>
              <p>Update the profile details used by MOSCAT.</p>
            </div>
          </div>

          <form onSubmit={saveProfile}>
            <label className="mps-field">
              <span>FULL NAME</span>
              <input
                value={fullName}
                onChange={event => setFullName(event.target.value)}
                placeholder="Your full name"
                autoComplete="name"
                required
              />
            </label>

            <label className="mps-field">
              <span>USERNAME</span>
              <input
                value={username}
                onChange={event => setUsername(event.target.value)}
                placeholder="Your username"
                autoComplete="username"
                required
              />
            </label>

            <label className="mps-field">
              <span>EMAIL ADDRESS</span>
              <input
                value={user?.email || ""}
                disabled
                readOnly
              />
            </label>

            <button
              className="mps-primary"
              type="submit"
              disabled={saving || !user}
            >
              {saving ? "Saving profile…" : "Save profile"}
            </button>
          </form>
        </section>

        <section className="mps-card">
          <div className="mps-card-head">
            <span className="mps-icon">
              <Fingerprint size={22} />
            </span>
            <div>
              <h3>Biometric sign-in</h3>
              <p>
                Register a passkey that your device can protect
                with fingerprint, face recognition or device PIN.
              </p>
            </div>
          </div>

          <div className="mps-status">
            <div>
              <b>Passkey protection</b>
              <small>
                {biometricEnabled
                  ? `${passkeys.length} passkey${passkeys.length === 1 ? "" : "s"} registered`
                  : "No passkey registered yet"}
              </small>
            </div>
            <span className={"mps-pill" + (biometricEnabled ? " on" : "")}>
              {biometricEnabled ? "ENABLED" : "OFF"}
            </span>
          </div>

          {!biometricEnabled && (
            <button
              type="button"
              className="mps-primary"
              onClick={enableBiometric}
              disabled={registering || !user}
            >
              {registering
                ? "Waiting for device confirmation…"
                : "Enable biometric sign-in"}
            </button>
          )}

          {biometricEnabled && (
            <>
              {passkeys.map((passkey, index) => (
                <div className="mps-passkey-row" key={passkey.id || index}>
                  <span className="mps-icon">
                    <ShieldCheck size={19} />
                  </span>
                  <div className="mps-passkey-info">
                    <b>
                      {passkey.friendly_name || "Registered passkey"}
                    </b>
                    <small>
                      {passkey.created_at
                        ? `Added ${new Date(passkey.created_at).toLocaleDateString()}`
                        : "Available for passkey sign-in"}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="mps-delete"
                    onClick={() => removePasskey(passkey)}
                    disabled={Boolean(removing)}
                    aria-label="Remove passkey"
                  >
                    {removing === passkey.id
                      ? <Loader2 size={17} />
                      : <Trash2 size={17} />
                    }
                  </button>
                </div>
              ))}

              <button
                type="button"
                className="mps-primary"
                onClick={enableBiometric}
                disabled={registering}
              >
                {registering ? "Registering…" : "Add another device"}
              </button>
            </>
          )}

          <p className="mps-muted">
            Your fingerprint or face data stays with your device's
            authenticator. MOSCAT receives the passkey verification,
            not your biometric image.
          </p>
        </section>

        {notice && (
          <div
            className={
              "mps-notice" +
              (noticeType === "success" ? " success" : " error")
            }
            role="status"
          >
            {noticeType === "success"
              ? <CheckCircle2 size={17} />
              : <AlertCircle size={17} />
            }
            <span>{notice}</span>
          </div>
        )}
      </div>
    </InnerPage>
  );
}
