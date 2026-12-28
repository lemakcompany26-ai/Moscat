
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { App as CapacitorApp } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import { supabase } from "../lib/supabase";

export default function NativeAuthRedirectHandler() {
  const navigate = useNavigate();
  const [showPaymentFallback, setShowPaymentFallback] = useState(false);
  const [paymentDeepLink, setPaymentDeepLink] = useState("");

  useEffect(() => {
    let active = true;
    let lastHandledUrl = "";

    const openWallet = async (provider, reference) => {
      if (!active || !reference) return;

      const safeProvider =
        provider === "paystack" || provider === "korapay"
          ? provider
          : "";

      if (!safeProvider) return;

      try {
        await Browser.close();
      } catch {
        // The browser may already be closed.
      }

      const query = new URLSearchParams({
        provider: safeProvider,
        reference
      });

      navigate(`/dashboard/wallet?${query.toString()}`, {
        replace: true
      });
    };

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

      // Payment return: do not run the Google OAuth code exchange.
      if (callback.searchParams.get("moscat_payment") === "1") {
        await openWallet(
          callback.searchParams.get("provider"),
          callback.searchParams.get("reference")
        );
        return;
      }

      // Existing Google sign-in callback.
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

    // Payment provider returned to the app's webview directly.
    const currentUrl = new URL(window.location.href);

    if (currentUrl.searchParams.get("moscat_payment_return") === "1") {
      const provider = currentUrl.searchParams.get("provider");
      const reference = currentUrl.searchParams.get("reference");

      if (Capacitor.isNativePlatform()) {
        openWallet(provider, reference);
      } else if (
        (provider === "paystack" || provider === "korapay") &&
        reference
      ) {
        // Website fallback: ask Android to reopen the installed MOSCAT app.
        const deepLink = new URL("com.moscat.app://auth/callback");
        deepLink.searchParams.set("moscat_payment", "1");
        deepLink.searchParams.set("provider", provider);
        deepLink.searchParams.set("reference", reference);

        setPaymentDeepLink(deepLink.toString());
        window.location.href = deepLink.toString();

        window.setTimeout(() => {
          if (active) setShowPaymentFallback(true);
        }, 1800);
      }
    }

    let listenerHandle;

    if (Capacitor.isNativePlatform()) {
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
    }

    return () => {
      active = false;
      listenerHandle?.remove();
    };
  }, [navigate]);

  if (!showPaymentFallback) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 999999,
        display: "grid",
        placeItems: "center",
        padding: 22,
        background: "rgba(8, 5, 14, 0.96)",
        color: "#ffffff"
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 390,
          padding: 26,
          borderRadius: 22,
          background: "#171020",
          border: "1px solid rgba(167, 110, 230, 0.35)",
          textAlign: "center"
        }}
      >
        <div style={{ fontSize: 34, marginBottom: 12 }}>✓</div>
        <h2 style={{ margin: "0 0 10px" }}>Payment return received</h2>
        <p style={{ color: "#c9bfd5", lineHeight: 1.6 }}>
          Reopen the MOSCAT app to verify your payment and update your wallet.
        </p>
        <a
          href={paymentDeepLink}
          style={{
            display: "block",
            marginTop: 20,
            padding: "14px 18px",
            borderRadius: 12,
            background: "#8b5cf6",
            color: "#ffffff",
            textDecoration: "none",
            fontWeight: 700
          }}
        >
          Return to MOSCAT app
        </a>
        <p style={{ color: "#988ba5", fontSize: 12, marginTop: 16 }}>
          Your wallet is credited only after payment verification succeeds.
        </p>
      </div>
    </div>
  );
}
