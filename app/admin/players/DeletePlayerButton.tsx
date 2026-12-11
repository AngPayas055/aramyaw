"use client";

import { useState } from "react";
import { Alert, Button, Input, Modal } from "antd";
import { apiFetch, apiUrl } from "@/services/api";

type Props = {
  kind: "account" | "roster";
  playerId: string;
  playerName: string;
  teamName?: string;
  onDeleted: () => void;
};

export default function DeletePlayerButton({ kind, playerId, playerName, teamName, onDeleted }: Props) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState<"send" | "delete" | null>(null);
  const [error, setError] = useState("");
  const path = `/api/admin/player-deletions/${kind}/${encodeURIComponent(playerId)}`;

  function close() {
    setOpen(false);
    setSent(false);
    setCode("");
    setError("");
  }

  async function submit(action: "send" | "delete") {
    if (busy) return;
    setBusy(action);
    setError("");

    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please sign in again.");

      const deleting = action === "delete";
      const response = await apiFetch(apiUrl(deleting ? path : `${path}/code`), {
        method: deleting ? "DELETE" : "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: deleting ? JSON.stringify({ code }) : undefined,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.message || "Could not complete the request. Please try again.");
      }

      if (deleting) {
        close();
        onDeleted();
      } else {
        setSent(true);
        setCode("");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not complete the request.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <Button danger onClick={() => setOpen(true)}>Delete</Button>
      <Modal
        title={kind === "account" ? "Delete registered player" : "Delete roster entry"}
        open={open}
        onCancel={close}
        closable={!busy}
        keyboard={!busy}
        mask={{ closable: false }}
        footer={[
          <Button key="cancel" disabled={Boolean(busy)} onClick={close}>Cancel</Button>,
          <Button key="send" loading={busy === "send"} disabled={busy === "delete"} onClick={() => void submit("send")}>
            {sent ? "Resend code" : "Send code"}
          </Button>,
          <Button
            key="delete"
            danger
            type="primary"
            loading={busy === "delete"}
            disabled={!sent || !/^\d{6}$/.test(code) || busy === "send"}
            onClick={() => void submit("delete")}
          >
            Confirm deletion
          </Button>,
        ]}
      >
        <div className="space-y-3">
          <p>
            {kind === "account"
              ? `Permanently delete ${playerName}’s account, linked roster entries, and join requests. Payment records are retained.`
              : `Remove ${playerName} from the ${teamName} roster.`}
          </p>
          <p>{sent ? "Enter the six-digit code sent to your admin email." : "Send a one-time verification code to your admin email to continue."}</p>
          {sent && (
            <Input
              aria-label="Six-digit verification code"
              autoComplete="one-time-code"
              inputMode="numeric"
              maxLength={6}
              value={code}
              disabled={Boolean(busy)}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
            />
          )}
          {error && <Alert type="error" title={error} showIcon />}
        </div>
      </Modal>
    </>
  );
}
