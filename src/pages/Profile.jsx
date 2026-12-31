
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  UserRound, Bell, Shield, Globe, ChevronRight, Gift,
  Headphones, LogOut, Lock, Fingerprint, FileText,
  HelpCircle, Code2, KeyRound, Store, Layers3,
  Smartphone, Cookie, BookOpen, BriefcaseBusiness,
  Settings, Handshake
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { moscatAvatar } from "../lib/avatar";
import InnerPage from "../components/InnerPage";
import PushNotificationSettings from "../components/PushNotificationSettings";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState({});
  const [form, setForm] = useState({
    full_name: "",
    username: "",
    phone: ""
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!data.user) throw new Error("Please sign in again.");

        const currentUser = data.user;

        const { data: currentProfile, error: profileError } =
          await supabase
            .from("profiles")
            .select("full_name,username,email,referral_code,phone,avatar_url")
            .eq("id", currentUser.id)
            .maybeSingle();

        if (profileError) throw profileError;
        if (!alive) return;

        setUser(currentUser);
        setProfile(currentProfile || {});

        setForm({
          full_name:
            currentProfile?.full_name ||
            currentUser.user_metadata?.full_name ||
            "",
          username:
            currentProfile?.username ||
            currentUser.user_metadata?.username ||
            "",
          phone:
            currentProfile?.phone ||
            currentUser.user_metadata?.phone_number ||
            ""
        });
      } catch (error) {
        if (alive) setNotice(error.message);
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setNotice("");

    try {
      if (!user) throw new Error("Please sign in again.");

      const fullName = form.full_name.trim();
      const username = form.username.trim().toLowerCase();
      const phone = form.phone.trim();

      if (!fullName || username.length < 3) {
        throw new Error(
          "Enter your name and a username of at least 3 characters."
        );
      }

      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName,
          username,
          phone,
          updated_at: new Date().toISOString()
        })
        .eq("id", user.id);

      if (error) throw error;

      const { error: authError } = await supabase.auth.updateUser({
        data: {
          full_name: fullName,
          username,
          phone_number: phone
        }
      });

      if (authError) throw authError;

      setProfile(previous => ({
        ...previous,
        full_name: fullName,
        username,
        phone
      }));

      setNotice("Your profile has been updated.");
    } catch (error) {
      setNotice(error.message || "Could not save profile.");
    } finally {
      setSaving(false);
    }
  }

  async function enablePasskey() {
    setPasskeyBusy(true);
    setNotice("");

    try {
      if (!window.PublicKeyCredential) {
        throw new Error(
          "This browser or device does not support passkeys."
        );
      }

      const { error } = await supabase.auth.registerPasskey();
      if (error) throw error;

      setNotice(
        "Passkey registered. You can now use your device's supported screen-lock authentication."
      );
    } catch (error) {
      setNotice(error.message || "Could not register a passkey.");
    } finally {
      setPasskeyBusy(false);
    }
  }

  async function logout() {
    setSaving(true);
    const { error } = await supabase.auth.signOut();

    if (error) {
      setNotice(error.message);
      setSaving(false);
    } else {
      window.location.replace("/login");
    }
  }

  const name =
    form.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "MOSCAT Member";

  const avatar =
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture ||
    profile?.avatar_url ||
    moscatAvatar(name);

  const item = (Icon, title, desc, to) => (
    <Link to={to} className="mos-settings-row" key={to}>
      <span className="mos-settings-icon">
        <Icon size={21} />
      </span>

      <span className="mos-settings-copy">
        <b>{title}</b>
        <small>{desc}</small>
      </span>

      <ChevronRight size={21} />
    </Link>
  );

  return (
    <InnerPage
      title="Settings"
      desc="Manage your MOSCAT account, services and developer tools."
    >
      {loading ? (
        <div className="mc-setting-card">
          Loading your account…
        </div>
      ) : (
        <>
          <section className="mos-settings-profile">
            <img src={avatar} alt={name + " avatar"} />

            <div>
              <b>{name}</b>
              <small>{user?.email}</small>
            </div>

            <a
              href="#mos-personal"
              className="mos-profile-pill"
            >
              PROFILE ›
            </a>
          </section>

          <Link
            to="/dashboard/referrals"
            className="mos-settings-referral"
          >
            <span>
              <Gift size={25} />
            </span>

            <div>
              <b>Refer & Earn</b>
              <small>
                Earn referral rewards when eligible referral
                conditions are completed.
              </small>
            </div>

            <strong>Invite</strong>
          </Link>

          <section className="mos-settings-group">
            <h3>ACCOUNT SETTINGS</h3>

            {item(
              Bell,
              "Notifications",
              "Account, wallet and service alerts",
              "/dashboard/notifications"
            )}

            <PushNotificationSettings />

            {item(
              Settings,
              "Login Settings",
              "Manage your password and account security",
              "/dashboard/login-settings"
            )}

            {item(
              Shield,
              "Security",
              "Password and passkey sign-in",
              "#mos-security"
            )}

            {item(
              Globe,
              "Country & Currency",
              "Market and payment preferences",
              "#mos-country"
            )}
          </section>

          <section className="mos-settings-group">
            <h3>AFFILIATE PROGRAMME</h3>

            {item(
              Handshake,
              "Affiliate Application",
              "Apply to become a MOSCAT affiliate and check your application status",
              "/dashboard/affiliate-application"
            )}
          </section>

          <form
            id="mos-personal"
            className="mos-settings-panel"
            onSubmit={save}
          >
            <h3>PERSONAL INFORMATION</h3>

            <label>
              Full name
              <input
                value={form.full_name}
                onChange={e =>
                  setForm({
                    ...form,
                    full_name: e.target.value
                  })
                }
                autoComplete="name"
                required
              />
            </label>

            <label>
              Username
              <input
                value={form.username}
                onChange={e =>
                  setForm({
                    ...form,
                    username: e.target.value
                  })
                }
                minLength={3}
                required
              />
            </label>

            <label>
              Email address
              <input
                value={user?.email || ""}
                readOnly
              />
            </label>

            <label>
              Phone number
              <input
                type="tel"
                value={form.phone}
                onChange={e =>
                  setForm({
                    ...form,
                    phone: e.target.value
                  })
                }
                placeholder="+234…"
              />
            </label>

            <button
              className="mos-settings-primary"
              disabled={saving}
            >
              {saving ? "Saving…" : "Save profile changes"}
            </button>
          </form>

          <section
            id="mos-security"
            className="mos-settings-panel"
          >
            <h3>SECURITY</h3>

            <div className="mos-security-feature">
              <span className="mos-settings-icon">
                <Fingerprint size={22} />
              </span>

              <div>
                <b>Biometric / Passkey sign-in</b>
                <small>
                  Use your device's supported fingerprint,
                  face unlock or screen-lock authentication.
                  Biometric data remains under your device's control.
                </small>
              </div>
            </div>

            <button
              type="button"
              className="mos-settings-primary"
              onClick={enablePasskey}
              disabled={passkeyBusy}
            >
              {passkeyBusy
                ? "Registering secure passkey…"
                : "Enable passkey on this device"}
            </button>

            <p className="mos-settings-note">
              Passkey registration also depends on the current
              Supabase Authentication configuration and allowed
              website origins.
            </p>

            <div className="mos-settings-divider" />

            <div className="mos-security-feature">
              <span className="mos-settings-icon">
                <Lock size={22} />
              </span>

              <div>
                <b>Account password</b>
                <small>
                  Use the secure password recovery flow to update
                  your account password.
                </small>
              </div>
            </div>

            <Link
              to="/dashboard/login-settings"
              className="mos-settings-text-link"
            >
              Open Login Settings <ChevronRight size={16} />
            </Link>

            <Link
              to="/forgot-password"
              className="mos-settings-text-link"
            >
              Change account password <ChevronRight size={16} />
            </Link>
          </section>

          <section
            id="mos-country"
            className="mos-settings-panel"
          >
            <h3>COUNTRY & CURRENCY</h3>

            <div className="mos-security-feature">
              <span className="mos-settings-icon">
                <Globe size={22} />
              </span>

              <div>
                <b>Nigeria · NGN (₦)</b>
                <small>
                  Your current MOSCAT wallet and checkout currency.
                </small>
              </div>
            </div>
          </section>

          <section className="mos-settings-group">
            <h3>DEVELOPER & BUSINESS</h3>

            {item(
              KeyRound,
              "Developer API Keys",
              "Generate, view and revoke your private API keys",
              "/dashboard/api-keys"
            )}

            {item(
              Code2,
              "API Documentation",
              "Base URL, authentication and available endpoints",
              "/api-docs"
            )}

            {item(
              Store,
              "Reseller Programme",
              "Explore reseller onboarding and benefits",
              "/reseller"
            )}

            {item(
              Layers3,
              "Child Panel Packages",
              "View panel packages and setup information",
              "/child-panel"
            )}

            {item(
              Smartphone,
              "Travel eSIM",
              "Travel eSIM service information and availability",
              "/services/travel-esims"
            )}
          </section>

          <section className="mos-settings-group">
            <h3>MANAGEMENT & SUPPORT</h3>

            {item(
              Headphones,
              "Customer Support",
              "Contact the MOSCAT support team",
              "/dashboard/support"
            )}

            {item(
              HelpCircle,
              "Help Centre",
              "Get help using MOSCAT",
              "/support"
            )}
          </section>

          <section className="mos-settings-group">
            <h3>LEGAL & POLICIES</h3>

            {item(
              FileText,
              "Privacy Policy",
              "How MOSCAT handles your information",
              "/privacy"
            )}

            {item(
              BookOpen,
              "Terms of Service",
              "Rules governing use of MOSCAT",
              "/terms"
            )}

            {item(
              Cookie,
              "Cookies Policy",
              "Cookies and browser storage",
              "/cookies"
            )}
          </section>

          <button
            className="mos-settings-logout"
            onClick={logout}
            disabled={saving}
          >
            <LogOut size={19} />
            Sign out of MOSCAT
          </button>

          <p className="mos-settings-version">
            MOSCAT · Secure account settings
          </p>

          {notice && (
            <p className="mos-message" role="status">
              {notice}
            </p>
          )}
        </>
      )}
    </InnerPage>
  );
}
