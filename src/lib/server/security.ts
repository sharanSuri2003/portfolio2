import { SITE_URL } from "@/lib/demos";

export const NO_STORE_PRIVATE_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

interface HeaderGetter {
  get(name: string): string | null;
}

export function getClientIp(headers: HeaderGetter): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 128);

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 128);
  }

  return "unknown";
}

function isLocalHost(host: string): boolean {
  const bare = host.toLowerCase().replace(/^\[|\]$/g, "").split(":")[0];
  return bare === "localhost" || bare === "127.0.0.1" || bare === "::1";
}

/**
 * Determines whether cookies should set the `Secure` attribute.
 *
 * - Honors explicit `ADMIN_COOKIE_SECURE=true|false` overrides.
 * - Always returns `true` behind HTTPS / Nginx (`X-Forwarded-Proto: https`) or
 *   for non-loopback production hosts.
 * - Returns `false` for local loopback HTTP testing (`127.0.0.1` / `localhost`)
 *   so `npm run start` works locally without breaking production HTTPS cookies.
 */
export function isSecureRequest(request: Request): boolean {
  const explicit = process.env.ADMIN_COOKIE_SECURE?.trim().toLowerCase();
  if (explicit === "true") return true;
  if (explicit === "false") return false;

  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  if (forwardedProto === "https") return true;

  try {
    const parsedUrl = new URL(request.url);
    if (parsedUrl.protocol === "https:") return true;
    const host =
      request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
      request.headers.get("host")?.trim() ||
      parsedUrl.host;
    if (process.env.NODE_ENV === "production" && host && !isLocalHost(host)) {
      return true;
    }
  } catch {
    if (process.env.NODE_ENV === "production") return true;
  }

  return false;
}

function buildAllowedOrigins(request: Request): Set<string> {
  const origins = new Set<string>();

  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || SITE_URL;
  try {
    origins.add(new URL(configuredSiteUrl).origin);
  } catch {
    // Ignore malformed env URL.
  }

  try {
    const parsed = new URL(request.url);
    origins.add(parsed.origin);

    const forwardedHost = request.headers
      .get("x-forwarded-host")
      ?.split(",")[0]
      ?.trim();
    const host = request.headers.get("host")?.trim();
    const forwardedProto = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim()
      .toLowerCase();

    for (const candidateHost of [forwardedHost, host]) {
      if (!candidateHost) continue;
      if (forwardedProto === "http" || forwardedProto === "https") {
        origins.add(`${forwardedProto}://${candidateHost}`);
      }
      origins.add(`${parsed.protocol}//${candidateHost}`);
      origins.add(`https://${candidateHost}`);
      if (isLocalHost(candidateHost)) {
        origins.add(`http://${candidateHost}`);
      }
    }
  } catch {
    // Fallback to configured site URL only.
  }

  return origins;
}

/**
 * Verifies same-origin for mutating requests (CSRF defense-in-depth alongside
 * `SameSite=Lax` cookies).
 */
export function assertSameOrigin(
  request: Request
): { ok: true } | { ok: false; reason: string } {
  const secFetchSite = request.headers
    .get("sec-fetch-site")
    ?.trim()
    .toLowerCase();
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return { ok: false, reason: "Cross-site requests are not permitted." };
  }

  const allowedOrigins = buildAllowedOrigins(request);
  const originHeader = request.headers.get("origin")?.trim();
  if (originHeader) {
    if (originHeader === "null" || !allowedOrigins.has(originHeader)) {
      return { ok: false, reason: "Origin mismatch." };
    }
    return { ok: true };
  }

  const refererHeader = request.headers.get("referer")?.trim();
  if (refererHeader) {
    try {
      const refOrigin = new URL(refererHeader).origin;
      if (!allowedOrigins.has(refOrigin)) {
        return { ok: false, reason: "Referer origin mismatch." };
      }
    } catch {
      return { ok: false, reason: "Invalid Referer header." };
    }
  }

  return { ok: true };
}

const BOT_UA_PATTERN =
  /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|twitterbot|whatsapp|slackbot|discordbot|linkedinbot|telegrambot|applebot|duckduckbot|yandex|baiduspider|semrush|ahrefs|mj12bot|dotbot|petalbot|headlesschrome|lighthouse|pagespeed|gtmetrix|uptime|pingdom|monitoring|wget/i;

export function isBotOrPrefetch(headers: HeaderGetter): boolean {
  const purpose = (
    headers.get("purpose") ||
    headers.get("sec-purpose") ||
    ""
  ).toLowerCase();
  if (purpose.includes("prefetch") || purpose.includes("preview")) {
    return true;
  }

  if (
    headers.get("next-router-prefetch") === "1" ||
    headers.get("x-middleware-prefetch") === "1"
  ) {
    return true;
  }

  const ua = headers.get("user-agent") || "";
  if (ua && BOT_UA_PATTERN.test(ua)) {
    return true;
  }

  return false;
}
