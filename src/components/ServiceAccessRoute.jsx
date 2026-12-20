
import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useServiceAccess } from "../hooks/useServiceAccess";

export default function ServiceAccessRoute({ service, children }) {
  const { isEnabled, loading } = useServiceAccess();
  const location = useLocation();

  if (loading) {
    return (
      <main className="mos-loading">
        Checking your MOSCAT service access…
      </main>
    );
  }

  if (!isEnabled(service)) {
    return (
      <main className="mos-service-blocked">
        <div className="mos-service-blocked-icon">🔒</div>
        <h2>Service unavailable</h2>
        <p>
          This service is currently disabled for your account.
          Contact MOSCAT Support if you need assistance.
        </p>
        <a href="/dashboard">Return to dashboard</a>
      </main>
    );
  }

  return children;
}
