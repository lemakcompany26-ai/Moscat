import React, { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { adminSupabase as supabase } from "../lib/adminSupabase";

const ADMIN_EMAIL = "developer.mosco.dev@gmail.com";
const EXPIRY_KEY = "moscat_admin_expires_at";

const SESSION_DURATION = 30 * 60 * 1000;

export default function AdminRoute({ children }) {
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");

  const checkRef = useRef(null);

  useEffect(() => {
    let active = true;
    let expiryTimer = null;
    let isExpiring = false;

    const show = (nextStatus, nextMessage = "") => {
      if (!active) return;

      setStatus(nextStatus);
      setMessage(nextMessage);
    };

    const clearAdminExpiry = () => {
      localStorage.removeItem(EXPIRY_KEY);
    };

    const expireSession = async () => {
      if (isExpiring) return;

      isExpiring = true;
      clearTimeout(expiryTimer);

      clearAdminExpiry();

      try {
        // Sign out only the administrator client.
        await adminSupabase.auth.signOut();

        show(
          "expired",
          "Your 30-minute administrator session has expired. Please sign in again with your password and verification code."
        );
      } catch (error) {
        show(
          "login",
          error?.message || "Your administrator session expired."
        );
      }
    };

    const verifyAdmin = () => {
      if (checkRef.current) return checkRef.current;

      checkRef.current = (async () => {
        try {
          const { data, error } =
            await adminSupabase.auth.getSession();

          if (error) throw error;

          const session = data?.session;

          if (!session) {
            clearAdminExpiry();
            show("login");
            return;
          }

          const { data: userData, error: userError } =
            await adminSupabase.auth.getUser(
              session.access_token
            );

          if (userError) throw userError;

          const user = userData?.user;

          const authorized =
            user?.email?.toLowerCase() === ADMIN_EMAIL &&
            user?.app_metadata?.role === "admin";

          if (!authorized) {
            await adminSupabase.auth.signOut();
            clearAdminExpiry();

            show(
              "login",
              "This account is not authorized to access the administrator dashboard."
            );

            return;
          }

          const expiresAt = Number(
            localStorage.getItem(EXPIRY_KEY) || 0
          );

          // Never create an administrator session here.
          // Only successful password + OTP verification
          // in AdminLogin can create the expiry marker.
          if (!expiresAt) {
            show(
              "login",
              "Please sign in through the administrator login page."
            );

            return;
          }

          if (Date.now() >= expiresAt) {
            await expireSession();
            return;
          }

          clearTimeout(expiryTimer);

          expiryTimer = window.setTimeout(
            expireSession,
            expiresAt - Date.now()
          );

          show("admin");
        } catch (error) {
          show(
            "error",
            error?.message ||
              "Could not verify administrator access."
          );
        }
      })().finally(() => {
        checkRef.current = null;
      });

      return checkRef.current;
    };

    verifyAdmin();

    const {
      data: { subscription },
    } = adminSupabase.auth.onAuthStateChange((event) => {
      if (
        event === "SIGNED_IN" ||
        event === "TOKEN_REFRESHED" ||
        event === "USER_UPDATED"
      ) {
        // Run after the auth callback to avoid auth-lock issues.
        window.setTimeout(() => {
          if (active) verifyAdmin();
        }, 0);
      }

      if (event === "SIGNED_OUT" && !isExpiring) {
        clearAdminExpiry();
        show("login");
      }
    });

    return () => {
      active = false;

      clearTimeout(expiryTimer);
      subscription.unsubscribe();
    };
  }, []);

  if (status === "loading") {
    return (
      <main
        style={{
          minHeight: "100vh",
          background: "#08080b",
          color: "#fff",
          display: "grid",
          placeItems: "center",
        }}
      >
        Verifying administrator session…
      </main>
    );
  }

  if (status === "login") {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ message }}
      />
    );
  }

  if (status === "expired") {
    return (
      <main
        style={{
          minHeight: "100vh",
          background: "#08080b",
          color: "#fff",
          display: "grid",
          placeItems: "center",
          padding: 24,
        }}
      >
        <section
          style={{
            maxWidth: 460,
            padding: 28,
            background: "#15111e",
            border: "1px solid #493665",
            borderRadius: 18,
          }}
        >
          <h2>Admin session expired</h2>

          <p
            style={{
              color: "#c4b8d4",
              lineHeight: 1.7,
            }}
          >
            {message}
          </p>

          <a
            href="/admin/login"
            style={{ color: "#c3a5ff" }}
          >
            Admin login
          </a>
        </section>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main
        style={{
          minHeight: "100vh",
          background: "#08080b",
          color: "#fff",
          display: "grid",
          placeItems: "center",
          padding: 24,
        }}
      >
        <p>
          {message}{" "}
          <a
            href="/admin/login"
            style={{ color: "#c3a5ff" }}
          >
            Admin login
          </a>
        </p>
      </main>
    );
  }

  return children;
}
