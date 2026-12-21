
import React from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  LayoutDashboard,
  Users,
  ArrowLeftRight,
  Layers,
  Wallet,
  Settings,
  LogOut,
  ExternalLink,
  BellRing
} from "lucide-react";
import { supabase } from "../lib/supabase";
import "./AdminWorkspace.css";

const adminNavigation = [
  {
    label: "Overview",
    path: "/admin",
    icon: LayoutDashboard
  },
  {
    label: "Customers",
    path: "/admin/users",
    icon: Users
  },
  {
    label: "Transactions",
    path: "/admin/transactions",
    icon: ArrowLeftRight
  },
  {
    label: "Services & Pricing",
    path: "/admin/services",
    icon: Layers
  },
  {
    label: "Manual Deposits",
    path: "/admin/manual-deposits",
    icon: Wallet
  },
  {
    label: "Settings",
    path: "/admin/settings",
    icon: Settings
  },
  {
    label: "Customer Notices",
    path: "/admin/announcements",
    icon: BellRing
  }
];

export default function InnerPage({
  title,
  desc,
  subtitle,
  children
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const path = location.pathname;
  const isAdmin = path.startsWith("/admin");

  async function signOut() {
    await supabase.auth.signOut();
    window.location.href = isAdmin
      ? "/admin/login"
      : "/login";
  }

  function back() {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(isAdmin ? "/admin" : "/dashboard");
    }
  }

  if (isAdmin) {
    return (
      <div className="ma-workspace">
        <aside className="ma-workspace-sidebar">
          <Link to="/admin" className="ma-workspace-brand">
            <span className="ma-workspace-logo">M</span>
            <span>
              MOSCAT
              <small>FINANCIAL CONTROL</small>
            </span>
          </Link>

          <div className="ma-workspace-section-label">
            ADMIN WORKSPACE
          </div>

          <nav className="ma-workspace-navigation">
            {adminNavigation.map(item => {
              const Icon = item.icon;
              const active =
                item.path === "/admin"
                  ? path === "/admin"
                  : path === item.path ||
                    path.startsWith(item.path + "/");

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={
                    "ma-workspace-link " +
                    (active ? "active" : "")
                  }
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="ma-workspace-sidebar-bottom">
            <Link
              to="/"
              className="ma-workspace-website-link"
            >
              <ExternalLink size={15} />
              View website
            </Link>

            <button
              type="button"
              className="ma-workspace-signout"
              onClick={signOut}
            >
              <LogOut size={16} />
              Sign out
            </button>

            <div className="ma-workspace-version">
              MOSCAT ADMIN CONSOLE
            </div>
          </div>
        </aside>

        <main className="ma-workspace-main">
          <header className="ma-workspace-topbar">
            <div className="ma-workspace-heading">
              <span>CONTROL CENTRE / ADMINISTRATION</span>
              <h1>{title || "Admin workspace"}</h1>
              <p>
                {desc || subtitle || "Manage MOSCAT operations."}
              </p>
            </div>

            <div className="ma-workspace-top-actions">
              <span className="ma-workspace-secure">
                <i />
                SECURE WORKSPACE
              </span>

              <button
                type="button"
                onClick={back}
                aria-label="Go back"
              >
                <ArrowLeft size={16} />
                Back
              </button>
            </div>
          </header>

          <nav className="ma-workspace-mobile-nav">
            {adminNavigation.map(item => (
              <Link
                key={item.path}
                to={item.path}
                className={
                  (
                    item.path === "/admin"
                      ? path === "/admin"
                      : path === item.path
                  )
                    ? "active"
                    : ""
                }
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ma-workspace-content">
            {children}
          </div>

          <footer className="ma-workspace-footer">
            <span>MOSCAT FINANCIAL TECHNOLOGY</span>
            <span>ADMIN CONSOLE · SECURE ACCESS</span>
          </footer>
        </main>
      </div>
    );
  }

  return (
    <main className="mos-inner mos-app-page">
      <header className="mos-inner-topbar">
        <button
          type="button"
          className="mos-page-back"
          onClick={back}
          aria-label="Go back"
        >
          <ArrowLeft size={24} />
        </button>

        <div className="mos-page-heading">
          <h1>{title}</h1>

          {(desc || subtitle) && (
            <p>{desc || subtitle}</p>
          )}
        </div>
      </header>

      <section className="mos-inner-content">
        {children}
      </section>

      <nav className="mc-bottom-nav mos-global-bottom-nav">
        <Link to="/dashboard">
          <LayoutDashboard size={21} />
          <small>HOME</small>
        </Link>

        <Link to="/dashboard/transactions">
          <ArrowLeftRight size={21} />
          <small>HISTORY</small>
        </Link>

        <Link to="/services" className="mc-nav-center">
          <span>
            <Wallet size={24} />
          </span>
        </Link>

        <Link to="/dashboard/otp-orders">
          <Layers size={21} />
          <small>ORDERS</small>
        </Link>

        <Link to="/dashboard/profile">
          <Settings size={21} />
          <small>SETTINGS</small>
        </Link>
      </nav>
    </main>
  );
}
