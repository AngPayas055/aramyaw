import { apiFetch, apiUrl } from "./api";

export type AccountProfile = {
  firstName: string;
  lastName: string;
  contactNumber: string;
  birthDate: string | null;
  identityLocked?: boolean;
  playingStatus?: "allowed" | "suspended" | "banned";
  statusReason?: string;
  suspensionUntil?: string;
};

export async function requestAccountProfile(
  token: string,
  account: "player" | "manager",
  options: RequestInit = {},
): Promise<AccountProfile> {
  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);

  const response = await apiFetch(apiUrl(`/api/auth/${account}-profile`), {
    ...options,
    headers,
    cache: "no-store",
  });

  if (response.status === 401) {
    throw new Error("Sign in to use your profile.");
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || "Could not load or save your profile.");
  }

  return data.profile;
}
