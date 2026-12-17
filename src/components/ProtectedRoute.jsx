
import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

export default function ProtectedRoute({ children }) {
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let active = true;

    async function check() {
      const { data, error } = await supabase.auth.getUser();
      if (!active) return;
      setStatus(!error && data.user ? "ready" : "login");
    }

    check();
    const { data: listener } = supabase.auth.onAuthStateChange(() => check());

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  if (status === "loading") return <p className="mos-loading">Checking your MOSCAT session…</p>;
  if (status === "login") return <Navigate to="/login" replace />;

  return children;
}
