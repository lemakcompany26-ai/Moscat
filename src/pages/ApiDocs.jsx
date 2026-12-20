
import React from "react";
import { Link } from "react-router-dom";
import {
  Copy, Code2, ShieldCheck, Zap, BookOpen,
  ArrowUpRight, Activity, LockKeyhole
} from "lucide-react";
import InnerPage from "../components/InnerPage";
import "./DeveloperPages.css";

const API_BASE =
  "https://lztxxxexbpxrkxdfxbgk.supabase.co/functions/v1/moscat-developer-api";

function CopyButton({ value }) {
  const [copied, setCopied] = React.useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy this value:", value);
    }
  }

  return (
    <button type="button" className="md-copy" onClick={copy}>
      <Copy size={14} /> {copied ? "Copied" : "Copy"}
    </button>
  );
}

function CodePanel({ title, children }) {
  return (
    <div className="md-code-panel">
      <div className="md-code-head">
        <span>{title}</span>
        <CopyButton value={children} />
      </div>
      <pre><code>{children}</code></pre>
    </div>
  );
}

export default function ApiDocs() {
  return (
    <InnerPage
      title="MOSCAT Developer API"
      desc="Base URL, authentication and the currently available endpoints."
    >
      <div className="md-page">
        <section className="md-hero">
          <div className="md-tag">
            <Code2 size={15} /> DEVELOPER DOCUMENTATION · V1
          </div>
          <h2>Build with <span>MOSCAT.</span></h2>
          <p>
            Use the MOSCAT API gateway to retrieve the active service
            catalogue and authenticated account information from your
            own backend application.
          </p>
          <div className="md-actions">
            <Link to="/dashboard/api-keys" className="md-primary">
              Manage API keys <ArrowUpRight size={16} />
            </Link>
            <a href="#md-endpoints" className="md-secondary">
              Explore endpoints
            </a>
          </div>
          <div className="md-status">
            <i /> Gateway version 1 · Current documented routes
          </div>
        </section>

        <section className="md-base-card">
          <div>
            <small>API BASE URL</small>
            <code>{API_BASE}</code>
          </div>
          <CopyButton value={API_BASE} />
        </section>

        <div className="md-grid">
          <article className="md-info-card">
            <ShieldCheck />
            <h3>Private API keys</h3>
            <p>
              Each key is linked to a MOSCAT account and stored as
              a cryptographic hash.
            </p>
          </article>
          <article className="md-info-card">
            <Zap />
            <h3>60 requests per minute</h3>
            <p>
              The current gateway enforces a per-key limit of
              60 requests per minute.
            </p>
          </article>
          <article className="md-info-card">
            <BookOpen />
            <h3>JSON responses</h3>
            <p>
              API responses use JSON with a success field and
              data or error information.
            </p>
          </article>
        </div>

        <section className="md-section" id="md-auth">
          <div className="md-section-heading">
            <small>01 · AUTHENTICATION</small>
            <h2>Authenticate your requests</h2>
            <p>
              Create a key from your MOSCAT account and send it in
              the <code>x-api-key</code> request header.
            </p>
          </div>

          <CodePanel title="HTTP headers">{`x-api-key: mos_live_YOUR_API_KEY
Accept: application/json`}</CodePanel>

          <div className="md-warning">
            <LockKeyhole size={18} />
            <p>
              Keep your secret key on your own trusted backend.
              Never place it in public website JavaScript, a mobile
              application bundle, a public repository or a shared
              screenshot. Revoke it immediately if it is exposed.
            </p>
          </div>

          <Link to="/dashboard/api-keys" className="md-inline-link">
            Generate or revoke an API key <ArrowUpRight size={15} />
          </Link>
        </section>

        <section className="md-section" id="md-endpoints">
          <div className="md-section-heading">
            <small>02 · AVAILABLE ENDPOINTS</small>
            <h2>API reference</h2>
            <p>
              These are the routes implemented by the current
              MOSCAT Developer API gateway.
            </p>
          </div>

          <article className="md-endpoint">
            <div className="md-endpoint-title">
              <span className="md-method get">GET</span>
              <code>/health</code>
              <span className="md-public">Public</span>
            </div>
            <p>
              Returns the gateway health response. No API key is required.
            </p>
            <CodePanel title="Request">{`curl "${API_BASE}/health"`}</CodePanel>
            <CodePanel title="Response example">{`{
  "success": true,
  "service": "MOSCAT Developer API",
  "status": "online",
  "version": "v1"
}`}</CodePanel>
          </article>

          <article className="md-endpoint">
            <div className="md-endpoint-title">
              <span className="md-method get">GET</span>
              <code>/v1/services</code>
              <span className="md-secure">API key required</span>
            </div>
            <p>
              Returns the active service catalogue, including each
              service slug, name, category and description.
            </p>
            <CodePanel title="Request">{`curl "${API_BASE}/v1/services" \\
  -H "x-api-key: mos_live_YOUR_API_KEY" \\
  -H "Accept: application/json"`}</CodePanel>
            <CodePanel title="Response example">{`{
  "success": true,
  "data": [
    {
      "slug": "sms-otp",
      "name": "SMS OTP",
      "category": "Verification",
      "description": "..."
    }
  ],
  "count": 1
}`}</CodePanel>
            <p className="md-note">
              The actual returned services depend on the active
              MOSCAT service catalogue.
            </p>
          </article>

          <article className="md-endpoint">
            <div className="md-endpoint-title">
              <span className="md-method get">GET</span>
              <code>/v1/me</code>
              <span className="md-secure">API key required</span>
            </div>
            <p>
              Returns the profile and wallet information belonging
              to the owner of the supplied API key.
            </p>
            <CodePanel title="Request">{`curl "${API_BASE}/v1/me" \\
  -H "x-api-key: mos_live_YOUR_API_KEY" \\
  -H "Accept: application/json"`}</CodePanel>
            <CodePanel title="Response example">{`{
  "success": true,
  "data": {
    "profile": {
      "full_name": "Your account name",
      "username": "yourusername",
      "email": "you@example.com"
    },
    "wallet": {
      "balance": 0,
      "currency": "NGN"
    }
  }
}`}</CodePanel>
          </article>
        </section>

        <section className="md-section">
          <div className="md-section-heading">
            <small>03 · RATE LIMITS AND ERRORS</small>
            <h2>Response codes</h2>
          </div>
          <div className="md-error-list">
            <div><b>200</b><span>Request successful.</span></div>
            <div><b>401</b><span>Missing, invalid or revoked API key.</span></div>
            <div><b>404</b><span>Endpoint not found.</span></div>
            <div><b>429</b><span>Per-key rate limit reached.</span></div>
            <div><b>500</b><span>Unexpected server-side error.</span></div>
          </div>
          <CodePanel title="Invalid key response">{`{
  "success": false,
  "code": "INVALID_API_KEY",
  "message": "Provide a valid, active key in the x-api-key header."
}`}</CodePanel>
        </section>

        <section className="md-roadmap">
          <small>ADDITIONAL API SERVICES</small>
          <h2>Purchase endpoints are not enabled yet.</h2>
          <p>
            SMS purchases, OTP status, email OTP orders, number
            rentals, proxy orders, bill payments, card issuance and
            eSIM purchases are not currently available through
            developer API keys. Do not send purchase requests to
            undocumented paths. These endpoints will be documented
            after their payment, provider and refund protections
            have been implemented and tested.
          </p>
          <Link to="/support">
            Contact MOSCAT support <ArrowUpRight size={15} />
          </Link>
        </section>
      </div>
    </InnerPage>
  );
}
