
import React, { useCallback, useEffect, useState } from "react";
import {
  Bell, Wallet, Shield, MessageCircle, Receipt,
  CheckCircle2
} from "lucide-react";
import { supabase } from "../lib/supabase";
import InnerPage from "../components/InnerPage";

const formatDate = value =>
  value
    ? new Date(value).toLocaleString("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      })
    : "";

function NoticeIcon({ category }) {
  const value = String(category || "").toLowerCase();

  if (value.includes("wallet") || value.includes("deposit")) {
    return <Wallet size={19} />;
  }

  if (value.includes("support")) {
    return <MessageCircle size={19} />;
  }

  if (value.includes("security") || value.includes("account")) {
    return <Shield size={19} />;
  }

  return <Receipt size={19} />;
}

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setMessage("");

    try {
      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        throw new Error("Please sign in to view notifications.");
      }

      const { data, error } = await supabase
        .from("moscat_notifications")
        .select(
          "id,title,body,category,reference_id,is_read,metadata,created_at"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(200);

      if (error) throw error;

      setItems(data || []);
    } catch (error) {
      setMessage(
        error.message || "Could not load notifications."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();

    let channel;
    let alive = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!alive || !data?.user) return;

      channel = supabase
        .channel(
          "moscat-notifications-page-" + data.user.id
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "moscat_notifications",
            filter: "user_id=eq." + data.user.id
          },
          load
        )
        .subscribe();
    });

    return () => {
      alive = false;

      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [load]);

  const unread = items.filter(item => !item.is_read).length;

  async function markRead(item) {
    if (item.is_read || busy) return;

    setBusy(item.id);

    try {
      const { error } = await supabase
        .from("moscat_notifications")
        .update({ is_read: true })
        .eq("id", item.id);

      if (error) throw error;

      setItems(old =>
        old.map(row =>
          row.id === item.id
            ? { ...row, is_read: true }
            : row
        )
      );
    } catch (error) {
      setMessage(
        "Could not mark notification as read: " +
        error.message
      );
    } finally {
      setBusy("");
    }
  }

  async function markAllRead() {
    if (!unread || busy) return;

    setBusy("all");

    try {
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error("Your session has expired.");
      }

      const { error } = await supabase
        .from("moscat_notifications")
        .update({ is_read: true })
        .eq("user_id", user.id)
        .eq("is_read", false);

      if (error) throw error;

      setItems(old =>
        old.map(item => ({
          ...item,
          is_read: true
        }))
      );
    } catch (error) {
      setMessage(
        "Could not mark notifications as read: " +
        error.message
      );
    } finally {
      setBusy("");
    }
  }

  return (
    <InnerPage
      title="Notifications"
      desc="Wallet activity, service updates and support replies."
    >
      <div className="mos-notifications">
        <style>{`
          .mos-notifications {
            color: #fff;
          }

          .mn-summary {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            margin: 14px 0;
            padding: 16px;
            border: 1px solid #39275d;
            border-radius: 15px;
            background: linear-gradient(
              140deg,
              #1b1233,
              #100d1e
            );
          }

          .mn-summary small {
            display: block;
            color: #b9a7d6;
            font-size: 10px;
            font-weight: 800;
            letter-spacing: 1px;
          }

          .mn-summary strong {
            display: block;
            margin-top: 5px;
            font-size: 25px;
          }

          .mn-unread {
            color: #ff6078;
          }

          .mn-mark-all {
            padding: 9px 11px;
            border: 1px solid #7043a7;
            border-radius: 10px;
            background: #291641;
            color: #e6d2ff;
            font-size: 10px;
            font-weight: 850;
          }

          .mn-list {
            display: grid;
            gap: 10px;
          }

          .mn-card {
            display: flex;
            align-items: flex-start;
            gap: 12px;
            padding: 14px;
            border: 1px solid #332748;
            border-radius: 14px;
            background: #151020;
          }

          .mn-card.unread {
            border-color: #a43b58;
            background: linear-gradient(
              130deg,
              #211321,
              #151020
            );
          }

          .mn-icon {
            width: 39px;
            height: 39px;
            flex: 0 0 39px;
            display: grid;
            place-items: center;
            border-radius: 12px;
            background: #352354;
            color: #d8b9ff;
          }

          .mn-card.unread .mn-icon {
            background: #512034;
            color: #ff8ba1;
          }

          .mn-content {
            flex: 1;
            min-width: 0;
          }

          .mn-title {
            display: flex;
            align-items: center;
            gap: 7px;
            flex-wrap: wrap;
            color: #fff;
            font-size: 12px;
            font-weight: 900;
          }

          .mn-dot {
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: #ff526d;
          }

          .mn-body {
            margin: 6px 0;
            color: #c1b8d0;
            font-size: 11px;
            line-height: 1.6;
            overflow-wrap: anywhere;
          }

          .mn-date {
            color: #82778f;
            font-size: 9px;
          }

          .mn-read {
            margin-top: 8px;
            padding: 5px 8px;
            border: 1px solid #513b70;
            border-radius: 7px;
            background: #21172e;
            color: #d9c5f5;
            font-size: 9px;
            font-weight: 800;
          }

          .mn-empty {
            padding: 40px 15px;
            text-align: center;
            border: 1px solid #332748;
            border-radius: 15px;
            background: #151020;
          }

          .mn-empty svg {
            color: #a47bd6;
          }

          .mn-empty b {
            display: block;
            margin-top: 10px;
            font-size: 13px;
          }

          .mn-empty p {
            color: #a69ab7;
            font-size: 11px;
          }

          .mn-error {
            margin: 10px 0;
            padding: 11px;
            border: 1px solid #7d3345;
            border-radius: 10px;
            background: #321522;
            color: #ffb5c2;
            font-size: 11px;
          }
        `}</style>

        {message && (
          <div className="mn-error" role="alert">
            {message}
          </div>
        )}

        <div className="mn-summary">
          <div>
            <small>UNREAD NOTIFICATIONS</small>
            <strong className="mn-unread">
              {unread}
            </strong>
          </div>

          <button
            className="mn-mark-all"
            disabled={!unread || !!busy}
            onClick={markAllRead}
          >
            {busy === "all"
              ? "Updating…"
              : "✓ Mark all read"}
          </button>
        </div>

        {loading ? (
          <div className="mn-empty">
            Loading your notifications…
          </div>
        ) : !items.length ? (
          <div className="mn-empty">
            <Bell size={30} />
            <b>You're all caught up</b>
            <p>
              Wallet updates, service changes and support
              replies will appear here.
            </p>
          </div>
        ) : (
          <div className="mn-list">
            {items.map(item => (
              <article
                className={
                  `mn-card ${item.is_read ? "" : "unread"}`
                }
                key={item.id}
              >
                <span className="mn-icon">
                  <NoticeIcon category={item.category} />
                </span>

                <div className="mn-content">
                  <div className="mn-title">
                    {!item.is_read && (
                      <i className="mn-dot" />
                    )}
                    {item.title}
                  </div>

                  <p className="mn-body">
                    {item.body}
                  </p>

                  <small className="mn-date">
                    {formatDate(item.created_at)}
                  </small>

                  {!item.is_read && (
                    <div>
                      <button
                        className="mn-read"
                        disabled={!!busy}
                        onClick={() => markRead(item)}
                      >
                        {busy === item.id
                          ? "Updating…"
                          : "Mark as read"}
                      </button>
                    </div>
                  )}
                </div>

                {item.is_read && (
                  <CheckCircle2
                    size={15}
                    color="#52d99a"
                  />
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </InnerPage>
  );
}
