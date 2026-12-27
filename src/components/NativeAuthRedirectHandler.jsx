
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { App as CapacitorApp } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import { supabase } from "../lib/supabase";

export default function NativeAuthRedirectHandler() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let active = true;
    let lastHandledUrl = "";

    const handleCallback = async (rawUrl) => {
      if (!active || !rawUrl || rawUrl === lastHandledUrl) return;

      let callback;

      try {
        callback = new URL(rawUrl);
      } catch {
        return;
      }

      if (
        callback.protocol !== "com.moscat.app:" ||
        callback.hostname !== "auth" ||
        callback.pathname !== "/callback"
      ) {
        return;
      }

      lastHandledUrl = rawUrl;

      try {
        const authError =
          callback.searchParams.get("error_description") ||
          callback.searchParams.get("error");

        if (authError) throw new Error(authError);

        const code = callback.searchParams.get("code");

        if (!code) {
          throw new Error(
            "Google sign-in did not return an authorization code."
          );
        }

        const { error } =
          await supabase.auth.exchangeCodeForSession(code);

        if (error) throw error;

        try {
          await Browser.close();
        } catch {
          // Browser may already be closed.
        }

        if (active) {
          navigate("/complete-profile", { replace: true });
        }
      } catch (error) {
        console.error(
          "MOSCAT native Google sign-in failed:",
          error
        );

        try {
          await Browser.close();
        } catch {
          // Browser may already be closed.
        }

        if (active) {
          navigate("/login", {
            replace: true,
            state: {
              oauthError:
                error?.message ||
                "Google sign-in could not be completed."
            }
          });
        }
      }
    };

    let listenerHandle;

    CapacitorApp.addListener("appUrlOpen", ({ url }) => {
      handleCallback(url);
    }).then((handle) => {
      listenerHandle = handle;
    });

    CapacitorApp.getLaunchUrl()
      .then((launch) => {
        if (launch?.url) handleCallback(launch.url);
      })
      .catch((error) => {
        console.warn("MOSCAT launch URL check failed:", error);
      });

    return () => {
      active = false;
      listenerHandle?.remove();
    };
  }, [navigate]);

  return null;
}
