import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, CheckCircle2, Circle, Clock3, Headphones,
  Image, MessageCircle, RefreshCw, Search, Send, ShieldCheck,
  UserRound, X
} from "lucide-react";
import { adminSupabase as supabase } from "../lib/adminSupabase";
import "./AdminSupport.css";

const BUCKET = "moscat-support-attachments";

const timeLabel = value => value
  ? new Date(value).toLocaleString("en-NG", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit"
    })
  : "—";

const attachmentList = message => {
  const items = message?.metadata?.attachments;
  return Array.isArray(items) ? items : [];
};

export default function AdminSupport() {
  const [messages, setMessages] = useState([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [signed, setSigned] = useState({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setBusy(true);
    setNotice("");

    try {
      const { data, error } = await supabase
        .from("moscat_support_messages")
        .select("id,user_id,sender_role,body,status,parent_id,metadata,created_at")
        .order("created_at", { ascending: true })
        .limit(1500);

      if (error) throw error;

      const rows = data || [];
      setMessages(rows);

      const paths = [
        ...new Set(
          rows.flatMap(row =>
            attachmentList(row).map(file => file.path).filter(Boolean)
          )
        )
      ];

      const urls = {};

      for (const path of paths) {
        const { data: signedData } = await supabase.storage
          .from(BUCKET)
          .createSignedUrl(path, 60 * 60);

        if (signedData?.signedUrl) urls[path] = signedData.signedUrl;
      }

      setSigned(urls);
    } catch (error) {
      setNotice(
        error.message ||
        "Unable to load support conversations. Check administrator access."
      );
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    load();

    const channel = supabase
      .channel("moscat-admin-support-live")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "moscat_support_messages"
        },
        () => load()
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [load]);

  const conversations = useMemo(() => {
    const grouped = new Map();

    for (const message of messages) {
      if (!grouped.has(message.user_id)) {
        grouped.set(message.user_id, []);
      }
      grouped.get(message.user_id).push(message);
    }

    return [...grouped.entries()]
      .map(([userId, rows]) => {
        const last = rows[rows.length - 1];
        const hasEscalation = rows.some(
          row => row.status === "escalated_to_admin"
        );
        const resolved = last?.status === "resolved";
        const unread = rows.filter(
          row => row.sender_role === "user" &&
            row.status === "escalated_to_admin"
        ).length;

        return {
          userId,
          rows,
          last,
          hasEscalation,
          resolved,
          unread
        };
      })
      .sort((a, b) =>
        new Date(b.last?.created_at || 0) -
        new Date(a.last?.created_at || 0)
      );
  }, [messages]);

  const visible = conversations.filter(item => {
    const matchesFilter =
      filter === "all" ||
      (filter === "open" && !item.resolved) ||
      (filter === "escalated" && item.hasEscalation && !item.resolved) ||
      (filter === "resolved" && item.resolved);

    const term = search.toLowerCase();

    const matchesSearch =
      !term ||
      item.userId.toLowerCase().includes(term) ||
      item.rows.some(row => String(row.body || "").toLowerCase().includes(term));

    return matchesFilter && matchesSearch;
  });

  const active = conversations.find(item => item.userId === selectedUser);
  const activeMessages = active?.rows || [];

  async function sendReply(event) {
    event.preventDefault();

    const body = draft.trim();
    if (!body || !active || busy) return;

    setBusy(true);
    setNotice("");

    try {
      const { error } = await supabase
        .from("moscat_support_messages")
        .insert({
          user_id: active.userId,
          sender_role: "admin",
          body,
          status: "pending",
          metadata: { source: "admin_support_inbox" }
        });

      if (error) throw error;

      setDraft("");
      await load();
    } catch (error) {
      setNotice(
        error.message ||
        "The admin reply could not be sent. Check the admin insert policy."
      );
    } finally {
      setBusy(false);
    }
  }

  async function closeConversation() {
    if (!active || busy) return;

    const confirmed = window.confirm(
      "Close this MOSCAT support conversation?"
    );
    if (!confirmed) return;

    setBusy(true);
    setNotice("");

    try {
      const ids = active.rows.map(row => row.id);

      const { error } = await supabase
        .from("moscat_support_messages")
        .update({ status: "resolved" })
        .in("id", ids);

      if (error) throw error;

      setNotice("Conversation marked as resolved.");
      await load();
    } catch (error) {
      setNotice(
        error.message ||
        "Unable to close this conversation. Check admin update permissions."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mas-page">
      <header className="mas-header">
        <div className="mas-heading">
          <Link to="/admin" aria-label="Back to admin dashboard">
            <ArrowLeft size={19} />
          </Link>
          <span className="mas-heading-icon"><Headphones size={22} /></span>
          <div>
            <span>ADMIN WORKSPACE</span>
            <h1>Support inbox</h1>
            <p>Customer conversations and escalations</p>
          </div>
        </div>

        <button
          type="button"
          className="mas-refresh"
          onClick={load}
          disabled={busy}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </header>

      <section className="mas-stats">
        <div><small>ALL CONVERSATIONS</small><b>{conversations.length}</b></div>
        <div><small>OPEN</small><b>{conversations.filter(x => !x.resolved).length}</b></div>
        <div><small>ESCALATED</small><b>{conversations.filter(x => x.hasEscalation && !x.resolved).length}</b></div>
        <div><small>RESOLVED</small><b>{conversations.filter(x => x.resolved).length}</b></div>
      </section>

      {notice && <div className="mas-notice" role="status">{notice}</div>}

      <section className="mas-layout">
        <aside className="mas-list-panel">
          <div className="mas-list-heading">
            <div>
              <span>MESSAGES</span>
              <b>Customer queue</b>
            </div>
            <span className="mas-total">{visible.length}</span>
          </div>

          <label className="mas-search">
            <Search size={16} />
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search messages or user ID"
            />
          </label>

          <div className="mas-filters">
            {[
              ["all", "All"],
              ["open", "Open"],
              ["escalated", "Escalated"],
              ["resolved", "Resolved"]
            ].map(([value, label]) => (
              <button
                type="button"
                key={value}
                className={filter === value ? "active" : ""}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mas-conversation-list">
            {visible.map(item => (
              <button
                type="button"
                key={item.userId}
                className={
                  "mas-conversation " +
                  (selectedUser === item.userId ? "selected" : "")
                }
                onClick={() => setSelectedUser(item.userId)}
              >
                <span className="mas-user-icon"><UserRound size={18} /></span>
                <span className="mas-conversation-copy">
                  <b>{item.userId.slice(0, 13)}…</b>
                  <small>{item.last?.body || "No message text"}</small>
                  <time>{timeLabel(item.last?.created_at)}</time>
                </span>
                <span className="mas-conversation-state">
                  {item.resolved ? (
                    <CheckCircle2 size={16} className="resolved" />
                  ) : item.hasEscalation ? (
                    <span className="mas-escalated-dot" />
                  ) : (
                    <Circle size={13} />
                  )}
                </span>
              </button>
            ))}

            {!visible.length && (
              <div className="mas-empty-list">
                {busy ? "Loading conversations…" : "No conversations found."}
              </div>
            )}
          </div>
        </aside>

        <section className="mas-thread-panel">
          {!active ? (
            <div className="mas-thread-empty">
              <span><MessageCircle size={29} /></span>
              <b>Select a conversation</b>
              <p>Choose a customer from the queue to read and reply.</p>
            </div>
          ) : (
            <>
              <div className="mas-thread-head">
                <span className="mas-user-icon large"><UserRound size={20} /></span>
                <div>
                  <b>Customer conversation</b>
                  <small>User ID: {active.userId}</small>
                </div>
                <span className={
                  "mas-status " + (active.resolved ? "done" : "open")
                }>
                  {active.resolved ? "RESOLVED" : "OPEN"}
                </span>
                {!active.resolved && (
                  <button
                    type="button"
                    className="mas-close-button"
                    onClick={closeConversation}
                    disabled={busy}
                  >
                    <CheckCircle2 size={15} /> Close
                  </button>
                )}
              </div>

              {active.hasEscalation && !active.resolved && (
                <div className="mas-escalation-banner">
                  <Headphones size={17} />
                  This conversation has been escalated for human support.
                </div>
              )}

              <div className="mas-thread-messages">
                {activeMessages.map(message => (
                  <article
                    key={message.id}
                    className={
                      "mas-message " +
                      (message.sender_role === "admin" ? "admin" :
                        message.sender_role === "user" ? "customer" : "assistant")
                    }
                  >
                    <small>
                      {message.sender_role === "admin"
                        ? "MOSCAT ADMIN"
                        : message.sender_role === "ai"
                          ? "MOSCAT AI"
                          : "CUSTOMER"}
                    </small>

                    <p>{message.body}</p>

                    {attachmentList(message).map(file => (
                      <a
                        className="mas-attachment"
                        key={file.path}
                        href={signed[file.path] || undefined}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {file.mime_type?.startsWith("image/") &&
                        signed[file.path] ? (
                          <img src={signed[file.path]} alt={file.name} />
                        ) : (
                          <Image size={17} />
                        )}
                        <span>{file.name || "Attachment"}</span>
                      </a>
                    ))}

                    <time>{timeLabel(message.created_at)}</time>
                  </article>
                ))}
              </div>

              <form className="mas-reply" onSubmit={sendReply}>
                <textarea
                  value={draft}
                  onChange={event => setDraft(event.target.value)}
                  placeholder={
                    active.resolved
                      ? "This conversation is resolved."
                      : "Write a reply to the customer..."
                  }
                  rows={3}
                  maxLength={5000}
                  disabled={active.resolved || busy}
                />
                <button
                  type="submit"
                  disabled={active.resolved || busy || !draft.trim()}
                >
                  <Send size={16} />
                  {busy ? "Sending…" : "Send reply"}
                </button>
              </form>
            </>
          )}
        </section>
      </section>

      <footer className="mas-footer">
        <ShieldCheck size={15} />
        MOSCAT ADMIN SUPPORT · CUSTOMER MESSAGES ARE PRIVATE
      </footer>
    </main>
  );
}
