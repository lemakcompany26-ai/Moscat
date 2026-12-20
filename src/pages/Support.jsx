
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  MessageCircle, Phone, Mail, Send, RefreshCw,
  ArrowLeft, Headphones, ImagePlus, X, Paperclip
} from "lucide-react";
import { supabase } from "../lib/supabase";
import "./SupportInbox.css";

const BUCKET = "moscat-support-attachments";
const MAX_FILES = 5;
const MAX_SIZE = 5 * 1024 * 1024;

function attachmentList(message) {
  const list = message?.metadata?.attachments;
  return Array.isArray(list) ? list : [];
}

export default function Support() {
  const [userId, setUserId] = useState("");
  const [messages, setMessages] = useState([]);
  const [quickReplies, setQuickReplies] = useState([]);
  const [draft, setDraft] = useState("");
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [signed, setSigned] = useState({});
  const picker = useRef(null);

  const load = useCallback(async () => {
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!auth?.user) throw new Error("Please sign in to message support.");

      setUserId(auth.user.id);

      const [m, r] = await Promise.all([
        supabase.from("moscat_support_messages")
          .select("id,user_id,sender_role,body,status,parent_id,metadata,created_at")
          .eq("user_id", auth.user.id)
          .order("created_at", { ascending: true }),

        supabase.from("moscat_support_auto_replies")
          .select("id,slot,label,body")
          .eq("is_active", true)
          .order("slot")
      ]);

      if (m.error) throw m.error;
      if (r.error) throw r.error;

      const rows = m.data || [];
      setMessages(rows);
      setQuickReplies(r.data || []);

      const paths = rows.flatMap(row =>
        attachmentList(row).map(file => file.path).filter(Boolean)
      );

      const nextSigned = {};
      for (const path of paths) {
        const { data, error } = await supabase.storage
          .from(BUCKET)
          .createSignedUrl(path, 60 * 60);

        if (!error && data?.signedUrl) {
          nextSigned[path] = data.signedUrl;
        }
      }

      setSigned(nextSigned);
      setNotice("");
    } catch (error) {
      setNotice(error.message || "Support is temporarily unavailable.");
    }
  }, []);

  useEffect(() => {
    load();

    let channel;
    let alive = true;

    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!alive || !auth?.user) return;

      channel = supabase.channel("moscat-customer-support-" + auth.user.id)
        .on("postgres_changes", {
          event: "*",
          schema: "public",
          table: "moscat_support_messages",
          filter: "user_id=eq." + auth.user.id
        }, load)
        .on("postgres_changes", {
          event: "*",
          schema: "public",
          table: "moscat_support_auto_replies"
        }, load)
        .subscribe();
    })();

    return () => {
      alive = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, [load]);

  function chooseFiles(event) {
    const selected = Array.from(event.target.files || []);
    event.target.value = "";

    const valid = [];
    for (const file of selected) {
      if (!file.type.startsWith("image/")) {
        setNotice(file.name + " is not an image.");
        continue;
      }
      if (file.size > MAX_SIZE) {
        setNotice(file.name + " is larger than 5 MB.");
        continue;
      }
      valid.push(file);
    }

    setFiles(previous => {
      const combined = [...previous, ...valid];
      if (combined.length > MAX_FILES) {
        setNotice("You can attach up to five images per message.");
      }
      return combined.slice(0, MAX_FILES);
    });
  }

  async function send(text = draft) {
    const body = String(text || "").trim();
    if ((!body && !files.length) || busy || !userId) return;

    setBusy(true);
    setNotice("");

    try {
      const uploaded = [];

      for (const file of files) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${userId}/${crypto.randomUUID()}-${safeName}`;

        const { error } = await supabase.storage
          .from(BUCKET)
          .upload(path, file, {
            contentType: file.type,
            cacheControl: "3600",
            upsert: false
          });

        if (error) throw error;

        uploaded.push({
          path,
          name: file.name,
          mime_type: file.type,
          size: file.size
        });
      }

      const { error } = await supabase
        .from("moscat_support_messages")
        .insert({
          user_id: userId,
          sender_role: "user",
          body: body || "Please see the attached image(s).",
          status: "open",
          metadata: { attachments: uploaded }
        });

      if (error) throw error;

      setDraft("");
      setFiles([]);
      await load();
    } catch (error) {
      setNotice(
        error.message ||
        "Your message could not be sent. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  const whatsapp =
    "https://wa.me/2349030108446?text=" +
    encodeURIComponent("Hello MOSCAT Support, I need assistance with my account.");

  const email =
    "mailto:support@moscat.com.ng?subject=" +
    encodeURIComponent("MOSCAT Support Request");

  return (
    <main className="mos-support-inbox">
      <header className="msi-header">
        <Link to="/dashboard" aria-label="Back to dashboard">
          <ArrowLeft />
        </Link>
        <div>
          <small>MOSCAT CUSTOMER CARE</small>
          <h1>Website Support</h1>
          <p>Send a message or attach screenshots to explain an issue.</p>
        </div>
        <span className="msi-live"><i /> LIVE</span>
      </header>

      <section className="msi-chat-card">
        <div className="msi-chat-title">
          <span><Headphones /></span>
          <div>
            <b>MOSCAT Support Team</b>
            <small>Messages and attachments are saved in your inbox.</small>
          </div>
        </div>

        <div className="msi-messages">
          {!messages.length && (
            <div className="msi-empty">
              Welcome to MOSCAT Support. Send us a message if you need help.
            </div>
          )}

          {messages.map(message => (
            <article
              key={message.id}
              className={
                "msi-message " +
                (message.sender_role === "user" ? "mine" : "theirs")
              }
            >
              <small>
                {message.sender_role === "user" ? "You" : "MOSCAT Support"}
              </small>

              <p>{message.body}</p>

              {attachmentList(message).length > 0 && (
                <div className="msi-attachment-grid">
                  {attachmentList(message).map(file => (
                    <a
                      key={file.path}
                      href={signed[file.path] || undefined}
                      target="_blank"
                      rel="noreferrer"
                      className="msi-attachment"
                    >
                      {signed[file.path] ? (
                        <img src={signed[file.path]} alt={file.name || "Support attachment"} />
                      ) : (
                        <span><Paperclip /> Loading image…</span>
                      )}
                      <small>{file.name || "Attached image"}</small>
                    </a>
                  ))}
                </div>
              )}

              <time>{new Date(message.created_at).toLocaleString()}</time>
            </article>
          ))}
        </div>

        {quickReplies.length > 0 && (
          <div className="msi-quick">
            <small>QUICK HELP</small>
            <div>
              {quickReplies.slice(0, 5).map(reply => (
                <button
                  key={reply.id}
                  type="button"
                  disabled={busy}
                  onClick={() => send(reply.body)}
                >
                  {reply.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {files.length > 0 && (
          <div className="msi-file-preview">
            {files.map((file, index) => (
              <div className="msi-file-chip" key={file.name + index}>
                <img src={URL.createObjectURL(file)} alt={file.name} />
                <span>{file.name}</span>
                <button
                  type="button"
                  onClick={() => setFiles(old => old.filter((_, i) => i !== index))}
                  aria-label={"Remove " + file.name}
                >
                  <X size={15} />
                </button>
              </div>
            ))}
          </div>
        )}

        <form
          className="msi-compose"
          onSubmit={event => {
            event.preventDefault();
            send();
          }}
        >
          <textarea
            value={draft}
            onChange={event => setDraft(event.target.value)}
            placeholder="Describe the issue you are experiencing…"
            rows={3}
            maxLength={5000}
          />

          <div className="msi-compose-actions">
            <input
              ref={picker}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={chooseFiles}
            />

            <button
              type="button"
              className="msi-attach-button"
              onClick={() => picker.current?.click()}
              disabled={busy || files.length >= MAX_FILES}
            >
              <ImagePlus size={17} />
              Add images ({files.length}/{MAX_FILES})
            </button>

            <button
              type="submit"
              disabled={busy || (!draft.trim() && !files.length)}
            >
              <Send size={17} />
              {busy ? "Sending…" : "Send message"}
            </button>
          </div>
        </form>

        {notice && <p className="msi-notice" role="status">{notice}</p>}

        <button type="button" className="msi-refresh" onClick={load}>
          <RefreshCw size={15} /> Refresh messages
        </button>
      </section>

      <section className="msi-contact">
        <h2>Other ways to contact us</h2>
        <a href={whatsapp} target="_blank" rel="noreferrer">
          <MessageCircle />
          <span><b>WhatsApp support</b><small>+234 903 010 8446</small></span>
        </a>
        <a href="tel:+2349022143559">
          <Phone />
          <span><b>Call support</b><small>+234 902 214 3559</small></span>
        </a>
        <a href={email}>
          <Mail />
          <span><b>Email support</b><small>support@moscat.com.ng</small></span>
        </a>
      </section>

      <nav className="msi-bottom-nav">
        <Link to="/dashboard">Home</Link>
        <Link to="/dashboard/transactions">History</Link>
        <Link to="/services">Services</Link>
        <Link to="/dashboard/profile">Settings</Link>
      </nav>
    </main>
  );
}
