
import React, { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabase";
import {
  isMobileBuild,
  isCustomerSessionExpired,
  clearCustomerSession,
} from "../lib/mobileSession";

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let active = true;
    let resolved = false;
    let expiryTimer = null;

    const showLogin = () => {
      if (!active) return;
      resolved = true;
      clearTimeout(expiryTimer);
      setStatus("login");
    };

    const verifySession = async (session) => {
      if (!active || resolved) return;

      try {
        if (!session?.user) {
          clearCustomerSession();
          showLogin();
          return;
        }

        const { data, error } = await supabase.auth.getUser(
          session.access_token
        );

        if (error) throw error;

        const user = data?.user;

        if (!user || user.app_metadata?.role === "admin") {
          await supabase.auth.signOut();
          clearCustomerSession();
          showLogin();
          return;
        }

        // Mobile sessions persist. Browser sessions retain
        // the existing 20-minute expiry.
        if (!isMobileBuild) {
          if (isCustomerSessionExpired()) {
            clearCustomerSession();
            await supabase.auth.signOut();
            showLogin();
            return;
          }

          const expiry = Number(
            localStorage.getItem("moscat_customer_expires_at") || 0
          );

          expiryTimer = window.setTimeout(async () => {
            if (!active) return;

            clearCustomerSession();

            try {
              await supabase.auth.signOut();
            } finally {
              showLogin();
            }
          }, Math.max(0, expiry - Date.now()));
        }

        resolved = true;
        setStatus("ready");
      } catch (error) {
        console.error("MOSCAT customer session verification failed:", error);

        clearCustomerSession();

        try {
          await supabase.auth.signOut();
        } catch {
          // Protected content remains closed.
        }

        showLogin();
      }
    };

    const timeout = window.setTimeout(() => {
      if (!active || resolved) return;
      showLogin();
    }, 15000);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (event === "SIGNED_OUT") {
        clearCustomerSession();
        showLogin();
        return;
      }

      if (
        event === "INITIAL_SESSION" ||
        event === "SIGNED_IN" ||
        event === "TOKEN_REFRESHED" ||
        event === "USER_UPDATED"
      ) {
        resolved = false;

        window.setTimeout(() => {
          if (active) verifySession(session);
        }, 0);
      }
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active || resolved) return;

      clearTimeout(timeout);

      if (error) {
        showLogin();
        return;
      }

      verifySession(data?.session);
    }).catch(() => {
      if (!active) return;
      clearTimeout(timeout);
      showLogin();
    });

    return () => {
      active = false;
      clearTimeout(timeout);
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
          color: "#fff",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: 34,
              height: 34,
              border: "3px solid rgba(255,255,255,.15)",
              borderTopColor: "#a855f7",
              borderRadius: "50%",
              animation: "moscat-spin .8s linear infinite",
              margin: "0 auto 18px",
            }}
          />
          <p>Restoring your MOSCAT session...</p>
          <style>
            {`@keyframes moscat-spin {
              to { transform: rotate(360deg); }
            }`}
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
        state={{ from: location.pathname }}
      />
    );
  }

  return children;
}
