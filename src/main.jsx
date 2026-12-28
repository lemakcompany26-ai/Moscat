
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { CapacitorPasskey } from "@capgo/capacitor-passkey";

import App from "./App";
import "./styles.css";

async function startMoscat() {
  if (Capacitor.isNativePlatform()) {
    try {
      await CapacitorPasskey.autoShimWebAuthn();
      console.info("MOSCAT native passkey bridge ready.");
    } catch (error) {
      console.error("Native passkey setup unavailable:", error);
    }
  }

  ReactDOM.createRoot(
    document.getElementById("root")
  ).render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>
  );
}

startMoscat();
