"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { expireSession, getSessionExpiration } from "@/services/session";

export default function SessionExpiry() {
  const pathname = usePathname();

  useEffect(() => {
    let timeout: number | undefined;

    function checkExpiration() {
      window.clearTimeout(timeout);
      const token = localStorage.getItem("token");
      if (!token) return;

      const expiresAt = getSessionExpiration(token);
      if (expiresAt === null) return;

      const remaining = expiresAt - Date.now();
      if (remaining <= 0) {
        expireSession(token);
        return;
      }

      timeout = window.setTimeout(checkExpiration, Math.min(remaining, 2_147_483_647));
    }

    checkExpiration();
    window.addEventListener("storage", checkExpiration);
    window.addEventListener("auth-change", checkExpiration);
    window.addEventListener("pageshow", checkExpiration);
    document.addEventListener("visibilitychange", checkExpiration);

    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("storage", checkExpiration);
      window.removeEventListener("auth-change", checkExpiration);
      window.removeEventListener("pageshow", checkExpiration);
      document.removeEventListener("visibilitychange", checkExpiration);
    };
  }, [pathname]);

  return null;
}
