
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { App as CapacitorApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";

export default function AndroidBackButton() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (
      !Capacitor.isNativePlatform() ||
      Capacitor.getPlatform() !== "android"
    ) {
      return;
    }

    let listener;
    let active = true;

    async function registerBackButton() {
      try {
        listener = await CapacitorApp.addListener(
          "backButton",
          ({ canGoBack }) => {
            if (!active) return;

            const path = location.pathname;

            // Main dashboard: exit the Android application.
            if (path === "/dashboard" || path === "/") {
              CapacitorApp.exitApp();
              return;
            }

            // Authentication pages return to login.
            if (
              path === "/register" ||
              path === "/forgot-password"
            ) {
              navigate("/login", { replace: true });
              return;
            }

            // Other pages return to the previous page.
            if (canGoBack) {
              navigate(-1);
              return;
            }

            // Safe fallback inside the application.
            navigate("/dashboard", { replace: true });
          }
        );
      } catch (error) {
        console.error(
          "MOSCAT Android back-button setup failed:",
          error
        );
      }
    }

    registerBackButton();

    return () => {
      active = false;
      listener?.remove();
    };
  }, [navigate, location.pathname]);

  return null;
}
