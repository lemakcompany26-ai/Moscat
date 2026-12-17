
import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

export default function AdminRoute({ children }) {
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let active = true;

    async function check() {
      const { data, error } = await supabase.auth.getUser();
      if (!active) return;

      if (error || !data.user) {
        setStatus("login");
      } else {
        setStatus(data.user.app_metadata?.role === "admin" ? "admin" : "denied");
      }
    }

    check();
    const { data: listener } = supabase.auth.onAuthStateChange(() => check());

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  if (status === "loading") return <p className="mos-loading">Checking admin access…</p>;
  if (status === "login") return <Navigate to="/login" replace />;
  if (status === "denied") return <main className="mos-service-page"><h1>Admin access required</h1></main>;

  return children;
}
