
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
  ShieldCheck,
  Fingerprint
} from "lucide-react";

import { supabase } from "../lib/supabase";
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
        title: "Affiliate Application",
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
    <Link to={item.path} className="mos-new-setting-row">
      <span className="mos-new-setting-icon">
        <Icon size={21} strokeWidth={2} />
      </span>

      <span className="mos-new-setting-copy">
        <b>{item.title}</b>
        <small>{item.description}</small>
      </span>

      <ChevronRight
        className="mos-new-setting-arrow"
        size={20}
      />
    </Link>
  );
}

export default function Profile() {
  const [user, setUser] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let alive = true;

    supabase.auth.getUser().then(({ data, error }) => {
      if (!alive) return;

      if (error) {
        setNotice(error.message);
      } else {
        setUser(data?.user || null);
      }
    });

    return () => {
      alive = false;
    };
  }, []);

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
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "MOSCAT Member";

  return (
    <InnerPage
      title="Settings"
      desc="Manage your MOSCAT account and preferences."
    >
      <style>{`
        .mos-new-settings {
          color: #24252a;
          padding: 5px 0 30px;
        }

        .mos-new-settings,
        .mos-new-settings * {
          box-sizing: border-box;
        }

        .mos-new-settings-group {
          background: #fff;
          border: 1px solid #eeeef1;
          border-radius: 19px;
          padding: 5px 15px;
          margin: 0 0 15px;
          overflow: hidden;
        }

        .mos-new-settings-heading {
          margin: 13px 5px 5px;
          color: #85818b;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.2px;
        }

        .mos-new-setting-row {
          min-height: 68px;
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 12px 3px;
          color: #29282d;
          text-decoration: none;
          border-bottom: 1px solid #f1f0f2;
        }

        .mos-new-setting-row:last-child {
          border-bottom: 0;
        }

        .mos-new-setting-icon {
          width: 36px;
          height: 36px;
          flex: 0 0 36px;
          display: grid;
          place-items: center;
          color: #18ad83;
        }

        .mos-new-setting-copy {
          min-width: 0;
          flex: 1;
        }

        .mos-new-setting-copy b {
          display: block;
          font-size: 13px;
          font-weight: 750;
          line-height: 1.35;
        }

        .mos-new-setting-copy small {
          display: block;
          margin-top: 4px;
          color: #929098;
          font-size: 10px;
          line-height: 1.4;
        }

        .mos-new-setting-arrow {
          flex: 0 0 auto;
          color: #99979d;
        }

        .mos-new-security-group {
          background: #fff;
          border: 1px solid #eeeef1;
          border-radius: 19px;
          padding: 15px;
          margin-bottom: 15px;
        }

        .mos-new-security-heading {
          margin: 0 0 12px;
          color: #85818b;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.2px;
        }

        .mos-new-security-title {
          display: flex;
          align-items: center;
          gap: 11px;
          margin-bottom: 12px;
        }

        .mos-new-security-title > span {
          width: 37px;
          height: 37px;
          flex: 0 0 37px;
          display: grid;
          place-items: center;
          color: #18ad83;
        }

        .mos-new-security-title b {
          display: block;
          font-size: 13px;
        }

        .mos-new-security-title small {
          display: block;
          margin-top: 4px;
          color: #929098;
          font-size: 10px;
          line-height: 1.4;
        }

        .mos-new-settings-logout {
          width: 100%;
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 9px;
          padding: 15px;
          border: 1px solid #f0d9dd;
          border-radius: 14px;
          background: #fff;
          color: #d34a60;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }

        .mos-new-settings-logout:disabled {
          opacity: .55;
        }

        .mos-new-settings-notice {
          margin: 12px 0;
          padding: 12px;
          border-radius: 11px;
          background: #fff1f2;
          color: #b53d50;
          font-size: 11px;
          line-height: 1.5;
        }

        .mos-new-settings-footer {
          margin: 17px 0 5px;
          text-align: center;
          color: #96919c;
          font-size: 9px;
          letter-spacing: .7px;
        }

        @media (max-width: 420px) {
          .mos-new-settings-group {
            border-radius: 17px;
            padding-left: 12px;
            padding-right: 12px;
          }
        }
      `}</style>

      <div className="mos-new-settings">
        {groups.slice(0, 1).map(group => (
          <section className="mos-new-settings-group" key={group.title}>
            {group.items.map(item => (
              <SettingRow key={item.path} item={item} />
            ))}
          </section>
        ))}

        <section className="mos-new-security-group">
          <h3 className="mos-new-security-heading">
            SECURITY & NOTIFICATIONS
          </h3>

          <div className="mos-new-security-title">
            <span><Fingerprint size={22} /></span>
            <div>
              <b>Biometric sign-in</b>
              <small>
                Use your device-supported fingerprint or face unlock.
              </small>
            </div>
          </div>

          <div className="mos-new-biometric-switch-placeholder">
            The biometric switch will be connected to passkey
            registration in the next update.
          </div>

          <div style={{ marginTop: 15 }}>
            <PushNotificationSettings />
          </div>
        </section>

        {groups.slice(1).map(group => (
          <section className="mos-new-settings-group" key={group.title}>
            <h3 className="mos-new-settings-heading">
              {group.title}
            </h3>

            {group.items.map(item => (
              <SettingRow key={item.path} item={item} />
            ))}
          </section>
        ))}

        {notice && (
          <p className="mos-new-settings-notice" role="alert">
            {notice}
          </p>
        )}

        <button
          type="button"
          className="mos-new-settings-logout"
          onClick={logout}
          disabled={loggingOut}
        >
          <LogOut size={18} />
          {loggingOut ? "Signing out…" : "Sign out"}
        </button>

        <p className="mos-new-settings-footer">
          MOSCAT · ACCOUNT SETTINGS
        </p>
      </div>
    </InnerPage>
  );
}
