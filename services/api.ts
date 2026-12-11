import { expireSession } from "./session";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

if (!API_URL) {
  throw new Error("NEXT_PUBLIC_API_URL is not defined.");
}

export const apiUrl = (path: string) => {
  return `${API_URL}${path}`;
};

export async function apiFetch(url: string, options: RequestInit) {
  const response = await fetch(url, options);
  if (typeof window !== "undefined" && response.status === 403) {
    const authorization = new Headers(options.headers).get("Authorization");
    if (authorization?.startsWith("Bearer ")) {
      const body = await response.clone().json().catch(() => null);
      if (body?.error === "Session Expired") {
        expireSession(authorization.slice("Bearer ".length));
      }
    }
  }
  return response;
}
