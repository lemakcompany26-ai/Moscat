
import { Capacitor } from "@capacitor/core";
import {
  getNativePushState,
  enableNativePushNotifications,
  disableNativePushNotifications
} from "./nativePushNotifications";
import { supabase } from "./supabase";

function base64UrlToUint8Array(value) {
  const padding = "=".repeat((4 - value.length % 4) % 4);

  const base64 = (value + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const raw = window.atob(base64);

  return Uint8Array.from(
    [...raw].map(char => char.charCodeAt(0))
  );
}

export function isPushSupported() {
  if (Capacitor.isNativePlatform()) {
    return Capacitor.getPlatform() === "android";
  }

  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

export async function getMoscatPushState() {
  if (Capacitor.isNativePlatform()) {
    return getNativePushState();
  }

  if (!isPushSupported()) {
    return {
      supported: false,
      enabled: false,
      permission: "unsupported"
    };
  }

  const registration =
    await navigator.serviceWorker.getRegistration("/");

  const subscription = registration
    ? await registration.pushManager.getSubscription()
    : null;

  return {
    supported: true,
    enabled: Boolean(subscription),
    permission: Notification.permission
  };
}

export async function enableMoscatPush() {
  if (Capacitor.isNativePlatform()) {
    return enableNativePushNotifications();
  }

  if (!isPushSupported()) {
    throw new Error(
      "This browser does not support push notifications."
    );
  }

  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;

  if (!authData?.user) {
    throw new Error(
      "Please sign in to enable notifications."
    );
  }

  const permission = await Notification.requestPermission();

  if (permission !== "granted") {
    throw new Error(
      "Allow notifications in your browser settings, then try again."
    );
  }

  const registration =
    await navigator.serviceWorker.register("/sw.js", {
      scope: "/"
    });

  await navigator.serviceWorker.ready;

  let subscription =
    await registration.pushManager.getSubscription();

  if (!subscription) {
    const { data, error } =
      await supabase.functions.invoke("moscat-push", {
        body: { action: "public-key" }
      });

    if (error) throw error;

    if (!data?.configured || !data?.public_key) {
      throw new Error(
        "MOSCAT push delivery is not configured on the server."
      );
    }

    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey:
        base64UrlToUint8Array(data.public_key)
    });
  }

  const { data, error } =
    await supabase.functions.invoke("moscat-push", {
      body: {
        action: "subscribe",
        subscription: subscription.toJSON()
      }
    });

  if (error || !data?.success) {
    throw (
      error ||
      new Error(
        data?.message ||
        "Could not register this device."
      )
    );
  }

  return { enabled: true };
}

export async function disableMoscatPush() {
  if (Capacitor.isNativePlatform()) {
    return disableNativePushNotifications();
  }

  if (!isPushSupported()) {
    throw new Error(
      "This browser does not support push notifications."
    );
  }

  const registration =
    await navigator.serviceWorker.getRegistration("/");

  const subscription = registration
    ? await registration.pushManager.getSubscription()
    : null;

  if (!subscription) {
    return { enabled: false };
  }

  const { data, error } =
    await supabase.functions.invoke("moscat-push", {
      body: {
        action: "unsubscribe",
        endpoint: subscription.endpoint
      }
    });

  if (error || !data?.success) {
    throw (
      error ||
      new Error(
        data?.message ||
        "Could not disable push notifications."
      )
    );
  }

  await subscription.unsubscribe();

  return { enabled: false };
}

export async function enableOtpPush({
  orderId,
  sessionUrl
} = {}) {
  const result = await enableMoscatPush();

  return {
    ...result,
    orderId: orderId || null,
    sessionUrl: sessionUrl || null
  };
}

export async function notifyOtpMessage({
  title,
  body,
  url
} = {}) {
  if (Capacitor.isNativePlatform()) {
    window.dispatchEvent(
      new CustomEvent("moscat:otp-message", {
        detail: { title, body, url }
      })
    );

    return true;
  }

  if (
    !isPushSupported() ||
    Notification.permission !== "granted"
  ) {
    return false;
  }

  try {
    const registration =
      await navigator.serviceWorker.getRegistration("/");

    if (registration) {
      await registration.showNotification(
        title || "MOSCAT • New message",
        {
          body:
            body ||
            "A new message arrived in your OTP inbox.",
          icon: "/moscat-notification.png",
          badge: "/moscat-notification.png",
          tag: "moscat-otp-foreground",
          data: {
            url: url || window.location.pathname
          }
        }
      );
    } else if (document.visibilityState === "hidden") {
      new Notification(
        title || "MOSCAT • New message",
        {
          body:
            body ||
            "A new message arrived in your OTP inbox."
        }
      );
    }

    return true;
  } catch (error) {
    console.warn(
      "MOSCAT foreground notification fallback failed:",
      error
    );

    return false;
  }
}
