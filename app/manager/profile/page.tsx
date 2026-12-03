"use client";

import { useState } from "react";
import AccountProfileForm from "@/app/components/forms/AccountProfileForm";

export default function ManagerProfilePage() {
  const [token] = useState(() => typeof window === "undefined" ? null : localStorage.getItem("token"));

  return (
    <main className="manager-page">
      <div className="manager-content">
        <h1 className="manager-page-title">My profile</h1>
        <div className="max-w-xl">
          {token && <AccountProfileForm token={token} account="manager" />}
        </div>
      </div>
    </main>
  );
}
