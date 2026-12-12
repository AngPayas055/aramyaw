"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Card, Empty, Spin, Tag, Typography } from "antd";
import { ArrowRightOutlined } from "@ant-design/icons";

import RegistrationGuideLink from "@/app/components/RegistrationGuideLink";
import { getSeasons } from "@/services/season.service";
import { getMyTeams, type Team } from "@/services/team.service";

const { Title, Text, Paragraph } = Typography;

type SeasonTeams = { id: string; name: string; teams: Team[] };

function groupByDivision(teams: Team[]) {
  const groups = new Map<string, { id: string; name: string; teams: Team[] }>();

  for (const team of teams) {
    const division = team.division;
    const id = typeof division === "string" ? division : division._id;
    const name = typeof division === "string" ? division : division.name;
    const group = groups.get(id) ?? { id, name, teams: [] };

    if (typeof division !== "string") group.name = division.name;
    group.teams.push(team);
    groups.set(id, group);
  }

  return [...groups.values()].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true }),
  );
}

type DivisionDetails = {
  name: string;
  minAge?: number;
  maxAge?: number;
  minPlayers?: number;
  maxPlayers?: number;
};

function getDivisionDetails(
  division: Team["division"],
): DivisionDetails | null {
  return typeof division === "string"
    ? null
    : (division as DivisionDetails);
}

function ManagerTeamCard({ team }: { team: Team }) {
  const division = getDivisionDetails(team.division);

  return (
    <Card size="small" className="manager-team-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Text strong className="block">
            {team.name}
          </Text>
          <Text type="secondary">
            {team.barangay}
          </Text>

          {division && (
            <div className="mt-2 flex flex-wrap gap-2">
              {division.minAge != null && division.maxAge != null && (
                <Tag>
                  Ages {division.minAge}–{division.maxAge}
                </Tag>
              )}
              {division.minPlayers != null &&
                division.maxPlayers != null && (
                  <Tag>
                    {division.minPlayers}–{division.maxPlayers} players
                  </Tag>
                )}
            </div>
          )}
        </div>

        <Tag
          color={
            team.status === "approved"
              ? "green"
              : team.status === "rejected"
                ? "red"
                : "orange"
          }
        >
          {team.status.toUpperCase()}
        </Tag>
      </div>

      {team.status === "pending" && (
        <p className="mt-3 text-sm text-[#684335]">
          Players can find your team in Find a Team once an admin approves it.
        </p>
      )}

      <Button
        href={`/manager/teams/${team._id}`}
        className="mt-3"
        icon={<ArrowRightOutlined />}
      >
        Manage team
      </Button>

      {team.status === "rejected" && team.rejectionReason && (
        <Paragraph className="mb-0 mt-3" type="danger">
          Reason: {team.rejectionReason}
        </Paragraph>
      )}
    </Card>
  );
}

export default function ManagerPage() {
  const router = useRouter();
  const [seasonTeams, setSeasonTeams] = useState<SeasonTeams[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadTeams() {
      const token = localStorage.getItem("token");

      if (!token) {
        router.replace("/signin");
        return;
      }

      try {
        const seasonsResponse = await getSeasons(token, {
          page: 1,
          limit: 100,
        });

        const results = await Promise.all(
          seasonsResponse.seasons.map(async (season) => {
            const { teams } = await getMyTeams(season._id, token);
            teams.sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime(),
            );
            return { id: season._id, name: season.name, teams };
          }),
        );
        setSeasonTeams(results.filter(({ teams }) => teams.length > 0));
      } catch (cause) {
        setError(
          cause instanceof Error ? cause.message : "Failed to load your teams.",
        );
      } finally {
        setLoading(false);
      }
    }

    void loadTeams();
  }, [router]);

  return (
    <main className="manager-page">
      <div className="manager-content">
        <section className="manager-banner">
          <div>
            <Title level={2}>Manager dashboard</Title>
            <p>Register a team or manage your existing rosters.</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button
              type="primary"
              size="large"
              href="/join-league"
              icon={<ArrowRightOutlined />}
            >
              Join a League
            </Button>
            <RegistrationGuideLink section="team-managers" />
          </div>
        </section>
        <Card title="My teams">
          {loading ? (
            <Spin />
          ) : error ? (
            <Alert type="error" showIcon title={error} />
          ) : seasonTeams.length === 0 ? (
            <Empty description="You haven't registered a team yet." />
          ) : (
            <div className="flex flex-col gap-4">
              {seasonTeams.map((season) => (
                <section key={season.id} className="flex flex-col gap-3">
                  <h2 className="text-lg font-semibold">{season.name}</h2>
                  {groupByDivision(season.teams).map((group) => (
                    <section
                      key={group.id}
                      className="overflow-hidden rounded-lg border border-[#ead9d0]"
                    >
                      <h3 className="bg-[#fff3eb] px-4 py-2 font-semibold text-[#684335]">
                        {group.name}
                      </h3>
                      <div className="flex flex-col gap-3 p-3">
                        {group.teams.map((team) => (
                          <ManagerTeamCard key={team._id} team={team} />
                        ))}
                      </div>
                    </section>
                  ))}
                </section>
              ))}
            </div>
          )}
        </Card>
      </div>
    </main>
  );
}
