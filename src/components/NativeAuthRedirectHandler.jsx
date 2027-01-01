
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { App as CapacitorApp } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import { supabase } from "../lib/supabase";

const CUSTOMER_EXPIRY_KEY = "moscat_customer_expires_at";
const CUSTOMER_SESSION_DURATION = 20 * 60 * 1000;
const REFERRAL_KEY = "moscat_pending_referral_code";

function startCustomerSession() {
  localStorage.setItem(
    CUSTOMER_EXPIRY_KEY,
    String(Date.now() + CUSTOMER_SESSION_DURATION)
  );
}

function preserveReferralCode(code) {
  if (!code) return;

  sessionStorage.setItem(REFERRAL_KEY, code);
  localStorage.setItem(REFERRAL_KEY, code);
}

export default function NativeAuthRedirectHandler() {
  const navigate = useNavigate();
  const [showPaymentFallback, setShowPaymentFallback] = useState(false);
  const [paymentDeepLink, setPaymentDeepLink] = useState("");

  useEffect(() => {
    let active = true;
    let lastHandledUrl = "";
    let listenerHandle = null;

    const closeBrowser = async () => {
      try {
        await Browser.close();
      } catch {
        // Browser may already be closed.
      }
    };

    const openWallet = async (provider, reference) => {
      if (!active || !reference) return;

      const safeProvider =
        provider === "paystack" || provider === "korapay"
          ? provider
          : "";

      if (!safeProvider) return;

      await closeBrowser();

      if (!active) return;

      const query = new URLSearchParams({
        provider: safeProvider,
        reference,
      });

      navigate(`/dashboard/wallet?${query.toString()}`, {
        replace: true,
      });
    };

    const finishGoogleSignIn = async (code) => {
      const { error: exchangeError } =
        await supabase.auth.exchangeCodeForSession(code);

      if (exchangeError) throw exchangeError;

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;

      if (!user) {
        throw new Error("Your Google account could not be loaded.");
      }

      if (user.app_metadata?.role === "admin") {
        await supabase.auth.signOut();
        throw new Error("Please use the administrator login.");
      }

      const referralCode =
        sessionStorage.getItem(REFERRAL_KEY) ||
        localStorage.getItem(REFERRAL_KEY) ||
        "";

      preserveReferralCode(referralCode.trim().toUpperCase());

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("id, profile_completed")
          .eq("id", user.id)
          .maybeSingle();

      if (profileError) {
        console.error("MOSCAT profile lookup failed:", profileError);

        throw new Error(
          "We signed you in, but could not verify your profile. Please try again."
        );
      }

      if (!active) return;

      await closeBrowser();

      if (!active) return;

      const profileComplete =
        profile?.profile_completed === true;

      if (profileComplete) {
        startCustomerSession();

        navigate("/dashboard", {
          replace: true,
          state: { welcome: false },
        });

        return;
      }

      navigate("/complete-profile", {
        replace: true,
        state: { googleSignup: true },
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

      if (callback.searchParams.get("moscat_payment") === "1") {
        await openWallet(
          callback.searchParams.get("provider"),
          callback.searchParams.get("reference")
        );
        return;
      }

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

        await finishGoogleSignIn(code);
      } catch (error) {
        console.error("MOSCAT Google sign-in failed:", error);

        await closeBrowser();

        if (active) {
          navigate("/login", {
            replace: true,
            state: {
              oauthError:
                error?.message ||
                "Google sign-in could not be completed.",
            },
          });
        }
      }
    };

    try {
      const currentUrl = new URL(window.location.href);

      if (
        currentUrl.searchParams.get("moscat_payment_return") === "1"
      ) {
        const provider = currentUrl.searchParams.get("provider");
        const reference = currentUrl.searchParams.get("reference");
        const returnTo =
          currentUrl.searchParams.get("return_to") || "web";

        if (
          (provider === "paystack" || provider === "korapay") &&
          reference
        ) {
          if (Capacitor.isNativePlatform()) {
            openWallet(provider, reference);
          } else if (returnTo === "app") {
            const deepLink = new URL(
              "com.moscat.app://auth/callback"
            );

            deepLink.searchParams.set("moscat_payment", "1");
            deepLink.searchParams.set("provider", provider);
            deepLink.searchParams.set("reference", reference);

            setPaymentDeepLink(deepLink.toString());
            window.location.href = deepLink.toString();

            window.setTimeout(() => {
              if (active) setShowPaymentFallback(true);
            }, 1800);
          } else {
            const query = new URLSearchParams({
              provider,
              reference,
            });

            navigate(`/dashboard/wallet?${query.toString()}`, {
              replace: true,
            });
          }
        }
      }
    } catch (error) {
      console.warn(
        "MOSCAT payment return URL could not be read:",
        error
      );
    }

    if (Capacitor.isNativePlatform()) {
      CapacitorApp.addListener("appUrlOpen", ({ url }) => {
        handleCallback(url);
      })
        .then((handle) => {
          listenerHandle = handle;

          if (!active) handle.remove();
        })
        .catch((error) => {
          console.error("MOSCAT app URL listener failed:", error);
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
        color: "#ffffff",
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
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 34, marginBottom: 12 }}>✓</div>

        <h2 style={{ margin: "0 0 10px" }}>
          Payment return received
        </h2>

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
            fontWeight: 700,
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
