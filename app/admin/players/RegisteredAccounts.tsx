"use client";

import { useEffect, useState } from "react";
import { Alert, Button, Form, Input, Modal, Popconfirm, Space, Table, Tag } from "antd";
import { apiUrl } from "@/services/api";

type Account = {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  birthDate?: string;
  verified: boolean;
  joinedTeam: boolean;
};

type EditValues = Pick<Account, "firstName" | "lastName" | "birthDate">;

function authHeaders() {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Please sign in again.");

  return { Authorization: `Bearer ${token}` };
}

export default function RegisteredAccounts() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState<string>();
  const [error, setError] = useState("");
  const [form] = Form.useForm<EditValues>();
  const [editing, setEditing] = useState<Account>();
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({ page: String(page), search });
        const response = await fetch(apiUrl(`/api/admin/player-accounts?${params}`), {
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
  }, [page, search, revision]);

  async function verify(account: Account) {
    setVerifying(account._id);
    setError("");

    try {
      const response = await fetch(
        apiUrl(`/api/admin/player-accounts/${account._id}/verify`),
        {
          method: "PATCH",
          headers: { ...authHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({
            firstName: account.firstName,
            lastName: account.lastName,
            birthDate: account.birthDate,
          }),
        },
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Could not verify the account.");
      }

      setAccounts((current) =>
        current.map((item) =>
          item._id === account._id ? { ...item, verified: true } : item,
        ),
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not verify the account.",
      );
    } finally {
      setVerifying(undefined);
    }
  }

  async function saveEdit(values: EditValues) {
    if (!editing) return;

    setSaving(true);
    setEditError("");

    try {
      const response = await fetch(
        apiUrl(`/api/admin/player-accounts/${editing._id}`),
        {
          method: "PATCH",
          headers: { ...authHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify(values),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update the account.");
      }

      setAccounts((current) =>
        current.map((account) =>
          account._id === editing._id ? { ...account, ...data.account } : account,
        ),
      );
      setEditing(undefined);
      setRevision((current) => current + 1);
    } catch (cause) {
      setEditError(
        cause instanceof Error ? cause.message : "Could not update the account.",
      );
    } finally {
      setSaving(false);
    }
  }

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
            title: "Verification",
            width: 140,
            render: (_, account) => (
              <Tag color={account.verified ? "green" : "default"}>
                {account.verified ? "Verified" : "Unverified"}
              </Tag>
            ),
          },
          {
            title: "Team",
            width: 150,
            render: (_, account) =>
              account.joinedTeam ? "Joined a team" : "No team yet",
          },
          {
            title: "Action",
            width: 200,
            render: (_, account) => (
              <Space wrap>
                <Button
                  size="small"
                  disabled={loading || Boolean(verifying)}
                  onClick={() => {
                    form.setFieldsValue({
                      firstName: account.firstName,
                      lastName: account.lastName,
                      birthDate: account.birthDate ?? "",
                    });
                    setEditError("");
                    setEditing(account);
                  }}
                >
                  Edit
                </Button>

                {!account.verified && account.birthDate && (
                  <Popconfirm
                    title="Verify this player’s identity?"
                    description={`${account.firstName} ${account.lastName} · ${account.birthDate}`}
                    okText="Verify"
                    onConfirm={() => verify(account)}
                  >
                    <Button
                      size="small"
                      disabled={loading || Boolean(verifying)}
                      loading={verifying === account._id}
                    >
                      Verify
                    </Button>
                  </Popconfirm>
                )}
              </Space>
            ),
          },
        ]}
      />
      <Modal
        title="Edit player account"
        open={Boolean(editing)}
        onCancel={() => {
          if (!saving) setEditing(undefined);
        }}
        onOk={() => form.submit()}
        okText="Save changes"
        confirmLoading={saving}
      >
        {editing?.verified && (
          <Alert
            className="mb-4"
            type="info"
            showIcon
            title="Changing these details requires verification again."
          />
        )}

        {editError && (
          <Alert className="mb-4" type="error" title={editError} showIcon />
        )}

        <Form form={form} layout="vertical" disabled={saving} onFinish={saveEdit}>
          <Form.Item
            label="First name"
            name="firstName"
            rules={[{ required: true, whitespace: true, max: 80 }]}
          >
            <Input maxLength={80} />
          </Form.Item>

          <Form.Item
            label="Last name"
            name="lastName"
            rules={[{ required: true, whitespace: true, max: 80 }]}
          >
            <Input maxLength={80} />
          </Form.Item>

          <Form.Item
            label="Birthdate"
            name="birthDate"
            rules={[{ required: true }]}
          >
            <Input type="date" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}