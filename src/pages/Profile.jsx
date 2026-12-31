
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  UserRound,
  Bell,
  KeyRound,
  Handshake,
  Gift,
  Code2,
  Store,
  Layers3,
  Smartphone,
  Headphones,
  HelpCircle,
  FileText,
  BookOpen,
  ChevronRight,
  LogOut,
  Fingerprint,
  Loader2
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { moscatAvatar } from "../lib/avatar";
import InnerPage from "../components/InnerPage";
import PushNotificationSettings from "../components/PushNotificationSettings";

const groups = [
  {
    title: "ACCOUNT",
    items: [
      {
        title: "My Profile",
        description: "Personal details and account information",
        icon: UserRound,
        path: "/dashboard/profile-settings"
      },
      {
        title: "Login Settings",
        description: "Password and account recovery",
        icon: KeyRound,
        path: "/dashboard/login-settings"
      },
      {
        title: "Notifications",
        description: "Wallet, account and service alerts",
        icon: Bell,
        path: "/dashboard/notifications"
      }
    ]
  },
  {
    title: "PROGRAMMES",
    items: [
      {
        title: "Affiliate Programme",
        description: "Apply and manage your affiliate application",
        icon: Handshake,
        path: "/dashboard/affiliate-application"
      },
      {
        title: "Refer & Earn",
        description: "Invite people and track referral rewards",
        icon: Gift,
        path: "/dashboard/referrals"
      }
    ]
  },
  {
    title: "DEVELOPER & BUSINESS",
    items: [
      {
        title: "Developer API Keys",
        description: "Manage your private API keys",
        icon: KeyRound,
        path: "/dashboard/api-keys"
      },
      {
        title: "API Documentation",
        description: "Developer guides and API endpoints",
        icon: Code2,
        path: "/api-docs"
      },
      {
        title: "Reseller Programme",
        description: "Reseller information and onboarding",
        icon: Store,
        path: "/reseller"
      },
      {
        title: "Child Panel Packages",
        description: "Panel packages and setup information",
        icon: Layers3,
        path: "/child-panel"
      },
      {
        title: "Travel eSIM",
        description: "Travel connectivity information",
        icon: Smartphone,
        path: "/services/travel-esims"
      }
    ]
  },
  {
    title: "SUPPORT",
    items: [
      {
        title: "Customer Support",
        description: "Contact the MOSCAT support team",
        icon: Headphones,
        path: "/dashboard/support"
      },
      {
        title: "Help Centre",
        description: "Guides and help using MOSCAT",
        icon: HelpCircle,
        path: "/support"
      }
    ]
  },
  {
    title: "LEGAL",
    items: [
      {
        title: "Privacy Policy",
        description: "How your information is handled",
        icon: FileText,
        path: "/privacy"
      },
      {
        title: "Terms of Service",
        description: "Terms governing MOSCAT services",
        icon: BookOpen,
        path: "/terms"
      }
    ]
  }
];

function SettingRow({ item }) {
  const Icon = item.icon;

  return (
    <Link to={item.path} className="mos-setting-row">
      <span className="mos-setting-icon">
        <Icon size={20} />
      </span>

      <span className="mos-setting-copy">
        <b>{item.title}</b>
        <small>{item.description}</small>
      </span>

      <ChevronRight size={18} className="mos-setting-arrow" />
    </Link>
  );
}

function SwitchTrack({ checked, loading, onClick, label }) {
  return (
    <button
      type="button"
      className={"mos-switch" + (checked ? " active" : "")}
      onClick={onClick}
      disabled={loading}
      role="switch"
      aria-checked={checked}
      aria-label={label}
    >
      {loading ? (
        <Loader2 size={15} className="mos-switch-loader" />
      ) : (
        <span className="mos-switch-knob" />
      )}
    </button>
  );
}

export default function Profile() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [passkeys, setPasskeys] = useState([]);
  const [checkingPasskeys, setCheckingPasskeys] = useState(true);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSettings() {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (error) throw error;
        if (!active) return;

        const currentUser = data?.user || null;
        setUser(currentUser);

        if (currentUser) {
          const { data: profileData, error: profileError } =
            await supabase
              .from("profiles")
              .select("username, full_name, avatar_url")
              .eq("id", currentUser.id)
              .maybeSingle();

          if (!profileError && active) {
            setProfile(profileData || null);
          }
        }

        if (currentUser && supabase.auth.passkey?.list) {
          const { data: passkeyData, error: passkeyError } =
            await supabase.auth.passkey.list();

          if (passkeyError) throw passkeyError;

          const list = Array.isArray(passkeyData)
            ? passkeyData
            : Array.isArray(passkeyData?.passkeys)
              ? passkeyData.passkeys
              : [];

          if (active) setPasskeys(list);
        }
      } catch (error) {
        if (active) {
          setNotice(
            error.message || "Some account settings could not be loaded."
          );
        }
      } finally {
        if (active) setCheckingPasskeys(false);
      }
    }

    loadSettings();

    return () => {
      active = false;
    };
  }, []);

  async function toggleBiometric() {
    if (!user || checkingPasskeys) return;

    setNotice("");

    try {
      window.location.assign("/dashboard/profile-settings");
    } catch (error) {
      setNotice(error.message || "Unable to open biometric settings.");
    }
  }

  async function logout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setNotice("");

    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      window.location.replace("/login");
    } catch (error) {
      setNotice(error.message || "Could not sign out.");
      setLoggingOut(false);
    }
  }

  const displayName =
    profile?.username ||
    user?.user_metadata?.username ||
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split("@")[0] ||
    "MOSCAT Member";

  const biometricEnabled = passkeys.length > 0;

  // Use the same deterministic cartoon avatar generator as the dashboard.
  const avatarSource = moscatAvatar(displayName);

  return (
    <InnerPage
      title="Settings"
      desc="Manage your MOSCAT account and preferences."
    >
      <style>{`
        .mos-settings {
          color: #f5efff;
          padding: 4px 0 28px;
          width: 100%;
          min-width: 0;
        }

        .mos-settings,
        .mos-settings * {
          box-sizing: border-box;
        }

        .mos-settings-profile {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 17px;
          margin-bottom: 16px;
          width: 100%;
          min-width: 0;
          border: 1px solid #3c294f;
          border-radius: 18px;
          background: linear-gradient(120deg,#261638,#120b1b);
        }

        .mos-settings-avatar {
          width: 64px;
          height: 64px;
          min-width: 64px;
          max-width: 64px;
          min-height: 64px;
          max-height: 64px;
          flex: 0 0 64px;
          aspect-ratio: 1 / 1;
          display: block;
          object-fit: cover;
          border-radius: 50%;
          overflow: hidden;
          border: 2px solid #a64cff;
          background: #211034;
          box-shadow:
            0 0 0 4px #a64cff18,
            0 7px 22px #0007;
          animation: mos-profile-avatar-float 3.2s ease-in-out infinite;
          transform-origin: center;
        }

        @keyframes mos-profile-avatar-float {
          0%, 100% {
            transform: translateY(0) scale(1);
          }
          50% {
            transform: translateY(-4px) scale(1.035);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .mos-settings-avatar {
            animation: none;
          }
        }

        .mos-settings-user {
          min-width: 0;
          flex: 1 1 auto;
          overflow: hidden;
        }

        .mos-settings-user b {
          display: block;
          max-width: 100%;
          color: #ffffff;
          font-size: 14px;
          line-height: 1.4;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .mos-settings-user small {
          display: block;
          max-width: 100%;
          color: #b5a5c4;
          font-size: 10px;
          margin-top: 5px;
          line-height: 1.4;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          overflow-wrap: normal;
          word-break: normal;
        }

        .mos-settings-group {
          background: #150f1e;
          border: 1px solid #30213e;
          border-radius: 17px;
          padding: 5px 14px;
          margin-bottom: 14px;
          overflow: hidden;
        }

        .mos-settings-heading {
          margin: 13px 4px 5px;
          color: #a997b8;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.2px;
        }

        .mos-setting-row {
          min-height: 65px;
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 11px 3px;
          color: #f4edfb;
          text-decoration: none;
          border-bottom: 1px solid #30213e;
        }

        .mos-setting-row:last-child {
          border-bottom: 0;
        }

        .mos-setting-icon {
          width: 37px;
          height: 37px;
          flex: 0 0 37px;
          display: grid;
          place-items: center;
          border-radius: 12px;
          background: #2a1c37;
          color: #c89aff;
        }

        .mos-setting-copy {
          min-width: 0;
          flex: 1;
        }

        .mos-setting-copy b {
          display: block;
          font-size: 12px;
          font-weight: 750;
          line-height: 1.4;
        }

        .mos-setting-copy small {
          display: block;
          margin-top: 4px;
          color: #a99ab8;
          font-size: 10px;
          line-height: 1.4;
        }

        .mos-setting-arrow {
          flex: 0 0 auto;
          color: #887796;
        }

        .mos-security-card {
          background: #150f1e;
          border: 1px solid #30213e;
          border-radius: 17px;
          padding: 15px;
          margin-bottom: 14px;
        }

        .mos-security-title {
          display: flex;
          align-items: center;
          gap: 11px;
          margin-bottom: 15px;
        }

        .mos-security-title-icon {
          width: 39px;
          height: 39px;
          display: grid;
          place-items: center;
          flex: 0 0 39px;
          border-radius: 12px;
          background: #2a1c37;
          color: #c89aff;
        }

        .mos-security-title b {
          display: block;
          font-size: 13px;
        }

        .mos-security-title small {
          display: block;
          color: #a99ab8;
          font-size: 10px;
          margin-top: 4px;
          line-height: 1.5;
        }

        .mos-security-option {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 0;
          border-top: 1px solid #30213e;
        }

        .mos-security-option-copy {
          flex: 1;
          min-width: 0;
        }

        .mos-security-option-copy b {
          display: block;
          font-size: 12px;
        }

        .mos-security-option-copy small {
          display: block;
          color: #a99ab8;
          font-size: 10px;
          line-height: 1.5;
          margin-top: 4px;
        }

        .mos-switch {
          width: 48px;
          height: 27px;
          flex: 0 0 48px;
          border: 0;
          border-radius: 30px;
          padding: 3px;
          display: flex;
          align-items: center;
          justify-content: flex-start;
          background: #51465c;
          cursor: pointer;
          transition: background .2s ease;
        }

        .mos-switch.active {
          justify-content: flex-end;
          background: #19b77a;
        }

        .mos-switch:disabled {
          opacity: .65;
          cursor: wait;
        }

        .mos-switch-knob {
          width: 21px;
          height: 21px;
          border-radius: 50%;
          background: #fff;
          box-shadow: 0 1px 4px #0005;
        }

        .mos-switch-loader {
          color: white;
          margin: auto;
          animation: mos-spin 1s linear infinite;
        }

        @keyframes mos-spin {
          to {
            transform: rotate(360deg);
          }
        }

        .mos-settings-logout {
          width: 100%;
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 9px;
          padding: 15px;
          border: 1px solid #653444;
          border-radius: 13px;
          background: #26131d;
          color: #ff9eae;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }

        .mos-settings-logout:disabled {
          opacity: .55;
        }

        .mos-settings-notice {
          padding: 12px;
          margin: 12px 0;
          border-radius: 11px;
          background: #29151b;
          border: 1px solid #713d4a;
          color: #ffc0c9;
          font-size: 11px;
          line-height: 1.5;
          overflow-wrap: anywhere;
        }

        .mos-settings-footer {
          text-align: center;
          color: #82748e;
          font-size: 9px;
          letter-spacing: .8px;
          margin: 17px 0 5px;
        }

        @media(max-width:420px) {
          .mos-settings-group {
            padding-left: 11px;
            padding-right: 11px;
          }

          .mos-settings-profile {
            gap: 11px;
            padding: 14px;
          }

          .mos-settings-avatar {
            width: 64px;
            height: 64px;
            min-width: 64px;
            max-width: 64px;
            flex-basis: 64px;
          }
        }

        .mos-settings-profile .mos-settings-avatar {
          display: block !important;
          object-fit: cover !important;
          border-radius: 50% !important;
          overflow: hidden !important;
        }

        .mos-settings-profile .mos-settings-user {
          min-width: 0 !important;
          flex: 1 1 0% !important;
          overflow: hidden !important;
        }

        .mos-settings-profile .mos-settings-user small {
          display: block !important;
          width: 100% !important;
          min-width: 0 !important;
          white-space: nowrap !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
        }
      `}</style>

      <div className="mos-settings">
        <section className="mos-settings-profile">
          <img
            className="mos-settings-avatar"
            src={avatarSource}
            alt={`${displayName} MOSCAT cartoon avatar`}
            width="64"
            height="64"
          />

          <div className="mos-settings-user">
            <b title={displayName}>{displayName}</b>
            <small title={user?.email || ""}>
              {user?.email || "MOSCAT account"}
            </small>
          </div>
        </section>

        <section className="mos-settings-group">
          <h3 className="mos-settings-heading">ACCOUNT</h3>
          {groups[0].items.map(item => (
            <SettingRow key={item.path} item={item} />
          ))}
        </section>

        <section className="mos-security-card">
          <h3 className="mos-settings-heading">
            SECURITY & NOTIFICATIONS
          </h3>

          <div className="mos-security-option">
            <span className="mos-security-title-icon">
              <Fingerprint size={21} />
            </span>

            <div className="mos-security-option-copy">
              <b>Biometric sign-in</b>
              <small>
                {checkingPasskeys
                  ? "Checking registered device passkeys…"
                  : biometricEnabled
                    ? "A device passkey is registered."
                    : "Register a device passkey to enable this feature."}
              </small>
            </div>

            <SwitchTrack
              checked={biometricEnabled}
              loading={checkingPasskeys}
              onClick={toggleBiometric}
              label="Manage biometric sign-in"
            />
          </div>

          <div className="mos-security-option">
            <span className="mos-security-title-icon">
              <Bell size={20} />
            </span>

            <div className="mos-security-option-copy">
              <b>Push notifications</b>
              <small>Manage alerts on your device.</small>
            </div>
          </div>

          <PushNotificationSettings />
        </section>

        {groups.slice(1).map(group => (
          <section className="mos-settings-group" key={group.title}>
            <h3 className="mos-settings-heading">{group.title}</h3>
            {group.items.map(item => (
              <SettingRow key={item.path} item={item} />
            ))}
          </section>
        ))}

        {notice && (
          <div className="mos-settings-notice" role="status">
            {notice}
          </div>
        )}

        <button
          type="button"
          className="mos-settings-logout"
          onClick={logout}
          disabled={loggingOut}
        >
          <LogOut size={18} />
          {loggingOut ? "Signing out…" : "Sign out"}
        </button>

        <p className="mos-settings-footer">
          MOSCAT · ACCOUNT SETTINGS
        </p>
      </div>
    </InnerPage>
  );
}
