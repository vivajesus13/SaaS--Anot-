import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import { logger } from "@/shared/lib/logger";

// Global unhandled error capture (production safety net)
window.addEventListener('error', (event) => {
  logger.error('general', 'Unhandled global error', {
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
  });
});

window.addEventListener('unhandledrejection', (event) => {
  logger.error('general', 'Unhandled promise rejection', {
    reason: String(event.reason),
    ...(event.reason instanceof Error ? logger.serializeError(event.reason) : {}),
  });
});

// One-time cleanup: unregister any leftover Service Workers from previous PWA builds
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => {
    regs.forEach((r) => r.unregister());
  });
  if ("caches" in window) {
    caches.keys().then((keys) => {
      keys.forEach((k) => caches.delete(k));
    });
  }
}

const container = document.getElementById("root");

if (!container) {
  throw new Error('Root element not found');
}

createRoot(container).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
