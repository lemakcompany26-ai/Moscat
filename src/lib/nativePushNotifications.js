
import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { LocalNotifications } from "@capacitor/local-notifications";
import { supabase } from "./supabase";

const TOKEN_KEY = "moscat_android_fcm_token";
const CHANNEL_ID = "moscat_notifications";

let listenersInitialized = false;

function isNativeAndroid() {
  return (
    Capacitor.isNativePlatform() &&
    Capacitor.getPlatform() === "android"
  );
}

async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();

  if (error) throw error;

  if (!data?.user) {
    throw new Error("Please sign in to your MOSCAT account.");
  }

  return data.user;
}

async function saveToken(userId, token) {
  if (!userId || !token) {
    throw new Error("Unable to register this device.");
  }

  const { error } = await supabase
    .from("moscat_fcm_tokens")
    .upsert(
      {
        user_id: userId,
        token,
        platform: "android",
        updated_at: new Date().toISOString()
      },
      {
        onConflict: "token"
      }
    );

  if (error) throw error;

  localStorage.setItem(TOKEN_KEY, token);
}

async function createMoscatNotificationChannel() {
  try {
    await PushNotifications.createChannel({
      id: CHANNEL_ID,
      name: "MOSCAT notifications",
      description:
        "Account, OTP, wallet and transaction notifications",
      importance: 5,
      visibility: 1,
      sound: "default",
      vibration: true
    });
  } catch (error) {
    console.warn("MOSCAT push channel setup:", error);
  }

  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: "MOSCAT notifications",
      description:
        "Account, OTP, wallet and transaction notifications",
      importance: 5,
      visibility: 1,
      sound: "default",
      vibration: true
    });
  } catch (error) {
    console.warn("MOSCAT local channel setup:", error);
  }
}

async function showForegroundNotification(notification) {
  const title = notification?.title || "MOSCAT";
  const body =
    notification?.body ||
    "You have a new update in your MOSCAT account.";

  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: Math.floor(Date.now() % 2147483647),
          title,
          body,
          channelId: CHANNEL_ID,
          smallIcon: "ic_stat_moscat",
          largeIcon: "ic_launcher",
          sound: "default",
          schedule: {
            at: new Date(Date.now() + 500)
          },
          extra: notification?.data || {}
        }
      ]
    });
  } catch (error) {
    console.error(
      "MOSCAT could not display foreground notification:",
      error
    );
  }

  window.dispatchEvent(
    new CustomEvent("moscat:native-push-received", {
      detail: notification
    })
  );
}

export async function getNativePushState() {
  if (!isNativeAndroid()) {
    return {
      supported: false,
      enabled: false,
      permission: "unsupported"
    };
  }

  const permission = await PushNotifications.checkPermissions();

  let user;

  try {
    user = await getCurrentUser();
  } catch {
    return {
      supported: true,
      enabled: false,
      permission: permission.receive
    };
  }

  const token = localStorage.getItem(TOKEN_KEY);

  if (!token) {
    return {
      supported: true,
      enabled: false,
      permission: permission.receive
    };
  }

  const { data, error } = await supabase
    .from("moscat_fcm_tokens")
    .select("id")
    .eq("user_id", user.id)
    .eq("token", token)
    .maybeSingle();

  return {
    supported: true,
    enabled: !error && Boolean(data),
    permission: permission.receive
  };
}

export async function enableNativePushNotifications() {
  if (!isNativeAndroid()) {
    throw new Error(
      "Android notifications are available inside the MOSCAT app."
    );
  }

  const user = await getCurrentUser();

  let permission = await PushNotifications.checkPermissions();

  if (permission.receive !== "granted") {
    permission = await PushNotifications.requestPermissions();
  }

  if (permission.receive !== "granted") {
    throw new Error(
      "Please allow MOSCAT notifications in your Android settings."
    );
  }

  await createMoscatNotificationChannel();

  let registrationListener;
  let errorListener;
  let timeoutId;
  let settled = false;

  const token = await new Promise((resolve, reject) => {
    const cleanup = async () => {
      if (timeoutId) clearTimeout(timeoutId);

      try {
        await registrationListener?.remove();
      } catch {}

      try {
        await errorListener?.remove();
      } catch {}
    };

    const finish = async (callback, value) => {
      if (settled) return;

      settled = true;
      await cleanup();
      callback(value);
    };

    timeoutId = setTimeout(() => {
      finish(
        reject,
        new Error(
          "Device registration timed out. Check your internet connection and try again."
        )
      );
    }, 30000);

    Promise.all([
      PushNotifications.addListener(
        "registration",
        registration => {
          finish(resolve, registration.value);
        }
      ),

      PushNotifications.addListener(
        "registrationError",
        error => {
          finish(
            reject,
            new Error(
              error?.error ||
              "Firebase could not register this device."
            )
          );
        }
      )
    ])
      .then(([registered, failed]) => {
        registrationListener = registered;
        errorListener = failed;

        if (settled) {
          cleanup();
          return;
        }

        return PushNotifications.register();
      })
      .catch(error => {
        finish(reject, error);
      });
  });

  await saveToken(user.id, token);

  return {
    enabled: true,
    permission: "granted"
  };
}

export async function disableNativePushNotifications() {
  if (!isNativeAndroid()) {
    throw new Error(
      "Android notifications are available inside the MOSCAT app."
    );
  }

  const user = await getCurrentUser();
  const token = localStorage.getItem(TOKEN_KEY);

  let query = supabase
    .from("moscat_fcm_tokens")
    .delete()
    .eq("user_id", user.id)
    .eq("platform", "android");

  if (token) {
    query = query.eq("token", token);
  }

  const { error } = await query;

  if (error) throw error;

  localStorage.removeItem(TOKEN_KEY);

  try {
    await PushNotifications.unregister();
  } catch (error) {
    console.warn("MOSCAT device unregister:", error);
  }

  return { enabled: false };
}

export async function initializeNativePushListeners() {
  if (!isNativeAndroid() || listenersInitialized) return;

  listenersInitialized = true;

  try {
    await createMoscatNotificationChannel();

    await PushNotifications.addListener(
      "pushNotificationReceived",
      notification => {
        showForegroundNotification(notification);
      }
    );

    await PushNotifications.addListener(
      "pushNotificationActionPerformed",
      action => {
        const target =
          action?.notification?.data?.url ||
          "/dashboard/notifications";

        const safeTarget =
          typeof target === "string" &&
          target.startsWith("/") &&
          !target.startsWith("//")
            ? target
            : "/dashboard/notifications";

        window.location.assign(safeTarget);
      }
    );
  } catch (error) {
    listenersInitialized = false;
    console.error(
      "MOSCAT notification listeners failed:",
      error
    );
  }
}
