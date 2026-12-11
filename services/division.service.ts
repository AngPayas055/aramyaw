// Copy your existing apiUrl import from auth.service.ts.

import type {
  CreateDivisionPayload,
  Division,
  DivisionResponse,
  DivisionsResponse,
  UpdateDivisionPayload,
} from "@/types/division";
import { apiFetch, apiUrl } from "./api";

function divisionsPath(seasonId: string) {
  return `/api/seasons/${encodeURIComponent(seasonId)}/divisions`;
}

export async function createDivision(
  seasonId: string,
  payload: CreateDivisionPayload,
  token: string,
): Promise<DivisionResponse> {
  const response = await apiFetch(apiUrl(divisionsPath(seasonId)), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const data: DivisionResponse = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to create division.");
  }

  return data;
}

export async function getDivisions(
  seasonId: string,
  token: string,
  page?: number,
): Promise<DivisionsResponse> {
  const path = divisionsPath(seasonId);
  const response = await apiFetch(apiUrl(page === undefined ? path : `${path}?page=${page}&limit=100`), {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  const data: DivisionsResponse = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch divisions.");
  }

  return data;
}

export async function getAllDivisions(seasonId: string, token: string) {
  const divisions: Division[] = [];
  let page = 1;
  let totalPages: number;

  do {
    const response = await getDivisions(seasonId, token, page);
    divisions.push(...response.divisions);
    totalPages = response.pagination.totalPages;
    page += 1;
  } while (page <= totalPages);

  return divisions;
}

export async function getDivisionById(
  seasonId: string,
  divisionId: string,
  token: string,
): Promise<DivisionResponse> {
  const response = await apiFetch(
    apiUrl(
      `${divisionsPath(seasonId)}/${encodeURIComponent(divisionId)}`,
    ),
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    },
  );

  const data: DivisionResponse = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch division.");
  }

  return data;
}

export async function updateDivision(
  seasonId: string,
  divisionId: string,
  payload: UpdateDivisionPayload,
  token: string,
): Promise<DivisionResponse> {
  const response = await apiFetch(
    apiUrl(
      `${divisionsPath(seasonId)}/${encodeURIComponent(divisionId)}`,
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

  const data: DivisionResponse = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to update division.");
  }

  return data;
}
