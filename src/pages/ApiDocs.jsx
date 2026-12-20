
import React from "react";
import { Link } from "react-router-dom";
import { Copy, Code2, ShieldCheck, Zap, BookOpen, ArrowUpRight } from "lucide-react";
import InnerPage from "../components/InnerPage";
import "./DeveloperPages.css";

const API_BASE = "https://lztxxxexbpxrkxdfxbgk.supabase.co/functions/v1/moscat-developer-api";

function CopyButton({ value }) {
  const [copied, setCopied] = React.useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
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
      desc="Integrate MOSCAT services into your applications."
    >
      <div className="md-page">
        <section className="md-hero">
          <div className="md-tag"><Code2 size={15} /> DEVELOPER DOCUMENTATION · V1</div>
          <h2>Build with <span>MOSCAT.</span></h2>
          <p>
            Connect your applications to the MOSCAT service catalogue and
            authenticated account resources using your own API key.
          </p>
          <div className="md-actions">
            <Link to="/dashboard/api-keys" className="md-primary">
              Manage API keys <ArrowUpRight size={16} />
            </Link>
            <a href="#md-endpoints" className="md-secondary">Explore endpoints</a>
          </div>
          <div className="md-status"><i /> API gateway deployed · Version 1</div>
        </section>

        <section className="md-base-card">
          <div>
            <small>BASE URL</small>
            <code>{API_BASE}</code>
          </div>
          <CopyButton value={API_BASE} />
        </section>

        <div className="md-grid">
          <article className="md-info-card">
            <ShieldCheck />
            <h3>API-key authentication</h3>
            <p>Each developer key belongs to one MOSCAT account. Keys are stored as hashes.</p>
          </article>
          <article className="md-info-card">
            <Zap />
            <h3>60 requests per minute</h3>
            <p>The current gateway applies a per-key limit of 60 requests per minute.</p>
          </article>
          <article className="md-info-card">
            <BookOpen />
            <h3>JSON responses</h3>
            <p>Requests return JSON with a success field and data or error information.</p>
          </article>
        </div>

        <section className="md-section" id="md-auth">
          <div className="md-section-heading">
            <small>01 · AUTHENTICATION</small>
            <h2>Authenticate your requests</h2>
            <p>Create a key from your MOSCAT account. Send it in the <code>x-api-key</code> header.</p>
          </div>
          <CodePanel title="HTTP headers">{`x-api-key: mos_live_YOUR_API_KEY
Accept: application/json`}</CodePanel>
          <div className="md-warning">
            <ShieldCheck size={18} />
            <p>
              Never put your secret key in a public website, browser JavaScript,
              GitHub repository or mobile application. Keep it on your own
              backend server. If a key is exposed, revoke it and create another.
            </p>
          </div>
          <Link to="/dashboard/api-keys" className="md-inline-link">
            Create or revoke an API key <ArrowUpRight size={15} />
          </Link>
        </section>

        <section className="md-section" id="md-endpoints">
          <div className="md-section-heading">
            <small>02 · AVAILABLE ENDPOINTS</small>
            <h2>API reference</h2>
            <p>These are the endpoints currently implemented in the deployed gateway.</p>
          </div>

          <article className="md-endpoint">
            <div className="md-endpoint-title">
              <span className="md-method get">GET</span>
              <code>/health</code>
              <span className="md-public">Public</span>
            </div>
            <p>Checks whether the MOSCAT API gateway is online. No API key is required.</p>
            <CodePanel title="Example request">{`curl "${API_BASE}/health"`}</CodePanel>
            <CodePanel title="Example response">{`{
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
            <p>Returns active service categories from the MOSCAT service catalogue.</p>
            <CodePanel title="Example request">{`curl "${API_BASE}/v1/services" \\
  -H "x-api-key: mos_live_YOUR_API_KEY" \\
  -H "Accept: application/json"`}</CodePanel>
            <CodePanel title="Example response">{`{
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
            <p className="md-note">The returned list depends on which services are active in MOSCAT.</p>
          </article>

          <article className="md-endpoint">
            <div className="md-endpoint-title">
              <span className="md-method get">GET</span>
              <code>/v1/me</code>
              <span className="md-secure">API key required</span>
            </div>
            <p>Returns the profile and wallet information for the owner of the supplied API key.</p>
            <CodePanel title="Example request">{`curl "${API_BASE}/v1/me" \\
  -H "x-api-key: mos_live_YOUR_API_KEY"`}</CodePanel>
            <CodePanel title="Example response">{`{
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
            <small>03 · RESPONSE AND ERRORS</small>
            <h2>Understand API responses</h2>
          </div>
          <div className="md-error-list">
            <div><b>200</b><span>Request successful.</span></div>
            <div><b>401</b><span>Missing, invalid or revoked API key.</span></div>
            <div><b>404</b><span>Requested endpoint does not exist.</span></div>
            <div><b>429</b><span>Rate limit exceeded. Wait before retrying.</span></div>
            <div><b>500</b><span>Unexpected server error.</span></div>
          </div>
          <CodePanel title="Error response">{`{
  "success": false,
  "code": "INVALID_API_KEY",
  "message": "Provide a valid, active key in the x-api-key header."
}`}</CodePanel>
        </section>

        <section className="md-roadmap">
          <small>INTEGRATION ROADMAP</small>
          <h2>More MOSCAT endpoints are being prepared.</h2>
          <p>
            SMS purchases, OTP status, email OTP orders, number rentals,
            proxy orders and bill payments are not enabled for external API
            keys yet. They will be documented here only after their API
            contracts and payment protections are implemented and tested.
          </p>
          <Link to="/support">Contact MOSCAT support <ArrowUpRight size={15} /></Link>
        </section>
      </div>
    </InnerPage>
  );
}
