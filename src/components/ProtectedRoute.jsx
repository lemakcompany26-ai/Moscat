
import React, { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabase";

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let active = true;
    let resolved = false;

    const finishInitialCheck = (session) => {
      if (!active || resolved) return;

      resolved = true;
      clearTimeout(timer);
      setStatus(session?.user ? "ready" : "login");
    };

    const timer = window.setTimeout(() => {
      if (active && !resolved) {
        resolved = true;
        setStatus("login");
      }
    }, 15000);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (event === "INITIAL_SESSION") {
        finishInitialCheck(session);
        return;
      }

      if (event === "SIGNED_OUT") {
        resolved = true;
        clearTimeout(timer);
        setStatus("login");
        return;
      }

      if (
        event === "SIGNED_IN" ||
        event === "TOKEN_REFRESHED" ||
        event === "USER_UPDATED"
      ) {
        resolved = true;
        clearTimeout(timer);
        setStatus(session?.user ? "ready" : "login");
      }
    });

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;

        finishInitialCheck(error ? null : data?.session);
      })
      .catch(() => {
        finishInitialCheck(null);
      });

    return () => {
      active = false;
      clearTimeout(timer);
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
                to { transform: rotate(360deg); }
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
        state={{ from: location.pathname }}
      />
    );
  }

  return children;
}
