// Lightweight, privacy-friendly pageview counting.
// No cookies, no fingerprinting, no personal data: only aggregate counters
// (total / per-day JST / per-day channel) stored in the free Abacus counter API.
// Cloudflare Web Analytics can be enabled later by setting
// NEXT_PUBLIC_CF_ANALYTICS_TOKEN (token from Cloudflare dashboard > Web Analytics).
export const ANALYTICS_NAMESPACE = "tag-archive-muse-tag-archive.workers.dev";
const ABACUS = "https://abacus.jasoncameron.dev";

export const CHANNELS = ["x", "youtube", "instagram", "tiktok", "search", "direct", "other"] as const;
export type Channel = (typeof CHANNELS)[number];

export function jstDate(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo" }).format(d);
}

export async function hitCounter(key: string): Promise<void> {
  try {
    await fetch(`${ABACUS}/hit/${ANALYTICS_NAMESPACE}/${key}`, { cache: "no-store" });
  } catch { /* counting must never break the page */ }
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
    ...CHANNELS.map((c) => getCounter(`ch-${dates[0]}-${c}`)),
  ]);
  const daily = dates.map((date, i) => ({ date, pageviews: rest[i] }));
  const todayChannels = Object.fromEntries(
    CHANNELS.map((c, i) => [c, rest[days + i]])
  );
  return { total, today: daily[0], daily, todayChannels, timezone: "Asia/Tokyo" };
}
