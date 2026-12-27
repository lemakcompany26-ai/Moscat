import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { supabase } from "./supabase";

export async function enableNativePushNotifications(userId) {
  if (!Capacitor.isNativePlatform()) {
    throw new Error("Native notifications are available in the MOSCAT app.");
  }

  if (!userId) {
    throw new Error("Please sign in before enabling notifications.");
  }

  let permission = await PushNotifications.checkPermissions();

  if (permission.receive !== "granted") {
    permission = await PushNotifications.requestPermissions();
  }

  if (permission.receive !== "granted") {
    throw new Error("Please allow notifications in your device settings.");
  }

  const token = await new Promise(async (resolve, reject) => {
    let registrationListener;
    let errorListener;

    const cleanup = async () => {
      clearTimeout(timeout);
      await registrationListener?.remove();
      await errorListener?.remove();
    };

    const timeout = setTimeout(async () => {
      await cleanup();
      reject(new Error("Notification registration timed out. Try again."));
    }, 20000);

    try {
      registrationListener = await PushNotifications.addListener(
        "registration",
        async (registration) => {
          try {
            await cleanup();
            resolve(registration.value);
          } catch (error) {
            reject(error);
          }
        }
      );

      errorListener = await PushNotifications.addListener(
        "registrationError",
        async (error) => {
          await cleanup();
          reject(
            new Error(error?.error || "Could not register this device.")
          );
        }
      );

      await PushNotifications.register();
    } catch (error) {
      await cleanup();
      reject(error);
    }
  });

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

  return { enabled: true };
}

export async function disableNativePushNotifications(userId) {
  if (!userId) {
    throw new Error("Please sign in first.");
  }

  const { error } = await supabase
    .from("moscat_fcm_tokens")
    .delete()
    .eq("user_id", userId)
    .eq("platform", "android");

  if (error) throw error;

  return { enabled: false };
}
