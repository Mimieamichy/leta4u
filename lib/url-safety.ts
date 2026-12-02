const PLACEHOLDER_ORIGIN = "https://leta4u.invalid";

/**
 * Ensures post-login / callback redirects stay on the same origin as a relative path.
 * Blocks protocol-relative URLs (//evil.com), backslashes (/\evil.com), and external URLs.
 */
export function sanitizeRelativeRedirect(
  raw: string | null | undefined,
  fallback = "/journal"
): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\")
  ) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, PLACEHOLDER_ORIGIN);
    if (parsed.origin !== PLACEHOLDER_ORIGIN) {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Validates external/user-supplied URLs for href/redirects.
 * Allows only http:, https:, or relative paths. Blocks javascript: and data:.
 */
export function sanitizeSafeHttpUrl(
  raw: string | null | undefined
): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Validates media URLs for <img> / <audio> src attributes.
 * Allows https:, http:, relative /, and in-memory blob: URLs; blocks javascript: and data:.
 */
export function sanitizeSafeMediaUrl(
  raw: string | null | undefined
): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      parsed.protocol === "blob:"
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
