"use client";

import { useEffect, useState } from "react";
import {
  Alert, Button, Card, Col, Collapse, DatePicker, Flex, Form, Input,
  InputNumber, Row, Select, Skeleton, Table, Tag, Typography,
} from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { apiFetch, apiUrl } from "@/services/api";

type Receipt = {
  _id: string;
  amountCentavos: number;
  method: "gcash" | "cash";
  paidAt: string;
  referenceNumber?: string;
  remarks?: string;
};

const currency = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

type ReceiptInput = {
  amount: number;
  date: Dayjs;
  method: Receipt["method"];
  referenceNumber?: string;
  remarks?: string;
};

async function request(teamId: string, body?: object, signal?: AbortSignal) {
  const response = await apiFetch(apiUrl(`/api/auth/teams/${teamId}/receipts`), {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Payment request failed.");
  return data;
}

export default function TeamReceipts({ teamId, admin = false }: { teamId: string; admin?: boolean }) {
  const [rows, setRows] = useState<Receipt[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    request(teamId, undefined, controller.signal)
      .then(data => setRows(data.receipts))
      .catch(() => {
        if (!controller.signal.aborted) setError("Could not load team payments. Refresh to retry.");
      });
    return () => controller.abort();
  }, [teamId]);

  return (
    <Card size="small" style={{ marginBlock: 16 }}>
      <Flex vertical gap="middle">
        <Flex justify="space-between" align="center" wrap gap="small">
          <Typography.Text strong>Team payments received</Typography.Text>
          {rows && (
            <Typography.Text strong type="success" style={{ fontSize: 18 }}>
              {currency.format(rows.reduce((sum, row) => sum + row.amountCentavos, 0) / 100)}
            </Typography.Text>
          )}
        </Flex>
        {error && <Alert type="error" showIcon title={error} />}
        {!rows && !error && <Skeleton active paragraph={{ rows: 2 }} />}
        {rows && (
          <Table<Receipt>
            rowKey="_id"
            size="small"
            dataSource={rows}
            pagination={false}
            locale={{ emptyText: "No team payments recorded yet." }}
            columns={[
              {
                title: "Received",
                render: (_, row) => (
                  <Flex vertical gap={4} align="start" style={{ overflowWrap: "anywhere" }}>
                    <Typography.Text>{dayjs(row.paidAt).format("MMM D, YYYY")}</Typography.Text>
                    <Tag color={row.method === "cash" ? "green" : "blue"}>
                      {row.method === "cash" ? "Cash" : "GCash"}
                    </Tag>
                    {admin && row.referenceNumber && (
                      <Typography.Text type="secondary">Ref. {row.referenceNumber}</Typography.Text>
                    )}
                    {admin && row.remarks && <Typography.Text>{row.remarks}</Typography.Text>}
                  </Flex>
                ),
              },
              {
                title: "Amount",
                align: "right",
                render: (_, row) => currency.format(row.amountCentavos / 100),
              },
            ]}
          />
        )}
        {admin && rows && (
          <Collapse
            size="small"
            items={[{
              key: "record",
              label: "Record payment received",
              children: (
                <ReceiptForm
                  teamId={teamId}
                  onSaved={receipt => setRows(current =>
                    [receipt, ...(current ?? [])].sort((a, b) => b.paidAt.localeCompare(a.paidAt))
                  )}
                />
              ),
            }]}
          />
        )}
      </Flex>
    </Card>
  );
}

function ReceiptForm({ teamId, onSaved }: { teamId: string; onSaved: (receipt: Receipt) => void }) {
  const [form] = Form.useForm<ReceiptInput>();
  const method = Form.useWatch("method", form);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const today = dayjs(new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Manila" }).format(new Date()));

  async function record(values: ReceiptInput) {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const { receipt } = await request(teamId, {
        amountCentavos: Math.round(values.amount * 100),
        method: values.method,
        referenceNumber: values.method === "gcash" ? values.referenceNumber?.trim() : undefined,
        paidAt: values.date.format("YYYY-MM-DD"),
        remarks: values.remarks,
      });
      onSaved(receipt);
      form.resetFields();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record payment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Form<ReceiptInput>
      form={form}
      layout="vertical"
      initialValues={{ method: "gcash", date: today }}
      disabled={saving}
      onFinish={record}
    >
      <Row gutter={12}>
        <Col xs={24} sm={12}>
          <Form.Item name="amount" label="Amount (PHP)" rules={[{ required: true, type: "number", min: 0.01 }]}>
            <InputNumber prefix="₱" min={0.01} precision={2} style={{ width: "100%" }} />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="date" label="Date received" rules={[{ required: true }]}>
            <DatePicker format="MMM D, YYYY" maxDate={today} style={{ width: "100%" }} />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="method" label="Method" rules={[{ required: true }]}>
            <Select options={[{ value: "gcash", label: "GCash" }, { value: "cash", label: "Cash" }]} />
          </Form.Item>
        </Col>
        {method === "gcash" && (
          <Col xs={24} sm={12}>
            <Form.Item
              name="referenceNumber"
              label="GCash reference"
              preserve={false}
              rules={[
                { required: true },
                { pattern: /^[a-z0-9-]{6,100}$/i, message: "Enter 6–100 letters, digits or hyphens." },
              ]}
            >
              <Input maxLength={100} />
            </Form.Item>
          </Col>
        )}
      </Row>
      <Form.Item name="remarks" label="Admin remarks (optional)">
        <Input.TextArea maxLength={500} autoSize={{ minRows: 2, maxRows: 4 }} />
      </Form.Item>
      <Flex vertical gap="small">
        {error && <Alert type="error" showIcon title={error} />}
        <Button type="primary" htmlType="submit" loading={saving}>Save payment</Button>
      </Flex>
    </Form>
  );
}
