"use client";

import { useEffect, useState } from "react";
import { Alert, Button, Card, Select, Spin, Tag } from "antd";

import RegistrationGuideLink from "@/app/components/RegistrationGuideLink";
import { getSeasons } from "@/services/season.service";
import {
  getJoinableTeams,
  sendTeamJoinRequest,
  type JoinableTeam,
} from "@/services/team.service";
import type { Season } from "@/types/season";

export default function FindTeamPanel({
  token,
  joinedSeasonIds,
}: {
  token: string;
  joinedSeasonIds: ReadonlySet<string>;
}) {
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [seasonId, setSeasonId] = useState("");
  const [teams, setTeams] = useState<JoinableTeam[]>([]);
  const [loadingSeasons, setLoadingSeasons] = useState(true);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [seasonError, setSeasonError] = useState("");
  const [teamError, setTeamError] = useState("");
  const [requestError, setRequestError] = useState("");
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [sentTeamIds, setSentTeamIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;

    async function loadSeasons() {
      try {
        const firstPage = await getSeasons(token, { limit: 100 });
        const remainingPages = await Promise.all(
          Array.from(
            { length: Math.max(0, firstPage.pagination.totalPages - 1) },
            (_, index) => getSeasons(token, { page: index + 2, limit: 100 }),
          ),
        );

        if (active) {
          setSeasons([
            ...firstPage.seasons,
            ...remainingPages.flatMap((page) => page.seasons),
          ]);
        }
      } catch (error) {
        if (active) {
          setSeasonError(
            error instanceof Error ? error.message : "Could not load seasons.",
          );
        }
      } finally {
        if (active) setLoadingSeasons(false);
      }
    }

    void loadSeasons();

    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (!seasonId) return;

    let active = true;

    getJoinableTeams(seasonId, token)
      .then(({ teams }) => {
        if (active) setTeams(teams);
      })
      .catch((error: unknown) => {
        if (active) {
          setTeamError(
            error instanceof Error ? error.message : "Could not load teams.",
          );
        }
      })
      .finally(() => {
        if (active) setLoadingTeams(false);
      });

    return () => {
      active = false;
    };
  }, [seasonId, token]);

  function selectSeason(id: string) {
    if (id === seasonId) return;

    setTeams([]);
    setTeamError("");
    setRequestError("");
    setLoadingTeams(true);
    setSeasonId(id);
  }

  async function requestToJoin(teamId: string) {
    setSendingId(teamId);
    setRequestError("");

    try {
      await sendTeamJoinRequest(seasonId, teamId, token);
      setSentTeamIds((current) => [...current, teamId]);
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : "Could not send your request.",
      );
    } finally {
      setSendingId(null);
    }
  }

  const error = seasonError || teamError || requestError;
  const availableSeasons = seasons.filter((season) => !joinedSeasonIds.has(season._id));
  const teamsByDivision = new Map<string | null, { name: string; teams: JoinableTeam[] }>();

  for (const team of teams) {
    const divisionId = team.division?._id ?? null;
    const group = teamsByDivision.get(divisionId);

    if (group) {
      group.teams.push(team);
    } else {
      teamsByDivision.set(divisionId, {
        name: team.division?.name ?? "Unassigned teams",
        teams: [team],
      });
    }
  }

  const divisionGroups = [...teamsByDivision].sort(([id, group], [otherId, otherGroup]) => {
    if (id === null) return 1;
    if (otherId === null) return -1;
    return group.name.localeCompare(otherGroup.name, undefined, { numeric: true });
  });

  return (
    <Card
      title={
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2 whitespace-normal">
          <span>Find a Team</span>
          <RegistrationGuideLink section="players" />
        </div>
      }
      style={{ borderTop: "3px solid #ea580c" }}
    >
      <div className="flex flex-col gap-4">
        <div>
          <label htmlFor="find-team-season" className="mb-1 block">
            Season
          </label>
          <Select
            id="find-team-season"
            className="w-full sm:max-w-sm"
            placeholder="Select a season"
            value={seasonId || undefined}
            loading={loadingSeasons}
            disabled={loadingSeasons || sendingId !== null || availableSeasons.length === 0}
            onChange={selectSeason}
            options={availableSeasons.map((season) => ({
              value: season._id,
              label: season.name,
            }))}
          />
        </div>

        {!loadingSeasons && !seasonError && availableSeasons.length === 0 && (
          <p>No other seasons are available.</p>
        )}

        <p className="text-sm text-[#684335]">
          If your team is missing, check with your manager to confirm the season and whether an admin has approved the team.
        </p>

        {error && <Alert type="error" title={error} showIcon />}
        {loadingTeams && <Spin />}

        {seasonId && !loadingTeams && !teamError && teams.length === 0 && (
          <p>No approved teams in this season yet.</p>
        )}

        {divisionGroups.map(([divisionId, group]) => (
          <section
            key={divisionId ?? "unassigned"}
            aria-labelledby={`find-team-division-${divisionId ?? "unassigned"}`}
            className="overflow-hidden rounded-lg border border-[#ead9d0]"
          >
            <h3
              id={`find-team-division-${divisionId ?? "unassigned"}`}
              className="bg-[#fff3eb] px-4 py-2 font-semibold text-[#684335]"
            >
              {group.name}
            </h3>
            <ul className="divide-y divide-[#ead9d0] px-4">
              {group.teams.map((team) => (
                <li
                  key={team._id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="font-medium">{team.name}</p>
                    {team.barangay && <p className="text-sm">{team.barangay}</p>}
                  </div>

                  {sentTeamIds.includes(team._id) ? (
                    <Tag color="gold">Request sent</Tag>
                  ) : (
                    <Button
                      type="primary"
                      loading={sendingId === team._id}
                      disabled={sendingId !== null}
                      onClick={() => void requestToJoin(team._id)}
                    >
                      Request to join
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Card>
  );
}
