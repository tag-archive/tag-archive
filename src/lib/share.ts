export const SITE_URL = "https://tag-archive.muse-tag-archive.workers.dev";
export const SHARE_HASHTAG = "#TAGARCHIVE使ってみた";

export interface SharePayload {
  brand?: string | null;
  line?: string | null;
  season?: string | null;
  code?: string | null;
  item?: string | null;
  price?: string | null;
}

const MAX = { brand: 60, line: 60, season: 30, code: 40, item: 40, price: 40 } as const;

function clean(value: string | null | undefined, max: number): string | undefined {
  if (!value) return undefined;
  const v = value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  return v ? v.slice(0, max) : undefined;
}

export function normalizeSharePayload(
  p: SharePayload,
): Record<keyof SharePayload, string | undefined> {
  return {
    brand: clean(p.brand, MAX.brand),
    line: clean(p.line, MAX.line),
    season: clean(p.season, MAX.season),
    code: clean(p.code, MAX.code),
    item: clean(p.item, MAX.item),
    price: clean(p.price, MAX.price),
  };
}

export function buildShareText(p: SharePayload): string {
  const s = normalizeSharePayload(p);
  const subject = s.code ? `品番${s.code}を調べたら` : "タグ写真を調べたら";
  const main = [s.line ?? s.brand, s.season].filter(Boolean).join(" / ");
  const parts = [main ? `${subject}、${main}と出ました。` : `${subject}、年代と相場の目安が出ました。`];
  if (s.price) parts.push(`相場目安は${s.price}です。`);
  parts.push(SHARE_HASHTAG);
  return parts.join("\n");
}

export function buildSharePageUrl(p: SharePayload, base = SITE_URL): string {
  const s = normalizeSharePayload(p);
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(s)) if (v) q.set(k, v);
  const qs = q.toString();
  return `${base}/share${qs ? `?${qs}` : ""}`;
}

export function buildOgImageUrl(p: SharePayload, base = SITE_URL): string {
  const s = normalizeSharePayload(p);
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(s)) if (v) q.set(k, v);
  const qs = q.toString();
  return `${base}/api/og${qs ? `?${qs}` : ""}`;
}

export function buildXShareUrl(p: SharePayload): string {
  const q = new URLSearchParams({ text: buildShareText(p), url: buildSharePageUrl(p) });
  return `https://twitter.com/intent/tweet?${q.toString()}`;
}

export function payloadFromSearchParams(sp: URLSearchParams): SharePayload {
  return normalizeSharePayload({
    brand: sp.get("brand"),
    line: sp.get("line"),
    season: sp.get("season"),
    code: sp.get("code"),
    item: sp.get("item"),
    price: sp.get("price"),
  });
}
