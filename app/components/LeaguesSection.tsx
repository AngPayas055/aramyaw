"use client";

import { useEffect, useState } from "react";
import {
  CalendarOutlined,
  LoadingOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";

import { getOpenSeasons, getSeasons } from "@/services/season.service";
import { getAllDivisions } from "@/services/division.service";
import type { Season } from "@/types/season";
import type { Division } from "@/types/division";
import Link from "next/link";
import ProofStrip from "./ProofStrip";

const seasonStatusLabels: Record<string, string> = {
  registration_open: "Registration Open",
  registration_closed: "Registration Closed",
  ongoing: "Season Ongoing",
  completed: "Season Completed",
};

const seasonPriority: Record<string, number> = {
  registration_open: 1,
  ongoing: 2,
  registration_closed: 3,
  completed: 4,
};

function selectFeaturedSeason(seasons: Season[]) {
  return seasons
    .filter(
      (season) =>
        season.status !== "draft" &&
        season.status !== "cancelled",
    )
    .sort((a, b) => {
      const priorityDifference =
        (seasonPriority[a.status] ?? 99) -
        (seasonPriority[b.status] ?? 99);

      if (priorityDifference !== 0) {
        return priorityDifference;
      }

      return (
        new Date(b.startDate).getTime() -
        new Date(a.startDate).getTime()
      );
    })[0];
}

function getDivisionDescription(division: Division) {
  if (division.description) {
    return division.description;
  }

  if (
    division.minAge !== undefined &&
    division.maxAge !== undefined
  ) {
    return `Open to players ages ${division.minAge} to ${division.maxAge}.`;
  }

  if (division.maxAge !== undefined) {
    return `Open to players ${division.maxAge} years old and below.`;
  }

  if (division.minAge !== undefined) {
    return `Open to players ${division.minAge} years old and above.`;
  }

  return "Open division for eligible community basketball teams.";
}

export default function LeaguesSection() {
  const [cups, setCups] = useState<{ season: Season; divisions: Division[] | null }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadLeague() {
      try {
        setLoading(true);
        setError("");

        const openSeasons = await getOpenSeasons("");
        const fallback = openSeasons.length === 0
          ? selectFeaturedSeason((await getSeasons("", { page: 1, limit: 20 })).seasons)
          : undefined;
        const seasons = fallback ? [fallback] : openSeasons;
        const results = await Promise.allSettled(
          seasons.map((season) => getAllDivisions(season._id, "")),
        );

        setCups(seasons.map((season, index) => {
          const result = results[index];
          return { season, divisions: result.status === "fulfilled" ? result.value : null };
        }));
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Failed to load league information.",
        );
      } finally {
        setLoading(false);
      }
    }

    void loadLeague();
  }, []);

  const divisionCount = loading || error || cups.some(({ divisions }) => divisions === null)
    ? null
    : cups.reduce((total, { divisions }) => total + (divisions?.length ?? 0), 0);

  return (
    <>
      <ProofStrip divisionCount={divisionCount} />
      <section id="leagues" className="section leagues-section">
        <div className="section-heading">
          <div>
            <p className="kicker">Play with your division</p>

            <h2>
              League basketball
              <br />
              for every generation.
            </h2>
          </div>

          <p>
            Aramyaw organizes community tournaments throughout the year,
            giving local players a place to compete, grow, and represent
            their teams.
          </p>
        </div>

        {loading && (
          <div className="league-state">
            <LoadingOutlined spin />
            <p>Loading tournaments...</p>
          </div>
        )}

        {!loading && error && (
          <div className="league-state league-state-error">
            <p>{error}</p>
          </div>
        )}

        {!loading && !error && cups.length === 0 && (
          <div className="league-state">
            <TeamOutlined />
            <h3>No active season yet</h3>
            <p>Please check again for upcoming Aramyaw tournaments.</p>
          </div>
        )}

        {!loading && !error && cups.map(({ season, divisions }) => (
          <section key={season._id} className="league-cup" aria-labelledby={`cup-${season._id}`}>
            <div className="featured-season">
              <div>
                <span
                  className={`season-status season-status-${season.status}`}
                >
                  {seasonStatusLabels[season.status] ?? season.status}
                </span>

                <h3 id={`cup-${season._id}`}>{season.name}</h3>

                {season.description && <p>{season.description}</p>}
              </div>

              <div className="season-dates">
                <CalendarOutlined />

                <span>
                  {dayjs(season.startDate).format("MMM D, YYYY")}
                  {" — "}
                  {dayjs(season.endDate).format("MMM D, YYYY")}
                </span>
              </div>
            </div>

            {divisions === null ? (
              <div className="league-state league-state-error">
                <p>Could not load divisions for {season.name}.</p>
              </div>
            ) : divisions.length > 0 ? (
              <div className="division-grid">
                {divisions.map((division, index) => {
                  const card = (
                    <article className={`division-card ${index === 0 ? "featured" : ""}`}>
                      <TeamOutlined />
                      <div>
                        <h4>{division.name}</h4>
                        <p>{getDivisionDescription(division)}</p>
                        <small>
                          {division.minPlayers}{String.fromCharCode(8211)}{division.maxPlayers} players per team
                        </small>
                      </div>
                    </article>
                  );

                  return season.status === "registration_open" && division.registrationEnabled ? (
                    <Link
                      key={division._id}
                      href={{
                        pathname: "/join-league",
                        query: { seasonId: season._id, divisionId: division._id },
                      }}
                      className="division-card-link"
                      aria-label={`Join ${division.name} in ${season.name}`}
                    >
                      {card}
                    </Link>
                  ) : (
                    <div key={division._id}>{card}</div>
                  );
                })}
              </div>
            ) : (
              <div className="league-state">
                <TeamOutlined />
                <h3>Divisions coming soon</h3>
                <p>
                  Divisions for {season.name} have not been announced yet.
                </p>
              </div>
            )}
          </section>
        ))}
      </section>
    </>
  );
}
