
import React from "react";
import { Link } from "react-router-dom";
import { Lock, ArrowLeft } from "lucide-react";
import { useServiceAccess } from "../hooks/useServiceAccess";

export default function ServiceAccessRoute({ service, children }) {
  const { isEnabled, loading } = useServiceAccess();

  if (loading) {
    return (
      <main className="mos-service-blocked">
        <div className="mos-service-blocked-icon">◌</div>
        <p>Checking your MOSCAT service permissions…</p>
      </main>
    );
  }

  if (!isEnabled(service)) {
    return (
      <main className="mos-service-blocked">
        <div className="mos-service-blocked-icon">
          <Lock size={30} />
        </div>
        <h2>Service unavailable</h2>
        <p>
          This service has been disabled for your MOSCAT account.
          You cannot open or purchase from it until an administrator
          enables access again.
        </p>
        <Link to="/dashboard">
          <ArrowLeft size={16} /> Return to dashboard
        </Link>
      </main>
    );
  }

  return children;
}
