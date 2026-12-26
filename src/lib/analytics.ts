// Lightweight, privacy-friendly pageview counting.
// No cookies, no fingerprinting, no personal data: only aggregate counters
// (total / per-day JST / per-day channel) stored in the free Abacus counter API.
// Cloudflare Web Analytics can be enabled later by setting
// NEXT_PUBLIC_CF_ANALYTICS_TOKEN (token from Cloudflare dashboard > Web Analytics).
export const ANALYTICS_NAMESPACE = "tag-archive-muse-tag-archive.workers.dev";
const ABACUS = "https://abacus.jasoncameron.dev";

export const CHANNELS = ["x", "youtube", "instagram", "tiktok", "search", "direct", "other"] as const;
export type Channel = (typeof CHANNELS)[number];

// Funnel events (aggregate counters only, no personal data).
// pv -> analyze-* -> share / external-link is the core funnel to watch.
export const EVENTS = ["analyze-code", "analyze-image", "share", "external-link"] as const;
export type FunnelEvent = (typeof EVENTS)[number];

/**
 * Channel from UTM first, then referrer. Shorts / X in-app browsers often
 * strip the referrer, so links we post should carry ?utm_source=youtube|x|...
 * Unknown utm values fall through to referrer logic (never trusted as-is).
 */
export function channelFrom(search: string, referrer: string, hostname: string): Channel {
  try {
    const utm = new URLSearchParams(search).get("utm_source")?.toLowerCase() ?? "";
    if (utm === "x" || utm === "twitter") return "x";
    if (utm === "youtube" || utm === "yt") return "youtube";
    if (utm === "instagram" || utm === "ig") return "instagram";
    if (utm === "tiktok") return "tiktok";
    if (utm === "google" || utm === "bing" || utm === "yahoo" || utm === "search") return "search";
  } catch { /* fall through */ }
  if (!referrer) return "direct";
  try {
    const h = new URL(referrer).hostname;
    if (h.includes("x.com") || h.includes("twitter")) return "x";
    if (h.includes("youtube") || h.includes("youtu.be")) return "youtube";
    if (h.includes("instagram")) return "instagram";
    if (h.includes("tiktok")) return "tiktok";
    if (h.includes("google") || h.includes("bing") || h.includes("yahoo")) return "search";
    if (h === hostname) return "direct";
    return "other";
  } catch { return "other"; }
}

export function jstDate(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo" }).format(d);
}

export async function hitCounter(key: string): Promise<void> {
  // One retry on 429: parallel hits (pv/channel/path/...) can be rate-limited
  // by the free counter API, which silently skewed channel vs pv totals.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(`${ABACUS}/hit/${ANALYTICS_NAMESPACE}/${key}`, { cache: "no-store" });
      if (r.status !== 429) return;
      await new Promise((res) => setTimeout(res, 800 * (attempt + 1)));
    } catch { return; /* counting must never break the page */ }
  }
}

export async function getCounter(key: string): Promise<number> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(`${ABACUS}/get/${ANALYTICS_NAMESPACE}/${key}`, { cache: "no-store" });
      if (r.status === 429) {
        await new Promise((res) => setTimeout(res, 1500 * (attempt + 1)));
        continue;
      }
      if (!r.ok) return 0;
      const j = (await r.json()) as { value?: number };
      return typeof j.value === "number" ? j.value : 0;
    } catch { return 0; }
  }
  return 0;
}

export async function getStats(days = 14) {
  const dates: string[] = [];
  for (let i = 0; i < days; i++) {
    dates.push(jstDate(new Date(Date.now() - i * 86400000)));
  }
  const [total, ...rest] = await Promise.all([
    getCounter("pv-total"),
    ...dates.map((d) => getCounter(`pv-${d}`)),
    ...dates.map((d) => getCounter(`uv-${d}`)),
    ...CHANNELS.map((c) => getCounter(`ch-${dates[0]}-${c}`)),
    ...EVENTS.map((e) => getCounter(`ev-${dates[0]}-${e}`)),
  ]);
  const daily = dates.map((date, i) => ({ date, pageviews: rest[i], uniques: rest[days + i] }));
  const todayChannels = Object.fromEntries(
    CHANNELS.map((c, i) => [c, rest[days * 2 + i]])
  );
  const todayEvents = Object.fromEntries(
    EVENTS.map((e, i) => [e, rest[days * 2 + CHANNELS.length + i]])
  );
  return { total, today: daily[0], daily, todayChannels, todayEvents, timezone: "Asia/Tokyo" };
}

/** Sanitize utm_campaign for counter keys. Only our own vid-YYYYMMDD-brand
 *  (and similarly shaped short slugs) are counted; anything else -> null. */
export function campaignKey(search: string): string | null {
  try {
    const c = new URLSearchParams(search).get("utm_campaign")?.toLowerCase() ?? "";
    return /^[a-z0-9][a-z0-9-]{2,40}$/.test(c) ? c : null;
  } catch { return null; }
}
