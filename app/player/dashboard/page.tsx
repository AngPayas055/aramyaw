"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Button, ConfigProvider } from "antd";
import FindTeamPanel from "./FindTeamPanel";
import AccountProfileForm from "@/app/components/forms/AccountProfileForm";
import PlayerTeamsPanel from "./PlayerTeamsPanel";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener("auth-change", onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("auth-change", onChange);
  };
}

function getToken() {
  return localStorage.getItem("token");
}

function getAccess() {
  const token = getToken();
  const storedUser = localStorage.getItem("user");

  if (!token || !storedUser) return "guest";

  try {
    const role = JSON.parse(storedUser)?.role;

    if (role === "player") return "player";
    if (role === "admin") return "admin";
    if (role === "user") return "manager";
  } catch {
    return "guest";
  }

  return "guest";
}

export default function PlayerDashboardPage() {
  const router = useRouter();
  const access = useSyncExternalStore(subscribe, getAccess, () => null);
  const token = useSyncExternalStore(subscribe, getToken, () => null);

  useEffect(() => {
    if (access === "guest") router.replace("/signin");
    if (access === "admin") router.replace("/admin");
    if (access === "manager") router.replace("/manager");
  }, [access, router]);

  function handleSignOut() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.dispatchEvent(new Event("auth-change"));
    router.replace("/signin");
  }

  if (access !== "player" || !token) return null;

  return (
    <ConfigProvider theme={{ token: { colorPrimary: "#b83d16", borderRadius: 12 } }}>
      <main className="w-full flex-1 bg-[#fbf7f1] px-4 py-6 sm:px-6 sm:py-10">
        <div className="mx-auto max-w-6xl">
          <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-linear-to-br from-[#241814] to-[#552819] p-5 sm:p-8">
            <h1 className="text-3xl text-[#fff8ef] sm:text-4xl">
              Player dashboard
            </h1>
            <Button onClick={handleSignOut}>Sign out</Button>
          </header>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="min-w-0">
              <PlayerTeamsPanel key={`player-teams-${token}`} token={token} />
            </div>
            <div className="min-w-0">
              <AccountProfileForm key={`profile-${token}`} token={token} account="player" />
            </div>
          </div>
        </div>
      </main>
    </ConfigProvider>
  );
}
