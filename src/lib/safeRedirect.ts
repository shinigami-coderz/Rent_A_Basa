/**
 * Resolves a `next` redirect parameter against the current window origin.
 * Returns `pathname + search + hash` only when the resolved origin matches
 * `window.location.origin`; otherwise returns `fallback` ("/profile").
 */
export function resolveSafeNextPath(
  nextParam: string | null,
  fallback = "/profile"
): string {
  if (!nextParam || typeof window === "undefined") {
    return fallback;
  }
  try {
    const resolved = new URL(nextParam, window.location.origin);
    if (resolved.origin !== window.location.origin) {
      return fallback;
    }
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Builds `/login` or `/signup` href preserving a validated `next` query param.
 */
export function buildAuthSwitchHref(
  targetPath: "/login" | "/signup",
  nextParam: string | null
): string {
  if (!nextParam || typeof window === "undefined") {
    return targetPath;
  }
  const safeNext = resolveSafeNextPath(nextParam, "");
  if (!safeNext) {
    return targetPath;
  }
  return `${targetPath}?next=${encodeURIComponent(safeNext)}`;
}
