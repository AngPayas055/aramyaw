"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button, ConfigProvider, Spin } from "antd";
import { LogoutOutlined } from "@ant-design/icons";
import "../styles/manager.css";

type Access = "loading" | "guest" | "manager" | "admin" | "player";

function getSnapshot(): Access {
  const token = localStorage.getItem("token");
  const storedUser = localStorage.getItem("user");
  if (!token || !storedUser) return "guest";

  try {
    const role = JSON.parse(storedUser)?.role;
    if (role === "admin") return "admin";
    if (role === "player") return "player";
    return "manager";
  } catch {
    return "guest";
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener("auth-change", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("auth-change", onChange);
  };
}

export default function ManagerLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const access = useSyncExternalStore(subscribe, getSnapshot, () => "loading");

  useEffect(() => {
    if (access === "guest") router.replace("/signin");
    if (access === "admin") router.replace("/admin");
    if (access === "player") router.replace("/player/dashboard");
  }, [access, router]);

  if (access !== "manager") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  function handleSignOut() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.dispatchEvent(new Event("auth-change"));
    router.replace("/signin");
  }

  return (
    <ConfigProvider
      theme={{
        token: { colorPrimary: "#b83d16", borderRadius: 12 },
        components: { Button: { controlHeight: 40 } },
      }}
    >
      <header className="manager-navbar">
        <div className="manager-content manager-navbar-inner">
          <Link href="/" className="manager-navbar-brand">
            Aramyaw BallClub
          </Link>
          <nav aria-label="Manager navigation" className="manager-navbar-links">
            <Link
              href="/manager"
              aria-current={pathname === "/manager" ? "page" : undefined}
              data-active={pathname === "/manager" || pathname.startsWith("/manager/teams/")}
            >
              Dashboard
            </Link>
            <Link
              href="/manager/profile"
              aria-current={pathname === "/manager/profile" ? "page" : undefined}
              data-active={pathname === "/manager/profile"}
            >
              My profile
            </Link>
          </nav>
          <Button
            type="text"
            icon={<LogoutOutlined />}
            onClick={handleSignOut}
            className="manager-navbar-signout"
          >
            Sign out
          </Button>
        </div>
      </header>
      {children}
    </ConfigProvider>
  );
}
