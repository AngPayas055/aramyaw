"use client";

import TeamReceipts from "@/app/components/TeamReceipts";

import { useEffect, useState } from "react";
import { Alert, Card, Form, Spin, InputNumber, Button } from "antd";
import PlayerPaymentForm from "./PlayerPaymentForm";
import { apiFetch, apiUrl } from "@/services/api";
import FindTeamPanel from "./FindTeamPanel";

type PlayerTeam = {
  _id: string;
  name: string;
  barangay: string;
  season: { _id: string; name: string } | null;
  division: {
    name: string;
    playerRegistrationFeeCentavos?: number | null;
  } | null;
  manager: { firstName: string; lastName: string } | null;
  players: {
    _id: string;
    firstName: string;
    lastName: string;
    jerseyNumber?: number | null;
    isMe?: boolean;
  }[];
};

function JerseyNumberForm({
  teamId,
  token,
  initialNumber,
  onSaved,
}: {
  teamId: string;
  token: string;
  initialNumber?: number | null;
  onSaved: (number: number | null) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  }>();

  async function save({ jerseyNumber }: { jerseyNumber?: number | null }) {
    setSaving(true);
    setFeedback(undefined);

    try {
      const response = await apiFetch(
        apiUrl(`/api/auth/player-teams/${encodeURIComponent(teamId)}/jersey-number`),
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ jerseyNumber: jerseyNumber ?? null }),
        },
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Could not save your jersey number.");
      }

      onSaved(data.player.jerseyNumber);
      setFeedback({ type: "success", message: "Jersey number saved." });
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error ? error.message : "Could not save your jersey number.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Form
      className="mt-4"
      layout="vertical"
      initialValues={{ jerseyNumber: initialNumber ?? null }}
      onValuesChange={() => setFeedback(undefined)}
      onFinish={(values) => void save(values)}
    >
      <Form.Item
        label="Jersey number"
        name="jerseyNumber"
        extra="Use a number from 0 to 99, or leave it blank to clear it."
        rules={[{ type: "integer", min: 0, max: 99 }]}
      >
        <InputNumber min={0} max={99} disabled={saving} />
      </Form.Item>

      <Button htmlType="submit" loading={saving}>
        Save jersey number
      </Button>

      {feedback && (
        <Alert className="mt-3" type={feedback.type} title={feedback.message} showIcon />
      )}
    </Form>
  );
}
export default function PlayerTeamsPanel({ token }: { token: string }) {
  const [teams, setTeams] = useState<PlayerTeam[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadTeams() {
      try {
        const response = await apiFetch(apiUrl("/api/auth/player-teams"), {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Could not load your teams. Refresh to try again.");
        }

        const data: { teams: PlayerTeam[] } = await response.json();

        if (!controller.signal.aborted) {
          setTeams(data.teams);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error ? error.message : "Could not load your teams.",
          );
        }
      }
    }

    void loadTeams();
    return () => controller.abort();
  }, [token]);

  if (error) {
    return <Alert className="mt-6" type="error" title={error} showIcon />;
  }

  if (teams === null) {
    return <Spin className="mt-6" />;
  }

  const joinedSeasonIds = new Set(
    teams.flatMap((team) => (team.season ? [team.season._id] : [])),
  );

  return (
    <div className="flex flex-col gap-4">
      <FindTeamPanel token={token} joinedSeasonIds={joinedSeasonIds} />
      {teams.length > 0 && (
        <MyTeams teams={teams} token={token} setTeams={setTeams} />
      )}
    </div>
  );
}

function MyTeams({
  teams,
  token,
  setTeams,
}: {
  teams: PlayerTeam[];
  token: string;
  setTeams: React.Dispatch<React.SetStateAction<PlayerTeam[] | null>>;
}) {
  return (
    <section aria-label="My teams" className="flex flex-col gap-4">
      {teams.map((team) => {
        const currentPlayer = team.players.find((player) => player.isMe);
        const fee = team.division?.playerRegistrationFeeCentavos;
        const teamDetails = [team.season?.name, team.division?.name, team.barangay]
          .filter(Boolean)
          .join(" · ");

        return (
          <Card
            key={team._id}
            className="overflow-hidden"
            style={{ borderTop: "3px solid #b83d16" }}
          >
            <div className="rounded-xl bg-[#fff1e7] p-4">
              <h3 className="text-xl font-bold wrap-anywhere">{team.name}</h3>
              {teamDetails && (
                <p className="mt-1 text-sm text-[#684335]">{teamDetails}</p>
              )}
              {team.manager && (
                <p className="mt-2 text-sm">
                  <span className="font-semibold">Manager</span>{" "}
                  {team.manager.firstName} {team.manager.lastName}
                </p>
              )}
            </div>

            {currentPlayer && (
              <details className="mt-4 rounded-xl border border-[#efdfc1] bg-[#fffbef] p-4">
                <summary className="cursor-pointer rounded text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#b83d16]">
                  Jersey number{" "}
                  <span className="font-bold text-[#824019]">
                    {currentPlayer.jerseyNumber == null
                      ? "Not set"
                      : `#${currentPlayer.jerseyNumber}`}
                  </span>
                  <span className="ml-2 font-medium underline">Edit</span>
                </summary>

                <JerseyNumberForm
                  teamId={team._id}
                  token={token}
                  initialNumber={currentPlayer.jerseyNumber}
                  onSaved={(jerseyNumber) => {
                    setTeams((current) =>
                      current?.map((item) =>
                        item._id === team._id
                          ? {
                              ...item,
                              players: item.players.map((player) =>
                                player._id === currentPlayer._id
                                  ? { ...player, jerseyNumber }
                                  : player,
                              ),
                            }
                          : item,
                      ) ?? null,
                    );
                  }}
                />
              </details>
            )}

            <TeamReceipts teamId={team._id} />
            <div className="mt-4 rounded-xl border border-[#eaded2] p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h3 className="font-semibold">Registration payment</h3>
                <span className="text-sm font-semibold">
                  {fee == null
                    ? "Fee not set"
                    : new Intl.NumberFormat("en-PH", {
                        style: "currency",
                        currency: "PHP",
                      }).format(fee / 100)}
                </span>
              </div>

              <PlayerPaymentForm
                teamId={team._id}
                token={token}
                feeCentavos={fee}
              />
            </div>

            <details className="mt-4 rounded-xl border border-[#eaded2] p-4">
              <summary className="cursor-pointer rounded font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#b83d16]">
                Team roster ({team.players.length})
              </summary>

              <ul className="mt-3 divide-y divide-[#eaded2]">
                {team.players.map((player) => (
                  <li
                    key={player._id}
                    className="flex items-start gap-3 py-2 text-sm"
                  >
                    <span className="min-w-10 shrink-0 rounded bg-[#f7eee5] px-1.5 py-0.5 text-center font-semibold">
                      {player.jerseyNumber == null ? "—" : `#${player.jerseyNumber}`}
                    </span>
                    <span className="min-w-0 wrap-anywhere">
                      {player.firstName} {player.lastName}
                      {player.isMe && (
                        <span className="ml-2 font-semibold text-[#824019]">You</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          </Card>
        );
      })}
    </section>
  );
}
