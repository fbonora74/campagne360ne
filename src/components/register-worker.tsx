"use client";

import { useEffect } from "react";

export function RegisterWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
        console.warn("Service worker indisponible.", error);
      });
    }
  }, []);

  return null;
}
