
import React, { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabase";

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let active = true;
    let timer;

    const finish = session => {
      if (!active) return;
      clearTimeout(timer);
      setStatus(session?.user ? "ready" : "login");
    };

    timer = window.setTimeout(() => {
      if (active) setStatus("login");
    }, 12000);

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (active) finish(error ? null : data?.session);
      })
      .catch(() => finish(null));

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      finish(session);
    });

    return () => {
      active = false;
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  if (status === "loading") {
    return (
      <main style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "#090611",
        color: "#fff"
      }}>
        Restoring your MOSCAT session...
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
