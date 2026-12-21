import React from "react";
import {Link} from "react-router-dom";
import {
 Copy,
 Code2,
 ShieldCheck,
 Zap,
 BookOpen,
 ArrowUpRight,
 LockKeyhole,
 Webhook
} from "lucide-react";
import InnerPage from "../components/InnerPage";
import "./DeveloperPages.css";

const API_BASE=(
 import.meta.env.VITE_MOSCAT_API_BASE_URL||
 "https://lztxxxexbpxrkxdfxbgk.supabase.co/functions/v1/moscat-developer-api"
).replace(/\/+$/,"");

function CopyButton({value,label="Copy"}){
 const [copied,setCopied]=React.useState(false);

 async function copy(){
  try{
   await navigator.clipboard.writeText(value);
   setCopied(true);
   window.setTimeout(()=>setCopied(false),1600);
  }catch{
   window.prompt("Copy this text:",value);
  }
 }

 return (
  <button type="button" className="md-copy" onClick={copy}>
   <Copy size={14}/>
   {copied?"Copied":label}
  </button>
 );
}

function CodePanel({title,children}){
 return (
  <div className="md-code-panel">
   <div className="md-code-head">
    <span>{title}</span>
    <CopyButton value={children}/>
   </div>
   <pre><code>{children}</code></pre>
  </div>
 );
}

export default function ApiDocs(){
 const pageRef=React.useRef(null);

 async function copyWholePage(){
  const value=pageRef.current?.innerText||
   "MOSCAT Developer API documentation";

  try{
   await navigator.clipboard.writeText(value);
   window.alert("Complete MOSCAT API documentation copied.");
  }catch{
   window.prompt("Copy the complete documentation:",value);
  }
 }

 return (
  <InnerPage
   title="MOSCAT Developer API"
   desc="Complete API guide, authentication, endpoints and integration examples."
  >
   <div
    className="md-page"
    ref={pageRef}
    id="moscat-api-doc-content"
   >

    <section className="md-hero">
     <div className="md-tag">
      <Code2 size={15}/>
      DEVELOPER DOCUMENTATION · V1
     </div>

     <h2>Build with <span>MOSCAT.</span></h2>

     <p>
      Integrate your application with MOSCAT using authenticated
      JSON endpoints. This guide identifies live routes separately
      from services whose public purchase endpoints are still
      being implemented.
     </p>

     <div className="md-actions">
      <Link to="/dashboard/api-keys" className="md-primary">
       Manage API keys
       <ArrowUpRight size={16}/>
      </Link>

      <a href="#md-endpoints" className="md-secondary">
       Explore endpoints
      </a>

      <button
       type="button"
       className="md-secondary"
       onClick={copyWholePage}
      >
       <Copy size={15}/>
       Copy full documentation
      </button>
     </div>

     <div className="md-status">
      <i/>
      Gateway online · Version 1
     </div>
    </section>

    <section className="md-base-card">
     <div>
      <small>API BASE URL · TEMPORARY GATEWAY</small>
      <code>{API_BASE}</code>
     </div>
     <CopyButton value={API_BASE}/>
    </section>

    <div className="md-grid">
     <article className="md-info-card">
      <ShieldCheck/>
      <h3>Private API keys</h3>
      <p>
       Keys are generated after account-password verification
       and stored as SHA-256 hashes.
      </p>
     </article>

     <article className="md-info-card">
      <Zap/>
      <h3>60 requests per minute</h3>
      <p>
       The current gateway applies a per-key rolling
       60-second request limit.
      </p>
     </article>

     <article className="md-info-card">
      <BookOpen/>
      <h3>JSON responses</h3>
      <p>
       Responses include success, data or an error code
       and message.
      </p>
     </article>
    </div>

    <section className="md-section" id="md-auth">
     <div className="md-section-heading">
      <small>01 · AUTHENTICATION</small>
      <h2>Authenticate your requests</h2>
      <p>
       Create a key in your MOSCAT dashboard and send it
       in the <code>x-api-key</code> request header.
      </p>
     </div>

     <CodePanel title="HTTP headers">{`x-api-key: mos_live_YOUR_API_KEY
Accept: application/json`}</CodePanel>

     <div className="md-warning">
      <LockKeyhole size={18}/>
      <p>
       Keep the API secret on your own trusted server.
       Never include it in public website JavaScript,
       mobile app bundles, public repositories or screenshots.
       If exposed, regenerate it immediately.
      </p>
     </div>

     <Link
      to="/dashboard/api-keys"
      className="md-inline-link"
     >
      Generate or regenerate an API key
      <ArrowUpRight size={15}/>
     </Link>
    </section>

    <section className="md-section" id="md-endpoints">
     <div className="md-section-heading">
      <small>02 · LIVE ENDPOINTS</small>
      <h2>API reference</h2>
      <p>
       Only the following public resource routes are currently
       implemented in this gateway.
      </p>
     </div>

     <article className="md-endpoint">
      <div className="md-endpoint-title">
       <span className="md-method get">GET</span>
       <code>/health</code>
       <span className="md-public">Public</span>
      </div>

      <p>
       Returns gateway health and version. No API key is required.
      </p>

      <CodePanel title="Request">
       {`curl "${API_BASE}/health"`}
      </CodePanel>

      <CodePanel title="Response">
       {`{
  "success": true,
  "service": "MOSCAT Developer API",
  "status": "online",
  "version": "v1"
}`}
      </CodePanel>
     </article>

     <article className="md-endpoint">
      <div className="md-endpoint-title">
       <span className="md-method get">GET</span>
       <code>/v1/services</code>
       <span className="md-secure">API key required</span>
      </div>

      <p>
       Returns active MOSCAT service catalogue entries.
      </p>

      <CodePanel title="Request">
       {`curl "${API_BASE}/v1/services" \\
  -H "x-api-key: mos_live_YOUR_API_KEY" \\
  -H "Accept: application/json"`}
      </CodePanel>

      <CodePanel title="Response example">
       {`{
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
}`}
      </CodePanel>

      <p className="md-note">
       Returned rows are determined by the active MOSCAT
       service catalogue.
      </p>
     </article>

     <article className="md-endpoint">
      <div className="md-endpoint-title">
       <span className="md-method get">GET</span>
       <code>/v1/me</code>
       <span className="md-secure">API key required</span>
      </div>

      <p>
       Returns the profile and wallet record associated
       with the API-key owner.
      </p>

      <CodePanel title="Request">
       {`curl "${API_BASE}/v1/me" \\
  -H "x-api-key: mos_live_YOUR_API_KEY" \\
  -H "Accept: application/json"`}
      </CodePanel>

      <CodePanel title="Response example">
       {`{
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
}`}
      </CodePanel>
     </article>
    </section>

    <section className="md-section">
     <div className="md-section-heading">
      <small>03 · WEBHOOK CONFIGURATION</small>
      <h2>Register your webhook URL</h2>
      <p>
       Open Developer API keys, enter an HTTPS endpoint
       and save it against the selected key.
      </p>
     </div>

     <div className="md-warning">
      <Webhook size={18}/>
      <p>
       Webhook URL registration is available, but event
       delivery and signature verification are not yet enabled.
       Do not rely on it for payment, order or refund
       notifications until the event system is released.
      </p>
     </div>
    </section>

    <section className="md-section">
     <div className="md-section-heading">
      <small>04 · ERRORS AND LIMITS</small>
      <h2>Response codes</h2>
     </div>

     <div className="md-error-list">
      <div><b>200</b><span>Request successful.</span></div>
      <div><b>401</b><span>Missing, invalid or revoked API key.</span></div>
      <div><b>404</b><span>Unknown endpoint.</span></div>
      <div><b>429</b><span>Per-key request limit reached.</span></div>
      <div><b>500</b><span>Unexpected server-side failure.</span></div>
     </div>

     <CodePanel title="Invalid API key response">
      {`{
  "success": false,
  "code": "INVALID_API_KEY",
  "message": "Provide a valid, active key in the x-api-key header."
}`}
     </CodePanel>

     <CodePanel title="Rate limit response">
      {`{
  "success": false,
  "code": "RATE_LIMITED",
  "message": "Limit is 60 requests per minute. Retry shortly."
}`}
     </CodePanel>
    </section>

    <section className="md-roadmap">
     <small>ADDITIONAL SERVICE ENDPOINTS · NOT LIVE YET</small>

     <h2>Purchase API is the next integration phase.</h2>

     <p>
      The current gateway does not yet expose public purchase
      routes for SMS OTP, number rentals, email OTP, residential
      proxies, airtime, data, electricity, betting or virtual cards.
      Those routes must be connected to existing MOSCAT service
      backends with API-key ownership checks, atomic wallet debit,
      idempotency, provider callbacks, refund/cancellation handling
      and transaction receipts before developers can use them.
      No undocumented purchase URL should be called.
     </p>

     <p>
      Provider credentials stay server-side and are never returned
      to API customers.
     </p>

     <Link to="/support">
      Contact MOSCAT support
      <ArrowUpRight size={15}/>
     </Link>
    </section>

   </div>
  </InnerPage>
 );
}
