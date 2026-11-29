"use client";

import { useEffect, useState } from "react";
import { Alert, Card, Form, Spin, InputNumber, Button } from "antd";
import PlayerPaymentForm from "./PlayerPaymentForm";
import { apiUrl } from "@/services/api";
import FindTeamPanel from "./FindTeamPanel";

type PlayerTeam = {
  _id: string;
  name: string;
  barangay: string;
  season: { name: string } | null;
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
      const response = await fetch(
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
        const response = await fetch(apiUrl("/api/auth/player-teams"), {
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

  if (teams.length === 0) {
    return <FindTeamPanel token={token} />;
  }

  return (
    <Card
      title={teams.length === 1 ? "My team" : "My teams"}
      style={{ borderTop: "3px solid #059669" }}
    >
      <ul className="space-y-4">
        {teams.map((team) => (
          <li key={team._id}>
            {team.players.filter((player) => player.isMe).map((player) => (
            <JerseyNumberForm
              key={player._id}
              teamId={team._id}
              token={token}
              initialNumber={player.jerseyNumber}
              onSaved={(jerseyNumber) => {
                setTeams((current) =>
                  current?.map((item) =>
                    item._id === team._id
                      ? {
                          ...item,
                          players: item.players.map((row) =>
                            row._id === player._id ? { ...row, jerseyNumber } : row,
                          ),
                        }
                      : item,
                  ) ?? null,
                );
              }}
            />
          ))}
            <p className="font-semibold">{team.name}</p>
            <p className="text-sm">
              {[team.season?.name, team.division?.name, team.barangay]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <p className="mt-2 text-sm">
              <span className="font-medium">Registration fee:</span>{" "}
              {team.division?.playerRegistrationFeeCentavos == null
                ? "Not set yet"
                : new Intl.NumberFormat("en-PH", {
                    style: "currency",
                    currency: "PHP",
                  }).format(team.division.playerRegistrationFeeCentavos / 100)}
            </p>
            <PlayerPaymentForm
              teamId={team._id}
              token={token}
              feeCentavos={team.division?.playerRegistrationFeeCentavos}
            />
            <p className="mt-3 text-sm">
              <span className="font-medium">Manager:</span>{" "}
              {team.manager
                ? `${team.manager.firstName} ${team.manager.lastName}`
                : "Unavailable"}
            </p>

            <h3 className="mt-4 font-medium">Players ({team.players.length})</h3>

            <ul className="mt-2 divide-y">
              {team.players.map((player) => (
                <li key={player._id} className="flex items-center gap-2 py-2 text-sm">
                  {player.jerseyNumber != null && (
                    <span className="font-medium">#{player.jerseyNumber}</span>
                  )}
                  <span>
                    {player.firstName} {player.lastName}
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </Card>
  );
}