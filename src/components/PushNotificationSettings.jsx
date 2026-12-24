import React, { useEffect, useState } from "react";
import { BellRing, BellOff, Smartphone, ShieldCheck } from "lucide-react";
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

    getMoscatPushState()
      .then(state => {
        if (!alive) return;
        setSupported(state.supported);
        setEnabled(state.enabled);
      })
      .catch(error => {
        if (alive) setNotice(error.message || "Could not check push settings.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  async function toggle() {
    if (busy || !supported) return;

    setBusy(true);
    setNotice("");

    try {
      if (enabled) {
        await disableMoscatPush();
        setEnabled(false);
        setNotice("Push notifications are disabled on this device.");
      } else {
        await enableMoscatPush();
        setEnabled(true);
        setNotice("MOSCAT push notifications are now enabled on this device.");
      }
    } catch (error) {
      setNotice(error.message || "Could not update push notification settings.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mos-push-settings">
      <style>{`
        .mos-push-settings{
          margin:12px 0;padding:15px;border:1px solid #49316b;
          border-radius:16px;background:
          radial-gradient(circle at 100% 0%,rgba(126,70,205,.18),transparent 45%),
          linear-gradient(135deg,#1b1230,#100d1b);
          color:#fff;
        }
        .mps-head{display:flex;align-items:center;gap:11px}
        .mps-icon{
          display:grid;place-items:center;width:42px;height:42px;flex:none;
          border-radius:13px;background:#30204a;color:#c9a5ff;
        }
        .mps-copy{flex:1;min-width:0}
        .mps-copy b{display:block;font-size:12px;font-weight:900}
        .mps-copy small{display:block;margin-top:4px;color:#a99bbd;font-size:10px;line-height:1.5}
        .mps-toggle{
          min-width:86px;padding:10px 12px;border:1px solid #8050b4;
          border-radius:10px;background:#392052;color:#fff;
          font-size:10px;font-weight:900;
        }
        .mps-toggle.enabled{border-color:#258d65;background:#123b2d;color:#80f0b8}
        .mps-toggle:disabled{opacity:.55}
        .mps-foot{display:flex;align-items:center;gap:6px;margin-top:12px;color:#9e91af;font-size:9px}
        .mps-notice{margin:10px 0 0;color:#bfa8df;font-size:10px;line-height:1.5}
      `}</style>

      <div className="mps-head">
        <span className="mps-icon">
          {enabled ? <BellRing size={20}/> : <Smartphone size={20}/>}
        </span>

        <div className="mps-copy">
          <b>Live push notifications</b>
          <small>
            {supported
              ? "Receive OTP, wallet, bills, cards, support and service alerts on this device."
              : "Push notifications are not supported by this browser."}
          </small>
        </div>

        <button
          type="button"
          className={`mps-toggle ${enabled ? "enabled" : ""}`}
          disabled={busy || loading || !supported}
          onClick={toggle}
        >
          {loading ? "Checking…" : busy ? "Please wait…" : enabled ? "Turn off" : "Enable"}
        </button>
      </div>

      <div className="mps-foot">
        {enabled ? <ShieldCheck size={13}/> : <BellOff size={13}/>}
        {enabled ? "This device is registered for MOSCAT push alerts." : "You control notifications on this device."}
      </div>

      {notice && <p className="mps-notice" role="status">{notice}</p>}
    </section>
  );
}
