import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { App as CapacitorApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";

export default function AndroidBackButton() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let listener;

    const registerBackButton = async () => {
      listener = await CapacitorApp.addListener(
        "backButton",
        ({ canGoBack }) => {
          const path = location.pathname;

          // Main dashboard: pressing Back exits the app.
          if (path === "/dashboard" || path === "/") {
            CapacitorApp.exitApp();
            return;
          }

          // Registration and recovery screens return to login.
          if (
            path === "/register" ||
            path === "/forgot-password"
          ) {
            navigate("/login", { replace: true });
            return;
          }

          // Other pages return to the previous screen.
          if (canGoBack) {
            navigate(-1);
            return;
          }

          // Safe fallback: never send users to the website landing page.
          navigate("/dashboard", { replace: true });
        }
      );
    };

    registerBackButton();

    return () => {
      if (listener) {
        listener.remove();
      }
    };
  }, [navigate, location.pathname]);

  return null;
}
