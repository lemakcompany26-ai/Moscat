
import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { supabase } from "./supabase";

const TOKEN_KEY = "moscat_android_fcm_token";
let appListenersReady = false;

function isNativeAndroid() {
  return (
    Capacitor.isNativePlatform() &&
    Capacitor.getPlatform() === "android"
  );
}

async function saveToken(userId, token) {
  if (!userId || !token) {
    throw new Error("Could not identify this MOSCAT device.");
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
      { onConflict: "token" }
    );

  if (error) throw error;

  localStorage.setItem(TOKEN_KEY, token);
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
  const { data: authData } = await supabase.auth.getUser();

  if (!authData?.user) {
    return {
      supported: true,
      enabled: false,
      permission: permission.receive
    };
  }

  const token = localStorage.getItem(TOKEN_KEY);
  let enabled = false;

  if (token) {
    const { data, error } = await supabase
      .from("moscat_fcm_tokens")
      .select("id")
      .eq("user_id", authData.user.id)
      .eq("token", token)
      .maybeSingle();

    if (!error) enabled = Boolean(data);
  }

  return {
    supported: true,
    enabled,
    permission: permission.receive
  };
}

export async function enableNativePushNotifications() {
  if (!isNativeAndroid()) {
    throw new Error(
      "Android push notifications are only available in the MOSCAT app."
    );
  }

  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;

  if (!authData?.user) {
    throw new Error(
      "Please sign in before enabling notifications."
    );
  }

  let permission = await PushNotifications.checkPermissions();

  if (permission.receive !== "granted") {
    permission = await PushNotifications.requestPermissions();
  }

  if (permission.receive !== "granted") {
    throw new Error(
      "Allow notifications for MOSCAT in your Android settings, then try again."
    );
  }

  try {
    await PushNotifications.createChannel({
      id: "moscat_notifications",
      name: "MOSCAT notifications",
      description:
        "OTP, wallet, transaction and service notifications",
      importance: 5,
      visibility: 1,
      sound: "default",
      vibration: true
    });
  } catch (error) {
    console.warn(
      "MOSCAT notification channel setup:",
      error
    );
  }

  let registrationListener;
  let errorListener;
  let timeoutId;
  let settled = false;

  const token = await new Promise((resolve, reject) => {
    const cleanup = async () => {
      if (timeoutId) clearTimeout(timeoutId);

      await registrationListener?.remove();
      await errorListener?.remove();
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
          "Android notification registration timed out. Please try again."
        )
      );
    }, 25000);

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
              "Could not register this Android device."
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

        PushNotifications.register().catch(error => {
          finish(reject, error);
        });
      })
      .catch(error => {
        finish(reject, error);
      });
  });

  await saveToken(authData.user.id, token);

  return { enabled: true };
}

export async function disableNativePushNotifications() {
  if (!isNativeAndroid()) {
    throw new Error(
      "Android push notifications are only available in the MOSCAT app."
    );
  }

  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;

  if (!authData?.user) {
    throw new Error("Please sign in first.");
  }

  const token = localStorage.getItem(TOKEN_KEY);

  let query = supabase
    .from("moscat_fcm_tokens")
    .delete()
    .eq("user_id", authData.user.id)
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
    console.warn(
      "MOSCAT device unregister:",
      error
    );
  }

  return { enabled: false };
}

export async function initializeNativePushListeners() {
  if (!isNativeAndroid() || appListenersReady) return;

  appListenersReady = true;

  await PushNotifications.addListener(
    "pushNotificationReceived",
    notification => {
      window.dispatchEvent(
        new CustomEvent("moscat:native-push-received", {
          detail: notification
        })
      );
    }
  );

  await PushNotifications.addListener(
    "pushNotificationActionPerformed",
    action => {
      const target =
        action?.notification?.data?.url ||
        "/dashboard/notifications";

      const safeTarget =
        typeof target === "string" && target.startsWith("/")
          ? target
          : "/dashboard/notifications";

      window.location.assign(safeTarget);
    }
  );
}
