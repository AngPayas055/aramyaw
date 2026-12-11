"use client";

import { useEffect, useState } from "react";
import { Alert, Button, Input, Table } from "antd";
import PlayerStatusBadges from "@/app/components/PlayerStatusBadges";
import type { Player } from "@/services/team.service";
import PlayerStatusEditor from "../teams/PlayerStatusEditor";
import { apiFetch, apiUrl } from "@/services/api";
import DeletePlayerButton from "./DeletePlayerButton";

type Account = Omit<Player, "birthDate"> & {
  birthDate?: string;
  email: string;
  joinedTeam: boolean;
};

function authHeaders() {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Please sign in again.");

  return { Authorization: `Bearer ${token}` };
}

export default function RegisteredAccounts({ rosterRevision, onSaved }: {
  rosterRevision: number;
  onSaved: () => void;
}) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({ page: String(page), search });
        const response = await apiFetch(apiUrl(`/api/admin/player-accounts?${params}`), {
          headers: authHeaders(),
          signal: controller.signal,
          cache: "no-store",
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Could not load accounts.");
        }

        if (controller.signal.aborted) return;
        setAccounts(data.accounts);
        setTotal(data.total);
      } catch (cause) {
        if (controller.signal.aborted) return;
        setAccounts([]);
        setTotal(0);
        setError(
          cause instanceof Error ? cause.message : "Could not load accounts.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [page, search, revision, rosterRevision]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Input.Search
          aria-label="Search registered players"
          placeholder="Search by name or email"
          allowClear
          maxLength={100}
          className="w-full sm:max-w-sm"
          onSearch={(value) => {
            setPage(1);
            setSearch(value.trim());
          }}
        />
        <Button
          onClick={() => setRevision((current) => current + 1)}
          loading={loading}
        >
          Refresh
        </Button>
      </div>

      {error && <Alert type="error" title={error} showIcon />}

      <Table<Account>
        rowKey="_id"
        loading={loading}
        dataSource={accounts}
        scroll={{ x: 910 }}
        pagination={{
          current: page,
          pageSize: 10,
          total,
          showSizeChanger: false,
          onChange: setPage,
        }}
        locale={{
          emptyText: error
            ? "Could not load accounts."
            : "No matching player accounts.",
        }}
        columns={[
          {
            title: "Player",
            render: (_, account) => (
              <>
                <div className="font-semibold">
                  {account.firstName} {account.lastName}
                </div>
                <div className="break-all text-sm text-gray-600">
                  {account.email}
                </div>
              </>
            ),
          },
          {
            title: "Birthdate",
            width: 150,
            render: (_, account) => account.birthDate ?? "Not provided",
          },
          {
            title: "Status",
            width: 240,
            render: (_, account) => <PlayerStatusBadges player={account} />,
          },
          {
            title: "Team",
            width: 150,
            render: (_, account) =>
              account.joinedTeam ? "Joined a team" : "No team yet",
          },
          {
            title: "Action",
            width: 230,
            render: (_, account) => (
              <div className="flex flex-wrap gap-2">
                <PlayerStatusEditor
                  account
                  player={account}
                  onSaved={() => {
                    setRevision((current) => current + 1);
                    onSaved();
                  }}
                />
                <DeletePlayerButton
                  kind="account"
                  playerId={account._id}
                  playerName={`${account.firstName} ${account.lastName}`}
                  onDeleted={() => {
                    setPage(1);
                    setRevision((current) => current + 1);
                    onSaved();
                  }}
                />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
