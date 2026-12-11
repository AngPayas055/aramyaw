"use client";

import { useEffect, useState } from "react";
import { Alert, Input, Table, Tag } from "antd";
import { apiFetch, apiUrl } from "@/services/api";

type TeamStatus = "approved" | "pending" | "rejected";

type Account = {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  contactNumber?: string;
  isActive: boolean;
  createdAt?: string;
  teams: {
    _id: string;
    name: string;
    season: string | null;
    division: string | null;
    status: TeamStatus;
  }[];
};

type Accounts = { accounts: Account[]; total: number };

const teamStatusColors = { approved: "green", pending: "gold", rejected: "red" };
const dateFormat = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium",
  timeZone: "Asia/Manila",
});

export default function AdminUsers() {
  const [data, setData] = useState<Accounts>({ accounts: [], total: 0 });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Please sign in again.");

        const params = new URLSearchParams({ page: String(page), search });
        const response = await apiFetch(apiUrl(`/api/admin/users?${params}`), {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          const body = await response.json().catch(() => null);
          throw new Error(body?.message || "Could not load manager accounts.");
        }

        const result: Accounts = await response.json();
        if (!controller.signal.aborted) setData(result);
      } catch (cause) {
        if (controller.signal.aborted) return;
        setData({ accounts: [], total: 0 });
        setError(cause instanceof Error ? cause.message : "Could not load manager accounts.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [page, search]);

  return (
    <main className="mx-auto grid w-full min-w-0 max-w-7xl grid-cols-1 gap-5 px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-2xl font-bold">Manager / Coach Accounts</h1>
      <Input.Search
        aria-label="Search manager accounts"
        placeholder="Search by name or email"
        allowClear
        maxLength={100}
        className="w-full sm:max-w-sm"
        onSearch={(value) => {
          setPage(1);
          setSearch(value.trim());
        }}
      />
      {error && <Alert type="error" title={error} showIcon />}
      <Table<Account>
        className="[&_.ant-table-tbody>tr>td]:align-top"
        rowKey="_id"
        loading={loading}
        dataSource={data.accounts}
        scroll={{ x: 780 }}
        locale={{ emptyText: error || "No matching manager accounts." }}
        pagination={{
          current: page,
          pageSize: 10,
          total: data.total,
          hideOnSinglePage: true,
          showSizeChanger: false,
          onChange: setPage,
        }}
        columns={[
          {
            title: "Name and email",
            render: (_, account) => (
              <>
                <div className="font-semibold">{account.firstName} {account.lastName}</div>
                <div className="break-all text-sm text-gray-600">{account.email}</div>
              </>
            ),
          },
          {
            title: "Contact number",
            render: (_, account) => account.contactNumber || "—",
          },
          {
            title: "Managed teams",
            render: (_, account) => account.teams.length ? (
              <ul className="grid gap-3">
                {account.teams.map((team) => (
                  <li key={team._id}>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-medium">{team.name}</span>
                      <Tag color={teamStatusColors[team.status]} className="capitalize">{team.status}</Tag>
                    </div>
                    <div className="text-sm text-gray-600">
                      {[team.season, team.division].filter(Boolean).join(" · ")}
                    </div>
                  </li>
                ))}
              </ul>
            ) : "No teams registered",
          },
          {
            title: "Account status",
            render: (_, account) => account.isActive ? (
              <Tag color="green">Active</Tag>
            ) : <Tag color="red">Inactive</Tag>,
          },
          {
            title: "Registered",
            render: (_, account) => account.createdAt ? dateFormat.format(new Date(account.createdAt)) : "—",
          },
        ]}
      />
    </main>
  );
}
