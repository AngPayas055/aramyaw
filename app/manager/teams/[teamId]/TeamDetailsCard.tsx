"use client";

import { useState } from "react";
import { Alert, Button, Card, Descriptions, Form, Input, Modal, message } from "antd";

import { updateTeamDetails, type Team, type TeamDetails } from "@/services/team.service";

interface TeamDetailsCardProps {
  team: Team;
  seasonId: string;
  onSaved: (details: TeamDetails) => void;
}

export default function TeamDetailsCard({ team, seasonId, onSaved }: TeamDetailsCardProps) {
  const [form] = Form.useForm<TeamDetails>();
  const [messageApi, messageContext] = message.useMessage();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function openEditor() {
    setError("");
    form.setFieldsValue({
      name: team.name,
      barangay: team.barangay,
      coach: team.coach,
      assistantCoach: team.assistantCoach ?? "",
      notes: team.notes ?? "",
    });
    setOpen(true);
  }

  async function saveDetails(values: TeamDetails) {
    if (saving) return;

    const token = localStorage.getItem("token");
    if (!token) {
      setError("Please sign in again.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const result = await updateTeamDetails(seasonId, team._id, values, token);
      onSaved(result.team);
      setOpen(false);
      messageApi.success(result.message);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save team details.");
    } finally {
      setSaving(false);
    }
  }

  const coachName = [team.coach?.firstName, team.coach?.lastName].filter(Boolean).join(" ");

  return (
    <Card
      title="Team and coach details"
      className="mb-4"
      extra={<Button onClick={openEditor}>Edit details</Button>}
    >
      {messageContext}
      <Descriptions column={{ xs: 1, sm: 2 }} size="small">
        <Descriptions.Item label="Team name">{team.name}</Descriptions.Item>
        <Descriptions.Item label="Barangay or community">{team.barangay}</Descriptions.Item>
        <Descriptions.Item label="Head coach">{coachName || "—"}</Descriptions.Item>
        <Descriptions.Item label="Coach email">{team.coach?.email || "—"}</Descriptions.Item>
        <Descriptions.Item label="Coach contact number">{team.coach?.contactNumber || "—"}</Descriptions.Item>
        <Descriptions.Item label="Assistant coach">{team.assistantCoach || "—"}</Descriptions.Item>
        {team.notes && <Descriptions.Item label="Notes" span="filled">{team.notes}</Descriptions.Item>}
      </Descriptions>

      <Modal
        title="Edit team and coach details"
        open={open}
        forceRender
        onCancel={() => { if (!saving) setOpen(false); }}
        onOk={() => form.submit()}
        okText="Save changes"
        confirmLoading={saving}
        cancelButtonProps={{ disabled: saving }}
      >
        {error && <Alert className="mb-4" type="error" showIcon title={error} />}
        <Form form={form} layout="vertical" disabled={saving} onFinish={saveDetails}>
          <Form.Item
            label="Team name"
            name="name"
            rules={[{ required: true, whitespace: true, min: 2, max: 80, transform: (value: string) => value?.trim() }]}
          >
            <Input maxLength={80} />
          </Form.Item>
          <Form.Item label="Barangay or community" name="barangay" rules={[{ required: true, whitespace: true }]}>
            <Input />
          </Form.Item>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item label="Coach first name" name={["coach", "firstName"]} rules={[{ required: true, whitespace: true }]}>
              <Input />
            </Form.Item>
            <Form.Item label="Coach last name" name={["coach", "lastName"]} rules={[{ required: true, whitespace: true }]}>
              <Input />
            </Form.Item>
            <Form.Item label="Coach email" name={["coach", "email"]} rules={[{ required: true, type: "email" }]}>
              <Input type="email" />
            </Form.Item>
            <Form.Item label="Coach contact number" name={["coach", "contactNumber"]} rules={[{ required: true, whitespace: true }]}>
              <Input type="tel" />
            </Form.Item>
          </div>
          <Form.Item label="Assistant coach (optional)" name="assistantCoach">
            <Input />
          </Form.Item>
          <Form.Item label="Notes (optional)" name="notes" rules={[{ max: 500 }]}>
            <Input.TextArea rows={3} maxLength={500} />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
