import { apiFetch, apiUrl } from "./api";
import type { TeamPayments } from "./payment.service";

export interface TeamDetails {
  name: string;
  barangay: string;
  coach: {
    firstName: string;
    lastName: string;
    email: string;
    contactNumber: string;
  };
  assistantCoach?: string;
  notes?: string;
}

export interface Team extends TeamDetails {
  _id: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  season: string | { _id: string; name: string; status: string };
  division:
  | string
  | {
      _id: string;
      name: string;
      description?: string;
      minAge?: number;
      maxAge?: number;
      ageCutoffDate?: string;
      minPlayers?: number;
      maxPlayers?: number;
      registrationFeeCentavos?: number;
    };
  createdAt: string;
}

export interface CreateTeamPayload {
  divisionId: string;
  teamName: string;
  barangay: string;
  coachFirstName: string;
  coachLastName: string;
  coachEmail: string;
  coachContactNumber: string;
  assistantCoach?: string;
  notes?: string;
  acceptedTerms: boolean;
}

export interface AdminTeam extends Team {
  paymentStatus?: TeamPayments["paymentStatus"] | null;
  manager: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    contactNumber: string;
  };
}

export async function createTeam(
  seasonId: string,
  payload: CreateTeamPayload,
  token: string,
): Promise<{ message: string; team: Team }> {
  const response = await apiFetch(
    apiUrl(`/api/seasons/${encodeURIComponent(seasonId)}/teams`),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to submit team registration.");
  }

  return data;
}

export async function getMyTeams(
  seasonId: string,
  token: string,
): Promise<{ teams: Team[] }> {
  const response = await apiFetch(
    apiUrl(`/api/seasons/${encodeURIComponent(seasonId)}/teams/mine`),
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to load your teams.");
  }

  return data;
}

export async function updateTeamDetails(
  seasonId: string,
  teamId: string,
  details: TeamDetails,
  token: string,
): Promise<{ message: string; team: TeamDetails }> {
  const response = await apiFetch(
    apiUrl(`/api/seasons/${encodeURIComponent(seasonId)}/teams/${encodeURIComponent(teamId)}`),
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(details),
    },
  );

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Could not save team details.");
  }

  return data;
}

export async function getSeasonTeams(
  seasonId: string,
  token: string,
): Promise<{ teams: AdminTeam[] }> {
  const response = await apiFetch(
    apiUrl(`/api/seasons/${encodeURIComponent(seasonId)}/teams`),
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to load team registrations.");
  }

  return data;
}

export async function reviewTeam(
  seasonId: string,
  teamId: string,
  payload: {
    status: "approved" | "rejected";
    rejectionReason?: string;
  },
  token: string,
): Promise<{ message: string; team: AdminTeam }> {
  const response = await apiFetch(
    apiUrl(
      `/api/seasons/${encodeURIComponent(seasonId)}/teams/${encodeURIComponent(teamId)}/review`,
    ),
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to review team registration.");
  }

  return data;
}
export type VerificationStatus = "unverified" | "verified";
export type PlayingStatus = "allowed" | "suspended" | "banned";

export interface Player {
  _id: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  jerseyNumber?: number;
  verificationStatus?: VerificationStatus;
  playingStatus?: PlayingStatus;
  statusReason?: string;
  suspensionUntil?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  statusUpdatedBy?: string;
  statusUpdatedAt?: string;
  registrationPaymentStatus?: "unpaid" | "pending" | "paid" | "rejected" | null;
}

export type PlayerInput = Pick<
  Player,
  "firstName" | "lastName" | "birthDate" | "jerseyNumber"
>;

export interface PlayerStatusInput {
  verificationStatus: VerificationStatus;
  playingStatus: PlayingStatus;
  statusReason?: string;
  suspensionUntil?: string;
  firstName?: string;
  lastName?: string;
  birthDate?: string;
}

function playerPath(seasonId: string, teamId: string) {
  return `/api/seasons/${encodeURIComponent(seasonId)}/teams/${encodeURIComponent(teamId)}/players`;
}

async function playerRequest<T>(
  path: string,
  token: string,
  method = "GET",
  body?: PlayerInput | PlayerStatusInput | { status: JoinRequestDecision },
): Promise<T> {
  const response = await apiFetch(apiUrl(path), {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "Could not save player.");
  }

  return response.json();
}

export function updatePlayerStatus(
  seasonId: string,
  teamId: string,
  playerId: string,
  token: string,
  input: PlayerStatusInput,
) {
  return playerRequest<{ message: string; player: Player }>(
    `${playerPath(seasonId, teamId)}/${encodeURIComponent(playerId)}/status`,
    token,
    "PATCH",
    input,
  );
}

export function updatePlayerAccountStatus(
  accountId: string,
  token: string,
  input: PlayerStatusInput,
) {
  return playerRequest<{ account: Player }>(
    `/api/admin/player-accounts/${encodeURIComponent(accountId)}`,
    token,
    "PATCH",
    input,
  );
}

export function getPlayers(
  seasonId: string,
  teamId: string,
  token: string,
) {
  return playerRequest<{ players: Player[] }>(
    playerPath(seasonId, teamId),
    token,
  );
}

export function addPlayer(
  seasonId: string,
  teamId: string,
  token: string,
  input: PlayerInput,
) {
  return playerRequest<{ player: Player }>(
    playerPath(seasonId, teamId),
    token,
    "POST",
    input,
  );
}

export function editPlayer(
  seasonId: string,
  teamId: string,
  playerId: string,
  token: string,
  input: PlayerInput,
) {
  return playerRequest<{ player: Player }>(
    `${playerPath(seasonId, teamId)}/${encodeURIComponent(playerId)}`,
    token,
    "PATCH",
    input,
  );
}

export function removePlayer(
  seasonId: string,
  teamId: string,
  playerId: string,
  token: string,
) {
  return playerRequest<{ message: string }>(
    `${playerPath(seasonId, teamId)}/${encodeURIComponent(playerId)}`,
    token,
    "DELETE",
  );
}

export function getAdminTeamPlayers(
  seasonId: string,
  teamId: string,
  token: string,
) {
  return playerRequest<{ players: Player[] }>(
    `/api/seasons/${encodeURIComponent(seasonId)}/teams/${encodeURIComponent(teamId)}/roster`,
    token,
  );
}

export type JoinRequestDecision = "approved" | "declined";

export type PendingJoinRequest = {
  _id: string;
  player: { firstName: string; lastName: string } | null;
};

function joinRequestsPath(seasonId: string, teamId: string) {
  return `/api/seasons/${encodeURIComponent(seasonId)}/teams/${encodeURIComponent(teamId)}/join-requests`;
}

export function getPendingJoinRequests(
  seasonId: string,
  teamId: string,
  token: string,
) {
  return playerRequest<{ joinRequests: PendingJoinRequest[] }>(
    joinRequestsPath(seasonId, teamId),
    token,
  );
}

export function reviewJoinRequest(
  seasonId: string,
  teamId: string,
  requestId: string,
  token: string,
  status: JoinRequestDecision,
) {
  return playerRequest<unknown>(
    `${joinRequestsPath(seasonId, teamId)}/${encodeURIComponent(requestId)}`,
    token,
    "PATCH",
    { status },
  );
}

export type JoinableTeam = {
  _id: string;
  name: string;
  barangay: string;
  division: { _id: string; name: string } | null;
};

export function getJoinableTeams(seasonId: string, token: string) {
  return playerRequest<{ teams: JoinableTeam[] }>(
    `/api/seasons/${encodeURIComponent(seasonId)}/teams/joinable`,
    token,
  );
}

export function sendTeamJoinRequest(
  seasonId: string,
  teamId: string,
  token: string,
) {
  return playerRequest<unknown>(
    joinRequestsPath(seasonId, teamId),
    token,
    "POST",
  );
}
