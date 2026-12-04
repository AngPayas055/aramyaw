"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Alert,
  Button,
  Card,
  Empty,
  message,
  Skeleton,
  Statistic,
  Table,
  Tag,
  Typography,
} from "antd";
import { ReloadOutlined } from "@ant-design/icons";
import dayjs from "dayjs";

import {
  getAdminDashboard,
  type AdminDashboardData,
} from "@/services/admin.service";
import { reviewTeam, type AdminTeam } from "@/services/team.service";
import type { SeasonStatus } from "@/types/season";
import TeamDetailsModal from "./teams/TeamDetailsModal";

const { Title, Text } = Typography;

const seasonLabels: Record<SeasonStatus, string> = {
  draft: "Draft",
  registration_open: "Registration open",
  registration_closed: "Registration closed",
  ongoing: "Ongoing",
  completed: "Completed",
  cancelled: "Cancelled",
};

function statusColor(status: AdminTeam["status"]) {
  return status === "approved"
    ? "green"
    : status === "rejected"
      ? "red"
      : "orange";
}

function seasonIdOf(team: AdminTeam) {
  return typeof team.season === "string" ? team.season : team.season?._id;
}

export default function AdminPage() {
  const [messageApi, messageContext] = message.useMessage();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedTeam, setSelectedTeam] = useState<AdminTeam | null>(null);
  const [approvingTeamId, setApprovingTeamId] = useState<string>();

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("Please sign in again.");
        }

        const result = await getAdminDashboard(token, controller.signal);

        if (!controller.signal.aborted) {
          setData(result);
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Failed to load the dashboard.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadDashboard();

    return () => controller.abort();
  }, [refreshKey]);

  function refreshDashboard() {
    setLoading(true);
    setError("");
    setRefreshKey((current) => current + 1);
  }

  async function approveTeam(team: AdminTeam) {
    const seasonId = seasonIdOf(team);
    if (!seasonId || loading || approvingTeamId || team.status !== "pending") {
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      messageApi.error("Please sign in again.");
      return;
    }

    setApprovingTeamId(team._id);
    try {
      const result = await reviewTeam(
        seasonId,
        team._id,
        { status: "approved" },
        token,
      );

      setData((current) => {
        if (!current) return current;

        return {
          ...current,
          stats: {
            ...current.stats,
            registeredTeams: current.stats.registeredTeams + 1,
            pendingRegistrations: Math.max(0, current.stats.pendingRegistrations - 1),
          },
          recentTeams: current.recentTeams.map((item) =>
            item._id === team._id ? { ...item, status: result.team.status } : item,
          ),
        };
      });
      setSelectedTeam((current) =>
        current?._id === team._id ? { ...current, status: result.team.status } : current,
      );
      messageApi.success(result.message);
      refreshDashboard();
    } catch (cause) {
      messageApi.error(cause instanceof Error ? cause.message : "Approval failed.");
    } finally {
      setApprovingTeamId(undefined);
    }
  }

  function renderApproveButton(team: AdminTeam) {
    if (team.status !== "pending" || !seasonIdOf(team)) return null;

    return (
      <Button
        type="primary"
        size="small"
        aria-label={`Approve ${team.name} registration`}
        loading={approvingTeamId === team._id}
        disabled={loading || Boolean(approvingTeamId)}
        onClick={() => void approveTeam(team)}
      >
        Approve
      </Button>
    );
  }

  const selectedSeasonId = selectedTeam ? seasonIdOf(selectedTeam) : undefined;
  const initialLoading = loading && !data;
  const pendingRegistrations = data?.stats.pendingRegistrations;
  const registrationEmptyText =
    error && !data
      ? "Registration data is unavailable."
      : "No team registrations yet.";

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-6 sm:px-6">
      {messageContext}
      <div className="mx-auto max-w-7xl">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Title level={2} className="m-0!">
            Admin Dashboard
          </Title>

          <Button
            icon={<ReloadOutlined />}
            loading={loading}
            disabled={Boolean(approvingTeamId)}
            onClick={refreshDashboard}
          >
            Refresh
          </Button>
        </header>

        {error && (
          <Alert
            className="mb-5"
            type="error"
            showIcon
            title={error}
            description={
              data
                ? "Showing the last successfully loaded data."
                : "Use Refresh to try again."
            }
          />
        )}

        <Card size="small" className="mb-5">
          <div className="grid grid-cols-2 gap-4">
            <Statistic
              title="Approved teams"
              value={data?.stats.registeredTeams ?? "—"}
              loading={initialLoading}
            />
            <Statistic
              title="Roster entries"
              value={data?.stats.players ?? "—"}
              loading={initialLoading}
            />
          </div>
        </Card>

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <section className="min-w-0" aria-label="Team registrations">
            <Card
              size="small"
              title="Recent registrations"
              extra={<Link href="/admin/teams">View teams</Link>}
            >
              {pendingRegistrations !== undefined && (
                <div className="mb-3">
                  {pendingRegistrations > 0 ? (
                    <Tag color="orange">
                      {pendingRegistrations} awaiting review
                    </Tag>
                  ) : (
                    <Text type="secondary">No teams awaiting review</Text>
                  )}
                </div>
              )}

              <div className="sm:hidden">
                {initialLoading ? (
                  <Skeleton active paragraph={{ rows: 2 }} />
                ) : data?.recentTeams.length ? (
                  <ul className="m-0 list-none divide-y divide-gray-100 p-0">
                    {data.recentTeams.map((team) => (
                      <li
                        key={team._id}
                        className="flex items-start justify-between gap-2 py-3"
                      >
                        <div className="min-w-0">
                          <button
                            type="button"
                            className="cursor-pointer break-words text-left font-semibold text-[#f15a24] hover:underline"
                            onClick={() => setSelectedTeam(team)}
                          >
                            {team.name}
                          </button>
                          <Text
                            type="secondary"
                            className="block break-words text-xs!"
                          >
                            {typeof team.season === "string"
                              ? "Season unavailable"
                              : team.season?.name ?? "Season unavailable"}
                            {" · "}
                            {typeof team.division === "string"
                              ? "Division unavailable"
                              : team.division?.name ?? "Division unavailable"}
                          </Text>
                          <Text type="secondary" className="block text-xs!">
                            {dayjs(team.createdAt).format("MMM D, YYYY")}
                          </Text>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-2">
                          <Tag className="me-0!" color={statusColor(team.status)}>
                            {team.status}
                          </Tag>
                          {renderApproveButton(team)}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={registrationEmptyText}
                  />
                )}
              </div>

              <div className="hidden sm:block">
                <Table<AdminTeam>
                  rowKey="_id"
                  dataSource={data?.recentTeams ?? []}
                  loading={initialLoading}
                  pagination={false}
                  size="small"
                  scroll={{ x: 640 }}
                  locale={{ emptyText: registrationEmptyText }}
                  columns={[
                    {
                      title: "Team",
                      key: "team",
                      render: (_, team) => (
                        <button
                          type="button"
                          className="cursor-pointer text-left font-semibold text-[#f15a24] hover:underline"
                          onClick={() => setSelectedTeam(team)}
                        >
                          {team.name}
                        </button>
                      ),
                    },
                    {
                      title: "Season",
                      key: "season",
                      render: (_, team) =>
                        typeof team.season === "string"
                          ? "Unavailable"
                          : team.season?.name ?? "Unavailable",
                    },
                    {
                      title: "Division",
                      key: "division",
                      render: (_, team) =>
                        typeof team.division === "string"
                          ? "Unavailable"
                          : team.division?.name ?? "Unavailable",
                    },
                    {
                      title: "Status",
                      dataIndex: "status",
                      render: (status: AdminTeam["status"]) => (
                        <Tag color={statusColor(status)}>{status}</Tag>
                      ),
                    },
                    {
                      title: "Submitted",
                      dataIndex: "createdAt",
                      render: (date: string) =>
                        dayjs(date).format("MMM D, YYYY"),
                    },
                    {
                      title: "Actions",
                      key: "actions",
                      render: (_, team) => renderApproveButton(team),
                    },
                  ]}
                />
              </div>
            </Card>
          </section>

          <section className="min-w-0" aria-label="Active seasons">
            <Card
              size="small"
              title="Active seasons"
              extra={<Link href="/admin/seasons">View seasons</Link>}
            >
              {initialLoading ? (
                <Skeleton active />
              ) : !data?.activeSeasons.length ? (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={
                    error && !data
                      ? "Season data is unavailable."
                      : "No active seasons yet."
                  }
                />
              ) : (
                <div className="divide-y divide-gray-100">
                  {data.activeSeasons.map((season) => (
                    <div
                      key={season._id}
                      className="py-3 first:pt-0 last:pb-0"
                    >
                      <Text strong className="mb-2 block">
                        {season.name}
                      </Text>

                      <Tag
                        color={
                          season.status === "ongoing"
                            ? "green"
                            : season.status === "registration_open"
                              ? "blue"
                              : "orange"
                        }
                      >
                        {seasonLabels[season.status]}
                      </Tag>

                      <Text type="secondary" className="mt-1 block text-xs!">
                        {dayjs(season.startDate).format("MMM D, YYYY")}
                        {" – "}
                        {dayjs(season.endDate).format("MMM D, YYYY")}
                      </Text>
                      <Text type="secondary" className="mt-1 block text-xs!">
                        Registration opens{" "}
                        {season.registrationOpensAt
                          ? dayjs(season.registrationOpensAt).format("MMM D, YYYY h:mm A")
                          : "—"}
                      </Text>
                      <Text type="secondary" className="block text-xs!">
                        Registration closes{" "}
                        {season.registrationClosesAt
                          ? dayjs(season.registrationClosesAt).format("MMM D, YYYY h:mm A")
                          : "—"}
                      </Text>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </section>
        </div>

        {selectedTeam && selectedSeasonId && (
          <TeamDetailsModal
            key={selectedTeam._id}
            team={selectedTeam}
            seasonId={selectedSeasonId}
            onClose={() => setSelectedTeam(null)}
          />
        )}
      </div>
    </main>
  );
}
