import React, { useEffect, useState } from "react";
import {
  Navigate,
  useLocation,
} from "react-router-dom";
import { supabase } from "../lib/supabase";

const CUSTOMER_EXPIRY_KEY =
  "moscat_customer_expires_at";

const CUSTOMER_SESSION_DURATION =
  20 * 60 * 1000;

export default function ProtectedRoute({ children }) {
  const location = useLocation();

  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let active = true;
    let resolved = false;
    let expiryTimer = null;

    const clearCustomerExpiry = () => {
      localStorage.removeItem(CUSTOMER_EXPIRY_KEY);
    };

    const showLogin = () => {
      if (!active) return;

      resolved = true;
      clearTimeout(expiryTimer);
      setStatus("login");
    };

    const verifyCustomerSession = async (session) => {
      if (!active || resolved) return;

      try {
        if (!session?.user) {
          clearCustomerExpiry();
          showLogin();
          return;
        }

        const { data, error } = await supabase.auth.getUser(
          session.access_token
        );

        if (error) throw error;

        const user = data?.user;

        // An administrator account must never be accepted
        // as a customer session.
        if (user?.app_metadata?.role === "admin") {
          await supabase.auth.signOut();
          clearCustomerExpiry();
          showLogin();
          return;
        }

        const expiresAt = Number(
          localStorage.getItem(CUSTOMER_EXPIRY_KEY) || 0
        );

        // Do not silently create a new customer session
        // simply because a Supabase token still exists.
        if (!expiresAt) {
          await supabase.auth.signOut();
          clearCustomerExpiry();
          showLogin();
          return;
        }

        if (Date.now() >= expiresAt) {
          clearCustomerExpiry();

          // Sign out only the customer Supabase client.
          await supabase.auth.signOut();

          showLogin();
          return;
        }

        resolved = true;
        clearTimeout(expiryTimer);

        expiryTimer = window.setTimeout(async () => {
          if (!active) return;

          clearCustomerExpiry();

          try {
            await supabase.auth.signOut();
          } finally {
            showLogin();
          }
        }, expiresAt - Date.now());

        setStatus("ready");
      } catch (error) {
        console.error(
          "Customer session verification failed:",
          error
        );

        clearCustomerExpiry();

        try {
          await supabase.auth.signOut();
        } catch {
          // Keep the protected route closed if sign-out fails.
        }

        showLogin();
      }
    };

    const initialTimeout = window.setTimeout(() => {
      if (!active || resolved) return;

      resolved = true;
      setStatus("login");
    }, 15000);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!active) return;

        if (event === "INITIAL_SESSION") {
          verifyCustomerSession(session);
          return;
        }

        if (event === "SIGNED_OUT") {
          clearCustomerExpiry();
          showLogin();
          return;
        }

        if (
          event === "SIGNED_IN" ||
          event === "TOKEN_REFRESHED" ||
          event === "USER_UPDATED"
        ) {
          // Keep the existing expiry. Refreshing a token
          // must not extend the 20-minute browser session.
          resolved = false;

          window.setTimeout(() => {
            if (active) {
              verifyCustomerSession(session);
            }
          }, 0);
        }
      }
    );

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active || resolved) return;

        clearTimeout(initialTimeout);

        if (error) {
          showLogin();
          return;
        }

        verifyCustomerSession(data?.session);
      })
      .catch(() => {
        if (!active) return;

        clearTimeout(initialTimeout);
        showLogin();
      });

    return () => {
      active = false;

      clearTimeout(initialTimeout);
      clearTimeout(expiryTimer);

      subscription.unsubscribe();
    };
  }, []);

  if (status === "loading") {
    return (
      <main
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#090611",
          color: "#ffffff",
          fontFamily: "Arial, sans-serif",
          padding: "24px",
          textAlign: "center",
        }}
      >
        <div>
          <div
            style={{
              width: "34px",
              height: "34px",
              border: "3px solid rgba(255,255,255,0.15)",
              borderTopColor: "#a855f7",
              borderRadius: "50%",
              animation: "moscat-spin 0.8s linear infinite",
              margin: "0 auto 18px",
            }}
          />

          <p style={{ margin: 0, fontSize: "14px" }}>
            Restoring your MOSCAT session...
          </p>

          <style>
            {`
              @keyframes moscat-spin {
                to {
                  transform: rotate(360deg);
                }
              }
            `}
          </style>
        </div>
      </main>
    );
  }

  if (status === "login") {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
        }}
      />
    );
  }

  return children;
}
