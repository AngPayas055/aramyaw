"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Empty,
  Input,
  Modal,
  Select,
  Skeleton,
  Tag,
  Typography,
  message,
} from "antd";
import dayjs from "dayjs";

import TeamPaymentStatusTag from "@/app/components/TeamPaymentStatusTag";
import { getSeasonById, getSeasons } from "@/services/season.service";
import {
  getSeasonTeams,
  reviewTeam,
  type AdminTeam,
} from "@/services/team.service";
import type { Season } from "@/types/season";
import TeamDetailsModal from "./TeamDetailsModal";

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

const registrationStatuses = {
  pending: { label: "Pending review", color: "orange" },
  approved: { label: "Approved", color: "green" },
  rejected: { label: "Rejected", color: "red" },
} satisfies Record<AdminTeam["status"], { label: string; color: string }>;

type StatusFilter = "all" | AdminTeam["status"];

export default function AdminTeamsPage() {
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [seasonId, setSeasonId] = useState<string>();
  const [teams, setTeams] = useState<AdminTeam[]>([]);
  const [loadingSeasons, setLoadingSeasons] = useState(true);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [error, setError] = useState("");
  const [divisionId, setDivisionId] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedTeamId, setSelectedTeamId] = useState<string>();
  const [reviewingId, setReviewingId] = useState<string>();
  const [rejectingTeam, setRejectingTeam] = useState<AdminTeam | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [messageApi, contextHolder] = message.useMessage();

  useEffect(() => {
    let ignore = false;

    async function loadSeasons() {
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Please sign in again.");

        const query = new URLSearchParams(window.location.search);
        const linkedSeasonId = query.get("seasonId");
        const linkedTeamId = query.get("teamId");
        const result = await getSeasons(token, { page: 1, limit: 100 });
        const seasons = result.seasons;
        const hasReviewLink = linkedSeasonId && linkedTeamId;

        if (hasReviewLink && !seasons.some((season) => season._id === linkedSeasonId)) {
          const { season } = await getSeasonById(linkedSeasonId, token);
          seasons.push(season);
        }
        if (ignore) return;

        const initialSeasonId = hasReviewLink ? linkedSeasonId : seasons[0]?._id;
        setSeasons(seasons);
        setSeasonId(initialSeasonId);
        setSelectedTeamId(hasReviewLink ? linkedTeamId : undefined);
        setLoadingTeams(Boolean(initialSeasonId));
      } catch (cause) {
        if (!ignore) {
          setError(
            cause instanceof Error ? cause.message : "Failed to load seasons.",
          );
        }
      } finally {
        if (!ignore) setLoadingSeasons(false);
      }
    }

    void loadSeasons();

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (!seasonId) return;

    let ignore = false;
    const requestedSeasonId = seasonId;

    async function loadTeams() {
      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Please sign in again.");

        const result = await getSeasonTeams(requestedSeasonId, token);
        if (!ignore) setTeams(result.teams);
      } catch (cause) {
        if (!ignore) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Failed to load team registrations.",
          );
        }
      } finally {
        if (!ignore) setLoadingTeams(false);
      }
    }

    void loadTeams();

    return () => {
      ignore = true;
    };
  }, [seasonId]);

  function changeSeason(value: string) {
    if (value === seasonId) return;

    setError("");
    setTeams([]);
    setSelectedTeamId(undefined);
    setDivisionId("all");
    setLoadingTeams(true);
    setSeasonId(value);
  }

  function closeRejection() {
    setRejectingTeam(null);
    setRejectionReason("");
  }

  async function handleReview(
    team: AdminTeam,
    status: "approved" | "rejected",
    reason?: string,
  ) {
    if (!seasonId || reviewingId) return;

    const token = localStorage.getItem("token");
    if (!token) {
      messageApi.error("Please sign in again.");
      return;
    }

    try {
      setReviewingId(team._id);

      const result = await reviewTeam(
        seasonId,
        team._id,
        { status, rejectionReason: reason },
        token,
      );

      setTeams((current) =>
        current.map((item) =>
          item._id === team._id
            ? {
                ...item,
                status: result.team.status,
                rejectionReason: result.team.rejectionReason,
              }
            : item,
        ),
      );

      messageApi.success(result.message);

      if (status === "rejected") closeRejection();
    } catch (cause) {
      messageApi.error(
        cause instanceof Error ? cause.message : "Review failed.",
      );
    } finally {
      setReviewingId(undefined);
    }
  }

  const divisionOptions = new Map<string, string>();

  for (const { division } of teams) {
    if (division && typeof division !== "string") {
      divisionOptions.set(division._id, division.name);
    }
  }

  const query = search.trim().toLowerCase();
  const visibleTeams = teams.filter((team) => {
    const teamDivisionId =
      typeof team.division === "string" ? team.division : team.division?._id;

    return (
      (divisionId === "all" || teamDivisionId === divisionId) &&
      (statusFilter === "all" || team.status === statusFilter) &&
      (!query ||
        [team.name, team.barangay].some((value) =>
          value?.toLowerCase().includes(query),
        ))
    );
  });

  const selectedTeam = teams.find((team) => team._id === selectedTeamId);
  const loading = loadingSeasons || loadingTeams;
  const hasFilters = Boolean(
    query || divisionId !== "all" || statusFilter !== "all",
  );

  function clearFilters() {
    setSearch("");
    setDivisionId("all");
    setStatusFilter("all");
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-6 sm:px-6">
      {contextHolder}

      <div className="mx-auto max-w-7xl">
        <Title level={2} className="mb-5!">
          Team registrations
        </Title>

        {error && (
          <Alert className="mb-5" type="error" showIcon title={error} />
        )}

        <Card size="small" className="mb-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="min-w-0">
              <label htmlFor="team-season" className="mb-1 block font-medium">
                Season
              </label>
              <Select
                id="team-season"
                className="w-full"
                value={seasonId}
                onChange={changeSeason}
                loading={loadingSeasons}
                disabled={loadingSeasons || Boolean(reviewingId) || Boolean(rejectingTeam)}
                placeholder="Select a season"
                options={seasons.map((season) => ({
                  value: season._id,
                  label: season.name,
                }))}
              />
            </div>

            <div className="min-w-0">
              <label htmlFor="team-division" className="mb-1 block font-medium">
                Division
              </label>
              <Select
                id="team-division"
                className="w-full"
                value={divisionId}
                onChange={setDivisionId}
                disabled={!seasonId || loading}
                options={[
                  { value: "all", label: "All divisions" },
                  ...Array.from(divisionOptions, ([value, label]) => ({
                    value,
                    label,
                  })),
                ]}
              />
            </div>

            <div className="min-w-0">
              <label htmlFor="team-status" className="mb-1 block font-medium">
                Registration status
              </label>
              <Select<StatusFilter>
                id="team-status"
                className="w-full"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: "all", label: "All statuses" },
                  { value: "pending", label: "Pending review" },
                  { value: "approved", label: "Approved" },
                  { value: "rejected", label: "Rejected" },
                ]}
              />
            </div>

            <div className="min-w-0">
              <label htmlFor="team-search" className="mb-1 block font-medium">
                Search
              </label>
              <Input
                id="team-search"
                allowClear
                placeholder="Team name or barangay"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
        </Card>

        {loading ? (
          <Card size="small" aria-busy="true" aria-label="Loading teams">
            <Skeleton active paragraph={{ rows: 3 }} />
          </Card>
        ) : error ? null : (
          <>
            {seasonId && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <Text type="secondary" role="status">
                  {visibleTeams.length} of {teams.length} teams
                </Text>

                {hasFilters && (
                  <Button type="link" className="px-0!" onClick={clearFilters}>
                    Clear filters
                  </Button>
                )}
              </div>
            )}

            {visibleTeams.length === 0 ? (
              <Card size="small">
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={
                    !seasonId
                      ? "No seasons have been created yet."
                      : teams.length === 0
                        ? "No teams have registered for this season."
                        : "No teams match your filters."
                  }
                />
              </Card>
            ) : (
              <div className="grid items-start gap-3 lg:grid-cols-2">
                {visibleTeams.map((team) => {
                  const status = registrationStatuses[team.status];
                  const divisionName =
                    typeof team.division === "string"
                      ? divisionOptions.get(team.division)
                      : team.division?.name;

                  return (
                    <Card key={team._id} size="small" className="min-w-0">
                      <Title level={4} className="mb-1! wrap-break-word">
                        {team.name}
                      </Title>

                      <Text type="secondary" className="block wrap-break-word">
                        {[divisionName, team.barangay].filter(Boolean).join(" · ")}
                      </Text>

                      <div className="mt-3 flex flex-wrap gap-y-2">
                        <Tag color={status.color}>{status.label}</Tag>
                        <TeamPaymentStatusTag status={team.paymentStatus} showLabel />
                      </div>

                      <Text type="secondary" className="mt-3 block text-xs!">
                        Submitted {dayjs(team.createdAt).format("MMM D, YYYY")}
                      </Text>

                      <div className="mt-3 flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                        <Button onClick={() => setSelectedTeamId(team._id)}>
                          View details
                        </Button>

                        {team.status === "pending" && (
                          <>
                            <Button
                              type="primary"
                              loading={reviewingId === team._id && !rejectingTeam}
                              disabled={Boolean(reviewingId)}
                              onClick={() => void handleReview(team, "approved")}
                            >
                              Approve
                            </Button>

                            <Button
                              danger
                              disabled={Boolean(reviewingId)}
                              onClick={() => setRejectingTeam(team)}
                            >
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {selectedTeam && seasonId && (
        <TeamDetailsModal
          key={`${seasonId}:${selectedTeam._id}`}
          team={selectedTeam}
          seasonId={seasonId}
          onClose={() => setSelectedTeamId(undefined)}
          onPaymentReviewed={(paymentStatus) => {
            setTeams((current) =>
              current.map((team) =>
                team._id === selectedTeam._id ? { ...team, paymentStatus } : team,
              ),
            );
          }}
        />
      )}

      <Modal
        title={`Reject ${rejectingTeam?.name ?? "team"}?`}
        open={Boolean(rejectingTeam)}
        okText="Reject registration"
        okButtonProps={{
          danger: true,
          loading: Boolean(reviewingId && reviewingId === rejectingTeam?._id),
          disabled: !rejectionReason.trim(),
        }}
        onOk={() => {
          if (rejectingTeam && rejectionReason.trim()) {
            void handleReview(rejectingTeam, "rejected", rejectionReason.trim());
          }
        }}
        onCancel={() => {
          if (!reviewingId) closeRejection();
        }}
      >
        <Paragraph type="secondary">
          The manager will see this reason on their dashboard.
        </Paragraph>
        <TextArea
          aria-label="Rejection reason"
          rows={3}
          maxLength={500}
          showCount
          value={rejectionReason}
          onChange={(event) => setRejectionReason(event.target.value)}
          placeholder="Explain what needs to be corrected"
        />
      </Modal>
    </main>
  );
}
