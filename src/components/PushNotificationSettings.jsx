
import React, { useEffect, useState } from "react";
import {
  BellRing,
  BellOff,
  Smartphone,
  ShieldCheck
} from "lucide-react";

import {
  getMoscatPushState,
  enableMoscatPush,
  disableMoscatPush
} from "../lib/pushNotifications";

export default function PushNotificationSettings() {
  const [enabled, setEnabled] = useState(false);
  const [supported, setSupported] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let alive = true;

    Promise.resolve()
      .then(() => getMoscatPushState())
      .then(state => {
        if (!alive) return;

        setSupported(Boolean(state?.supported));
        setEnabled(Boolean(state?.enabled));
      })
      .catch(error => {
        if (alive) {
          setNotice(
            error?.message ||
            "Could not check push notification settings."
          );
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  async function toggle() {
    if (busy || loading || !supported) return;

    setBusy(true);
    setNotice("");

    try {
      if (enabled) {
        await disableMoscatPush();

        setEnabled(false);
        setNotice(
          "Push notifications are disabled on this device."
        );
      } else {
        await enableMoscatPush();

        setEnabled(true);
        setNotice(
          "MOSCAT push notifications are enabled on this device."
        );
      }
    } catch (error) {
      setNotice(
        error?.message ||
        "Could not update push notification settings."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mos-push-settings">
      <style>{`
        .mos-push-settings {
          margin: 12px 0;
          padding: 16px;
          border: 1px solid #49316b;
          border-radius: 17px;
          background:
            radial-gradient(
              circle at 100% 0%,
              rgba(126,70,205,.18),
              transparent 45%
            ),
            linear-gradient(135deg,#1b1230,#100d1b);
          color: #fff;
        }

        .mps-head {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .mps-icon {
          display: grid;
          place-items: center;
          width: 43px;
          height: 43px;
          flex: 0 0 43px;
          border-radius: 14px;
          background: #30204a;
          color: #c9a5ff;
        }

        .mps-copy {
          flex: 1;
          min-width: 0;
        }

        .mps-copy b {
          display: block;
          font-size: 13px;
          font-weight: 900;
        }

        .mps-copy small {
          display: block;
          margin-top: 5px;
          color: #a99bbd;
          font-size: 10px;
          line-height: 1.55;
        }

        .mps-switch {
          position: relative;
          display: inline-flex;
          align-items: center;
          width: 55px;
          height: 32px;
          flex: 0 0 55px;
          padding: 0;
          border: 1px solid #554b60;
          border-radius: 30px;
          background: #34303a;
          cursor: pointer;
          transition:
            background .2s ease,
            border-color .2s ease;
        }

        .mps-switch::after {
          content: "";
          position: absolute;
          top: 3px;
          left: 3px;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: #fff;
          box-shadow: 0 1px 5px #0007;
          transition: transform .2s ease;
        }

        .mps-switch[aria-checked="true"] {
          background: #8b4bdf;
          border-color: #b77cff;
        }

        .mps-switch[aria-checked="true"]::after {
          transform: translateX(23px);
        }

        .mps-switch:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        .mps-switch:focus-visible {
          outline: 2px solid #d2adff;
          outline-offset: 4px;
        }

        .mps-switch-label {
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip: rect(0,0,0,0);
          white-space: nowrap;
        }

        .mps-foot {
          display: flex;
          align-items: center;
          gap: 7px;
          margin-top: 13px;
          color: #a99bbd;
          font-size: 9px;
          line-height: 1.5;
        }

        .mps-foot svg {
          flex: 0 0 auto;
        }

        .mps-notice {
          margin: 10px 0 0;
          color: #cbb4ee;
          font-size: 10px;
          line-height: 1.5;
        }

        @media (max-width: 360px) {
          .mos-push-settings {
            padding: 12px;
          }

          .mps-head {
            gap: 8px;
          }

          .mps-icon {
            width: 37px;
            height: 37px;
            flex-basis: 37px;
          }

          .mps-copy b {
            font-size: 11px;
          }
        }
      `}</style>

      <div className="mps-head">
        <span className="mps-icon">
          {enabled
            ? <BellRing size={20} />
            : <Smartphone size={20} />
          }
        </span>

        <div className="mps-copy">
          <b>Live push notifications</b>

          <small>
            {supported
              ? "Receive OTP, wallet, bills, cards, support and service alerts on this device."
              : "Push notifications are not supported by this browser."
            }
          </small>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={
            enabled
              ? "Turn off MOSCAT push notifications"
              : "Turn on MOSCAT push notifications"
          }
          className="mps-switch"
          disabled={busy || loading || !supported}
          onClick={toggle}
        >
          <span className="mps-switch-label">
            {loading
              ? "Checking"
              : busy
                ? "Updating"
                : enabled
                  ? "On"
                  : "Off"
            }
          </span>
        </button>
      </div>

      <div className="mps-foot">
        {enabled
          ? <ShieldCheck size={14} />
          : <BellOff size={14} />
        }

        {loading
          ? "Checking this device's notification status…"
          : enabled
            ? "This device is registered for MOSCAT push alerts."
            : "You control notifications on this device."
        }
      </div>

      {notice && (
        <p className="mps-notice" role="status">
          {notice}
        </p>
      )}
    </section>
  );
}
