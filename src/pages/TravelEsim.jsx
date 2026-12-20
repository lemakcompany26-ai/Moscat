
import React from "react";
import { Link } from "react-router-dom";
import { Globe, Plane, Bell } from "lucide-react";
import InnerPage from "../components/InnerPage";
import "./DeveloperPages.css";

export default function TravelEsim() {
  return (
    <InnerPage
      title="Travel eSIM"
      desc="International mobile connectivity from MOSCAT."
    >
      <div className="mesim-page">
        <div className="mesim-icon"><Globe size={38} /></div>
        <span>COMING SOON</span>
        <h2>Stay connected wherever you travel.</h2>
        <p>
          MOSCAT is preparing an international eSIM service. Destination
          coverage, data packages, prices and activation instructions will
          appear here after the provider integration is ready.
        </p>
        <div className="mesim-features">
          <article><Plane /><b>Travel destinations</b><small>Country availability will be published here.</small></article>
          <article><Globe /><b>Data packages</b><small>Compare supported data plans when available.</small></article>
          <article><Bell /><b>Service updates</b><small>Contact support for availability announcements.</small></article>
        </div>
        <Link to="/support">Contact MOSCAT support</Link>
      </div>
    </InnerPage>
  );
}
