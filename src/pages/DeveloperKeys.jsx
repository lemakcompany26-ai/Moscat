
import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import { Copy, KeyRound, Plus, ShieldCheck, Trash2 } from "lucide-react";
import "./DeveloperPages.css";

export default function DeveloperKeys() {
  const [keys, setKeys] = useState([]);
  const [label, setLabel] = useState("My application");
  const [secret, setSecret] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState("");

  async function callApi(body) {
    const { data, error } = await supabase.functions.invoke(
      "moscat-developer-api",
      { body }
    );
    if (error) throw new Error(error.message || "API key request failed.");
    if (!data?.success) throw new Error(data?.message || "Request failed.");
    return data;
  }

  async function loadKeys() {
    setLoading(true);
    try {
      const data = await callApi({ action: "list_keys" });
      setKeys(data.keys || []);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadKeys(); }, []);

  async function createKey(event) {
    event.preventDefault();
    setWorking(true);
    setNotice("");
    setSecret("");

    try {
      const data = await callApi({
        action: "create_key",
        label: label.trim()
      });
      setSecret(data.secret);
      setNotice("Your new API key was created. Copy it now.");
      await loadKeys();
    } catch (error) {
      setNotice(error.message);
    } finally {
      setWorking(false);
    }
  }

  async function revokeKey(id) {
    if (!window.confirm("Revoke this API key? Applications using it will stop working.")) return;
    setWorking(true);
    setNotice("");
    try {
      const data = await callApi({ action: "revoke_key", key_id: id });
      setNotice(data.message || "API key revoked.");
      await loadKeys();
    } catch (error) {
      setNotice(error.message);
    } finally {
      setWorking(false);
    }
  }

  async function copySecret() {
    try {
      await navigator.clipboard.writeText(secret);
      setNotice("API key copied.");
    } catch {
      window.prompt("Copy your API key:", secret);
    }
  }

  return (
    <InnerPage
      title="Developer API keys"
      desc="Create and control API keys for your applications."
    >
      <div className="mkeys-page">
        <div className="mkeys-intro">
          <span><KeyRound /></span>
          <div>
            <h2>Your developer credentials</h2>
            <p>Keep your keys private. Revoke any key you no longer use.</p>
          </div>
        </div>

        <form className="mkeys-create" onSubmit={createKey}>
          <label htmlFor="mkeys-label">Application name</label>
          <input
            id="mkeys-label"
            value={label}
            maxLength={60}
            onChange={e => setLabel(e.target.value)}
            placeholder="e.g. My website"
          />
          <button disabled={working || !label.trim()}>
            <Plus size={17} /> {working ? "Please wait..." : "Generate API key"}
          </button>
        </form>

        {secret && (
          <section className="mkeys-secret">
            <h3><ShieldCheck size={18} /> Your new API key</h3>
            <p>This is the only time the complete key will be displayed.</p>
            <div className="mkeys-secret-value">
              <code>{secret}</code>
              <button type="button" onClick={copySecret}><Copy size={15} /> Copy</button>
            </div>
            <strong>Save this key securely before leaving this page.</strong>
          </section>
        )}

        {notice && <div className="mkeys-notice" role="status">{notice}</div>}

        <div className="mkeys-list-head">
          <h3>Your API keys</h3>
          <button type="button" onClick={loadKeys}>Refresh</button>
        </div>

        {loading ? (
          <p className="mkeys-empty">Loading your API keys...</p>
        ) : keys.length === 0 ? (
          <p className="mkeys-empty">You have not generated an API key yet.</p>
        ) : (
          <div className="mkeys-list">
            {keys.map(key => (
              <article className="mkeys-item" key={key.id}>
                <div className="mkeys-item-icon"><KeyRound size={19} /></div>
                <div className="mkeys-item-info">
                  <b>{key.label}</b>
                  <code>{key.key_prefix}••••••••</code>
                  <small>
                    Created {new Date(key.created_at).toLocaleDateString()}
                    {key.last_used_at
                      ? " · Last used " + new Date(key.last_used_at).toLocaleString()
                      : " · Not used yet"}
                  </small>
                </div>
                {key.revoked_at ? (
                  <span className="mkeys-revoked">Revoked</span>
                ) : (
                  <button
                    type="button"
                    className="mkeys-revoke"
                    disabled={working}
                    onClick={() => revokeKey(key.id)}
                  >
                    <Trash2 size={15} /> Revoke
                  </button>
                )}
              </article>
            ))}
          </div>
        )}

        <div className="mkeys-security">
          <ShieldCheck size={19} />
          <p>
            MOSCAT stores a SHA-256 hash of each API key, not the original
            secret. If you lose a key, revoke it and generate a replacement.
          </p>
        </div>
      </div>
    </InnerPage>
  );
}
