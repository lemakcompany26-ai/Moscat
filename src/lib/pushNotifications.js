import { supabase } from "./supabase";

const PUSH_SUBSCRIBE_ENDPOINT = "/api/push/subscribe";

const getVapidPublicKey = () =>
  String(import.meta.env.VITE_VAPID_PUBLIC_KEY || "").trim();

const urlBase64ToUint8Array = value => {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = `${value}${padding}`.replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);

  for (let index = 0; index < raw.length; index += 1) {
    output[index] = raw.charCodeAt(index);
  }

  return output;
};

export async function registerOtpServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    throw new Error("This browser does not support service-worker notifications.");
  }

  if (!window.isSecureContext) {
    throw new Error("Push notifications require HTTPS.");
  }

  return navigator.serviceWorker.register("/sw.js", { scope: "/" });
}

export async function enableOtpPush({ orderId, sessionUrl } = {}) {
  if (!("Notification" in window)) {
    throw new Error("This browser does not support notifications.");
  }

  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError) throw sessionError;

  const accessToken = sessionData?.session?.access_token;

  if (!accessToken) {
    throw new Error("Please sign in again before enabling notifications.");
  }

  const permission = await Notification.requestPermission();

  if (permission !== "granted") {
    throw new Error("Notification permission was not granted. Check your browser settings.");
  }

  const publicKey = getVapidPublicKey();

  if (!publicKey) {
    throw new Error("Push setup is incomplete: VITE_VAPID_PUBLIC_KEY is not configured.");
  }

  const registration = await registerOtpServiceWorker();

  const subscription =
    (await registration.pushManager.getSubscription()) ||
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey)
    }));

  const response = await fetch(PUSH_SUBSCRIBE_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`
    },
    credentials: "same-origin",
    body: JSON.stringify({
      subscription: subscription.toJSON(),
      orderId: orderId || null,
      sessionUrl: sessionUrl || window.location.pathname
    })
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.success !== true) {
    throw new Error(result.message || "The notification subscription could not be saved.");
  }

  return subscription;
}

export async function notifyOtpMessage({ title, body, url } = {}) {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return false;
  }

  const targetUrl = url || window.location.pathname;

  try {
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.getRegistration("/");

      if (registration?.active) {
        await registration.showNotification(title || "New MOSCAT message", {
          body: body || "A new verification message has arrived.",
          icon: "/favicon.ico",
          badge: "/favicon.ico",
          tag: `moscat-otp-${Date.now()}`,
          renotify: false,
          data: { url: targetUrl }
        });
        return true;
      }
    }

    const notification = new Notification(title || "New MOSCAT message", {
      body: body || "A new verification message has arrived.",
      icon: "/favicon.ico",
      tag: `moscat-otp-${Date.now()}`
    });

    notification.onclick = () => {
      window.focus();
      window.location.assign(targetUrl);
      notification.close();
    };

    return true;
  } catch {
    return false;
  }
}
