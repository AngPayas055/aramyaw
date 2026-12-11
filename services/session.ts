export function getSessionExpiration(token: string): number | null {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    return typeof exp === "number" && Number.isFinite(exp * 1000)
      ? exp * 1000
      : null;
  } catch {
    return null;
  }
}

export function expireSession(token: string) {
  if (localStorage.getItem("token") !== token) return;

  localStorage.removeItem("token");
  localStorage.removeItem("user");

  const { pathname, search } = window.location;
  const params = new URLSearchParams({ expired: "1" });
  if (pathname === "/join-league" || (pathname === "/admin/teams" && search)) {
    params.set("redirect", pathname + search);
  }
  window.location.replace(`/signin?${params}`);
}
