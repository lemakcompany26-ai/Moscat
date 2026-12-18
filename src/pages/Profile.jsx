import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  UserRound,
  Bell,
  Shield,
  Globe,
  ChevronRight,
  Gift,
  Headphones,
  LogOut,
  Lock
} from "lucide-react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({
    full_name: "",
    username: "",
    phone: ""
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!data.user) throw new Error("Please sign in again.");

        const u = data.user;

        const { data: p, error: pe } = await supabase
          .from("profiles")
          .select("full_name,username,email")
          .eq("id", u.id)
          .maybeSingle();

        if (pe) throw pe;

        if (alive) {
          setUser(u);
          setForm({
            full_name: p?.full_name || u.user_metadata?.full_name || "",
            username: p?.username || u.user_metadata?.username || "",
            phone: u.user_metadata?.phone_number || ""
          });
        }
      } catch (e) {
        if (alive) setNotice(e.message);
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, []);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setNotice("");

    try {
      if (!user) throw new Error("Please sign in again.");

      const full_name = form.full_name.trim();
      const username = form.username.trim().toLowerCase();

      if (!full_name || username.length < 3) {
        throw new Error(
          "Enter your full name and a username of at least 3 characters."
        );
      }

      const { error } = await supabase
        .from("profiles")
        .update({
          full_name,
          username,
          updated_at: new Date().toISOString()
        })
        .eq("id", user.id);

      if (error) throw error;

      const { error: ae } = await supabase.auth.updateUser({
        data: {
          full_name,
          username,
          phone_number: form.phone.trim()
        }
      });

      if (ae) throw ae;

      setNotice("Profile updated successfully.");
    } catch (e) {
      setNotice(e.message || "Could not save profile.");
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    const { error } = await supabase.auth.signOut();

    if (error) setNotice(error.message);
    else window.location.assign("/login");
  }

  const item = (Icon, title, desc, to) => (
    <Link to={to} className="mc-setting-row">
      <span className="mc-setting-icon">
        <Icon size={23} />
      </span>
      <span className="mc-setting-copy">
        <b>{title}</b>
        <small>{desc}</small>
      </span>
      <ChevronRight size={22} />
    </Link>
  );

  return (
    <InnerPage title="Settings" desc="Manage your MOSCAT account">
      {loading ? (
        <div className="mc-setting-card">Loading your account…</div>
      ) : (
        <>
          <section className="mc-profile-banner">
            <div className="mc-profile-avatar">
              {(form.full_name || user?.email || "M")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div className="mc-profile-info">
              <b>{form.full_name || "MOSCAT Customer"}</b>
              <small>{user?.email}</small>
            </div>

            <a href="#profile-form" className="mc-profile-edit">
              PROFILE ›
            </a>
          </section>

          <section className="mc-referral-card">
            <span className="mc-setting-icon">
              <Gift size={25} />
            </span>
            <div>
              <b>Refer & Earn with MOSCAT</b>
              <small>
                Invite friends and earn rewards when the referral
                programme is activated.
              </small>
              <strong className="mc-referral-status">
                Referral programme setup pending
              </strong>
            </div>
          </section>

          <section className="mc-setting-section">
            <h3>ACCOUNT SETTINGS</h3>
            {item(
              Bell,
              "Notifications",
              "Push, email alerts",
              "/dashboard/notifications"
            )}
            {item(
              Shield,
              "Security",
              "Password, PIN and biometrics",
              "/forgot-password"
            )}
            {item(
              Globe,
              "Country & Currency",
              "Market and payment preferences",
              "/dashboard/profile#country"
            )}
          </section>

          <form
            id="profile-form"
            className="mc-setting-card"
            onSubmit={save}
          >
            <h3>PERSONAL INFORMATION</h3>

            <label>
              Full name
              <input
                value={form.full_name}
                onChange={e =>
                  setForm({ ...form, full_name: e.target.value })
                }
                required
              />
            </label>

            <label>
              Username
              <input
                value={form.username}
                onChange={e =>
                  setForm({ ...form, username: e.target.value })
                }
                minLength="3"
                required
              />
            </label>

            <label>
              Email address
              <input value={user?.email || ""} readOnly />
            </label>

            <label>
              Phone number
              <input
                type="tel"
                value={form.phone}
                onChange={e =>
                  setForm({ ...form, phone: e.target.value })
                }
                placeholder="+234..."
              />
            </label>

            <button className="mc-save-button" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </button>

            {notice && (
              <p className="mos-message" role="status">
                {notice}
              </p>
            )}
          </form>

          <section className="mc-setting-section">
            <h3>MANAGEMENT</h3>
            {item(
              Headphones,
              "Customer Support",
              "Get help with your account",
              "/dashboard/support"
            )}
            {item(
              Lock,
              "Privacy & Terms",
              "Read MOSCAT policies",
              "/privacy"
            )}
          </section>

          <button className="mc-logout-button" onClick={logout}>
            <LogOut size={19} /> Sign out
          </button>
        </>
      )}
    </InnerPage>
  );
         }
