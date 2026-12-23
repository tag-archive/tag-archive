// Password protection for /stats and /api/stats.
// Password comes from the STATS_PASSWORD runtime secret (Cloudflare
// dashboard > Workers > tag-archive > Settings > Variables and secrets).
// If it is not set, stats stay locked (fail closed).

export const STATS_COOKIE = "tag_archive_stats";

export function statsPassword(): string | undefined {
  if (process.env.STATS_PASSWORD) return process.env.STATS_PASSWORD;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getCloudflareContext } = require("@opennextjs/cloudflare");
    return getCloudflareContext().env.STATS_PASSWORD as string | undefined;
  } catch {
    return undefined;
  }
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Cookie value is a hash of the password, never the password itself.
export async function statsCookieValue(password: string): Promise<string> {
  return sha256Hex(`tag-archive-stats:${password}`);
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function checkStatsPassword(candidate: string): Promise<boolean> {
  const pw = statsPassword();
  if (!pw || !candidate) return false;
  return safeEqual(await sha256Hex(candidate), await sha256Hex(pw));
}

export async function isStatsAuthorized(req: Request): Promise<boolean> {
  const pw = statsPassword();
  if (!pw) return false;
  const cookie = req.headers.get("cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${STATS_COOKIE}=([0-9a-f]+)`));
  if (match && safeEqual(match[1], await statsCookieValue(pw))) return true;
  const header = req.headers.get("x-stats-password");
  if (header && (await checkStatsPassword(header))) return true;
  const auth = req.headers.get("authorization") ?? "";
  if (auth.startsWith("Bearer ") && (await checkStatsPassword(auth.slice(7)))) return true;
  return false;
}
