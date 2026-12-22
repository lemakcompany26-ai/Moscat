
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, Bot, CheckCircle2, CircleHelp, Headphones,
  ImagePlus, MessageCircle, Paperclip, Search, Send,
  ShieldCheck, Sparkles, Ticket, X, Zap
} from "lucide-react";
import { supabase } from "../lib/supabase";
import "./SupportInbox.css";

const BUCKET = "moscat-support-attachments";
const MAX_FILES = 5;
const MAX_SIZE = 8 * 1024 * 1024;

const FAQS = [
  {
    q: "My wallet deposit has not reflected",
    a: "Check your transaction history first. If the payment succeeded but your MOSCAT wallet was not credited, send the payment reference and receipt to support. Do not pay again until the transaction is checked."
  },
  {
    q: "I did not receive my SMS OTP",
    a: "Open your OTP order and check its status. Some platforms take time to deliver messages. If the order expires or the provider reports a problem, contact support with the order reference."
  },
  {
    q: "How do I cancel an OTP order?",
    a: "Open the active order and use its cancellation option. A refund depends on the provider confirming that the number can be cancelled and refunded."
  },
  {
    q: "My bill purchase is pending",
    a: "Keep your transaction reference and avoid repeating the purchase. MOSCAT support can help investigate a pending provider response."
  },
  {
    q: "How do I contact a human agent?",
    a: "Open a support conversation and tap I need help. Your conversation will be escalated to the MOSCAT admin support queue."
  }
];

function getAttachments(message) {
  const items = message?.metadata?.attachments;
  return Array.isArray(items) ? items : [];
}

function formatTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleTimeString("en-NG", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function formatDay(value) {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

/* Safely render AI Markdown bold markers without injecting HTML. */
function renderMessageBody(body) {
  const parts = String(body || "").split(/(\*\*[\s\S]+?\*\*)/g);

  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }

    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

export default function Support() {
  const [user, setUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [files, setFiles] = useState([]);
  const [signed, setSigned] = useState({});
  const [busy, setBusy] = useState(false);
  const [aiTyping, setAiTyping] = useState(false);
  const [notice, setNotice] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [showFaq, setShowFaq] = useState(false);

  const picker = useRef(null);
  const bottom = useRef(null);

  const escalated = messages.some(
    item => item.status === "escalated_to_admin"
  );

  const latestMessage = messages.length
    ? messages[messages.length - 1]
    : null;

  const humanReplyLatest = latestMessage?.sender_role === "admin";

  // Only trust the typing flag on the latest customer message.
  // This prevents an old typing flag from keeping the indicator visible
  // after the AI has already replied.
  const serverAiTyping =
    latestMessage?.sender_role === "user" &&
    latestMessage?.metadata?.ai_typing === true;

  const showAiTyping =
    (aiTyping || serverAiTyping) &&
    !escalated &&
    !humanReplyLatest;

  const load = useCallback(async () => {
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!auth?.user) {
        setNotice("Please sign in to use MOSCAT support.");
        return;
      }

      setUser(auth.user);

      const { data, error } = await supabase
        .from("moscat_support_messages")
        .select("id,user_id,sender_role,body,status,parent_id,metadata,created_at")
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: true });

      if (error) throw error;

      const rows = data || [];
      setMessages(rows);

      const paths = rows.flatMap(row =>
        getAttachments(row).map(file => file.path).filter(Boolean)
      );

      const uniquePaths = [...new Set(paths)];
      const signedUrls = {};

      for (const path of uniquePaths) {
        const { data: signedData } = await supabase.storage
          .from(BUCKET)
          .createSignedUrl(path, 60 * 60);

        if (signedData?.signedUrl) {
          signedUrls[path] = signedData.signedUrl;
        }
      }

      setSigned(signedUrls);
      setNotice("");
    } catch (error) {
      setNotice(error.message || "Unable to load support messages.");
    }
  }, []);

  useEffect(() => {
    load();

    let channel;
    let active = true;

    (async () => {
      const { data } = await supabase.auth.getUser();

      if (!active || !data?.user) return;

      channel = supabase
        .channel("moscat-support-customer-" + data.user.id)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "moscat_support_messages",
            filter: "user_id=eq." + data.user.id
          },
          () => load()
        )
        .subscribe();
    })();

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, [load]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatOpen, showAiTyping]);

  function chooseFiles(event) {
    const selected = Array.from(event.target.files || []);
    event.target.value = "";

    const accepted = [];

    for (const file of selected) {
      const allowed =
        file.type.startsWith("image/") ||
        file.type === "application/pdf" ||
        file.type === "text/plain";

      if (!allowed) {
        setNotice(`${file.name}: use an image, PDF or text file.`);
        continue;
      }

      if (file.size > MAX_SIZE) {
        setNotice(`${file.name}: maximum attachment size is 8 MB.`);
        continue;
      }

      accepted.push(file);
    }

    setFiles(previous => [...previous, ...accepted].slice(0, MAX_FILES));
  }

  async function sendMessage(text = draft) {
    const body = String(text || "").trim();

    if ((!body && !files.length) || busy || !user?.id) return;

    /*
     * IMPORTANT:
     * Turn on the indicator BEFORE uploads, database inserts and the
     * AI request. This makes it appear immediately after Send is tapped.
     */
    setBusy(true);
    setChatOpen(true);
    setAiTyping(true);
    setNotice("");

    try {
      const uploaded = [];

      for (const file of files) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${user.id}/${crypto.randomUUID()}-${safeName}`;

        const { error } = await supabase.storage
          .from(BUCKET)
          .upload(path, file, {
            contentType: file.type || "application/octet-stream",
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

      const { data: inserted, error } = await supabase
        .from("moscat_support_messages")
        .insert({
          user_id: user.id,
          sender_role: "user",
          body: body || "Please review my attached file.",
          status: "open",
          metadata: { attachments: uploaded }
        })
        .select("id")
        .single();

      if (error) throw error;

      setDraft("");
      setFiles([]);

      // Keep the indicator visible while the backend generates the reply.
      const { error: aiError } = await supabase.functions.invoke(
        "moscat-support-chat",
        {
          body: {
            action: "reply",
            message_id: inserted.id
          }
        }
      );

      if (aiError) {
        setNotice(
          "Your message was saved. The support assistant could not respond automatically; please refresh or request a human agent."
        );
      }

      await load();
    } catch (error) {
      setNotice(error.message || "Your message could not be sent.");
    } finally {
      // Always clear the local typing state, including upload/API failures.
      setAiTyping(false);
      setBusy(false);
    }
  }

  async function requestHuman() {
    if (busy) return;

    setBusy(true);
    setAiTyping(false);
    setNotice("");

    try {
      const { error } = await supabase.functions.invoke(
        "moscat-support-chat",
        { body: { action: "escalate" } }
      );

      if (error) throw error;

      await load();
    } catch (error) {
      setNotice(
        error.message ||
        "We could not escalate your conversation. Please try again."
      );
    } finally {
      setAiTyping(false);
      setBusy(false);
    }
  }

  const whatsapp =
    "https://wa.me/2349030108446?text=" +
    encodeURIComponent("Hello MOSCAT Support, I need assistance.");

  const email =
    "mailto:support@moscat.com.ng?subject=" +
    encodeURIComponent("MOSCAT Support Request");

  const filteredFaqs = FAQS.filter(item =>
    `${item.q} ${item.a}`.toLowerCase().includes(search.toLowerCase())
  );

  let lastDay = "";

  return (
    <main className="mos-support-inbox">
      <header className="msi-topbar">
        <Link to="/dashboard" className="msi-back" aria-label="Back">
          <ArrowLeft size={20} />
        </Link>

        <div className="msi-brand">
          <span className="msi-brand-logo">M</span>
          <div>
            <b>MOSCAT SUPPORT</b>
            <small>Help centre and customer care</small>
          </div>
        </div>

        <span className="msi-secure">
          <ShieldCheck size={15} /> SECURE
        </span>
      </header>

      {!chatOpen ? (
        <>
          <section className="msi-hero">
            <div className="msi-hero-glow" />
            <span className="msi-eyebrow">MOSCAT CUSTOMER CARE</span>
            <h1>How can we help<br />you today?</h1>
            <p>
              Get help with your wallet, OTP orders, bills and other MOSCAT
              services.
            </p>

            <div className="msi-agent-row">
              <div className="msi-avatar-stack">
                <span><Bot size={17} /></span>
                <span><Headphones size={17} /></span>
              </div>
              <div>
                <b>MOSCAT AI + Support Team</b>
                <small>AI assistance first · Human escalation available</small>
              </div>
              <span className="msi-online-dot" />
            </div>
          </section>

          <button
            className="msi-send-card"
            type="button"
            onClick={() => setChatOpen(true)}
          >
            <span className="msi-send-icon"><MessageCircle size={23} /></span>
            <span>
              <b>Send message</b>
              <small>Start a conversation with MOSCAT Support</small>
            </span>
            <span className="msi-send-arrow">→</span>
          </button>

          <section className="msi-contact-grid">
            <a href={whatsapp} target="_blank" rel="noreferrer">
              <MessageCircle size={19} />
              <span><b>WhatsApp</b><small>Chat with support</small></span>
            </a>
            <a href={email}>
              <Paperclip size={19} />
              <span><b>Email</b><small>Send us an email</small></span>
            </a>
          </section>

          <section className="msi-help-section">
            <div className="msi-section-heading">
              <div>
                <span>HELP CENTRE</span>
                <h2>Frequently asked questions</h2>
              </div>
              <button type="button" onClick={() => setShowFaq(v => !v)}>
                {showFaq ? "Hide" : "View all"}
              </button>
            </div>

            <label className="msi-search">
              <Search size={17} />
              <input
                value={search}
                onChange={event => {
                  setSearch(event.target.value);
                  setShowFaq(true);
                }}
                placeholder="Search for help..."
              />
            </label>

            {showFaq && (
              <div className="msi-faq-list">
                {filteredFaqs.map(item => (
                  <details key={item.q}>
                    <summary>{item.q}</summary>
                    <p>{item.a}</p>
                  </details>
                ))}
                {!filteredFaqs.length && (
                  <p className="msi-muted">No matching help articles.</p>
                )}
              </div>
            )}
          </section>

          <section className="msi-help-note">
            <Sparkles size={18} />
            <span>
              <b>Need more help?</b>
              <small>Send a message and MOSCAT AI will assist you first.</small>
            </span>
          </section>
        </>
      ) : (
        <section className="msi-chat-screen">
          <div className="msi-chat-head">
            <button
              type="button"
              className="msi-chat-back"
              onClick={() => setChatOpen(false)}
            >
              <ArrowLeft size={18} />
            </button>

            <span className="msi-chat-avatar"><Bot size={22} /></span>
            <div>
              <b>MOSCAT AI Assistant</b>
              <small><i /> Support assistant</small>
            </div>
            <button type="button" className="msi-chat-refresh" onClick={load}>
              ↻
            </button>
          </div>

          <div className="msi-chat-status">
            {escalated ? (
              <>
                <Headphones size={15} />
                Your conversation has been escalated to human support.
              </>
            ) : (
              <>
                <Zap size={15} />
                MOSCAT AI is ready to help. Ask your question below.
              </>
            )}
          </div>

          <div className="msi-chat-messages">
            {!messages.length && (
              <div className="msi-ai-welcome">
                <span><Bot size={24} /></span>
                <b>Hello! Welcome to MOSCAT Support.</b>
                <p>
                  Tell me what you need help with. I can assist with wallet
                  deposits, OTP orders, bills and other MOSCAT services.
                </p>
              </div>
            )}

            {messages.map(message => {
              const day = formatDay(message.created_at);
              const showDay = day !== lastDay;
              lastDay = day;

              const mine = message.sender_role === "user";
              const ai = message.sender_role === "ai";

              return (
                <React.Fragment key={message.id}>
                  {showDay && <div className="msi-day-divider">{day}</div>}

                  <article className={`msi-bubble ${mine ? "mine" : "theirs"}`}>
                    <small>
                      {mine ? "You" : ai ? "MOSCAT AI" : "MOSCAT Support"}
                    </small>
                    <p>{renderMessageBody(message.body)}</p>

                    {getAttachments(message).length > 0 && (
                      <div className="msi-attachment-grid">
                        {getAttachments(message).map(file => (
                          <a
                            key={file.path}
                            href={signed[file.path] || undefined}
                            target="_blank"
                            rel="noreferrer"
                            className="msi-attachment"
                          >
                            {signed[file.path] &&
                            file.mime_type?.startsWith("image/") ? (
                              <img src={signed[file.path]} alt={file.name} />
                            ) : (
                              <span className="msi-file-link">
                                <Paperclip size={17} />
                                {file.name || "Attachment"}
                              </span>
                            )}
                            <small>{file.name || "Attachment"}</small>
                          </a>
                        ))}
                      </div>
                    )}

                    <time>{formatTime(message.created_at)}</time>
                  </article>
                </React.Fragment>
              );
            })}

            {showAiTyping && (
              <div
                className="msi-ai-typing"
                role="status"
                aria-live="polite"
                aria-label="MOSCAT AI is typing"
              >
                <span className="msi-typing-avatar">
                  <Bot size={19} />
                </span>
                <span className="msi-typing-content">
                  <strong>MOSCAT AI is typing…</strong>
                  <small>Preparing a helpful response</small>
                </span>
                <span className="msi-typing-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
            )}

            <div ref={bottom} />
          </div>

          {escalated && (
            <div className="msi-escalated-banner">
              <CheckCircle2 size={17} />
              <span>
                <b>Human support requested</b>
                <small>Your messages are now in the admin support queue.</small>
              </span>
            </div>
          )}

          {!escalated && messages.length > 0 && (
            <button
              type="button"
              className="msi-human-button"
              onClick={requestHuman}
              disabled={busy}
            >
              <Headphones size={17} />
              {busy ? "Requesting support…" : "I need help from a human"}
            </button>
          )}

          {files.length > 0 && (
            <div className="msi-file-preview">
              {files.map((file, index) => (
                <div className="msi-file-chip" key={file.name + index}>
                  <Paperclip size={15} />
                  <span>{file.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setFiles(old => old.filter((_, i) => i !== index))
                    }
                    aria-label={`Remove ${file.name}`}
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form
            className="msi-compose"
            onSubmit={event => {
              event.preventDefault();
              sendMessage();
            }}
          >
            <input
              ref={picker}
              type="file"
              accept="image/*,.pdf,.txt"
              multiple
              hidden
              onChange={chooseFiles}
            />

            <button
              type="button"
              className="msi-attach-button"
              onClick={() => picker.current?.click()}
              disabled={busy || files.length >= MAX_FILES}
              aria-label="Attach file"
            >
              <ImagePlus size={19} />
            </button>

            <textarea
              value={draft}
              onChange={event => setDraft(event.target.value)}
              placeholder="Write your message..."
              rows={1}
              maxLength={5000}
            />

            <button
              type="submit"
              className="msi-send-button"
              disabled={busy || (!draft.trim() && !files.length)}
              aria-label="Send message"
            >
              <Send size={18} />
            </button>
          </form>
        </section>
      )}

      {notice && <div className="msi-notice" role="status">{notice}</div>}

      <nav className="msi-bottom-nav">
        <Link to="/dashboard"><span>⌂</span>Home</Link>
        <button type="button" onClick={() => setChatOpen(true)}>
          <Ticket size={17} />Tickets
        </button>
        <button
          type="button"
          onClick={() => {
            setChatOpen(false);
            setShowFaq(true);
          }}
        >
          <CircleHelp size={17} />Help
        </button>
      </nav>
    </main>
  );
}
