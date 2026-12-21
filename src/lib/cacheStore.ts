import type { AiSupplement, BrandId, PriceRange } from "@/types/archive";

/*
 * AI補足解説のキャッシュ。
 * - 既定: インメモリ（プロセス再起動で消える。開発・検証用）
 * - SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY が設定されていれば
 *   Supabase (PostgREST) の archive_item_cache テーブルを使う。
 *   スキーマは supabase/schema.sql。失敗時はインメモリへフォールバックする。
 * キーは brand + normalizedCode + adYear（extra）で、同じ品番の2回目以降は
 * LLM APIを呼ばずに返す（キャッシュ優先・APIコスト削減）。
 */

export interface CachedSupplement {
  aiSupplement: AiSupplement;
  priceRange?: PriceRange;
  hitCount: number;
}

interface MemoryEntry extends CachedSupplement {
  updatedAt: string;
}

const globalForCache = globalThis as unknown as {
  __tagArchiveCache?: Map<string, MemoryEntry>;
};
const memoryCache: Map<string, MemoryEntry> =
  globalForCache.__tagArchiveCache ?? new Map();
globalForCache.__tagArchiveCache = memoryCache;

export function buildCacheKey(
  brand: BrandId,
  normalizedCode: string,
  adYearOrExtra: number | string | null,
): string {
  return `${brand}:${normalizedCode || "NONE"}:${adYearOrExtra ?? "NONE"}`;
}

function supabaseConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return { url: url.replace(/\/$/, ""), key };
}

interface CacheRow {
  ai_summary: AiSupplement | null;
  market_price_min: number | null;
  market_price_max: number | null;
  hit_count: number;
}

export async function getCachedSupplement(
  cacheKey: string,
): Promise<CachedSupplement | null> {
  const supa = supabaseConfig();
  if (supa) {
    try {
      const res = await fetch(
        `${supa.url}/rest/v1/archive_item_cache?cache_key=eq.${encodeURIComponent(cacheKey)}&select=ai_summary,market_price_min,market_price_max,hit_count`,
        {
          headers: {
            apikey: supa.key,
            Authorization: `Bearer ${supa.key}`,
          },
          cache: "no-store",
        },
      );
      if (res.ok) {
        const rows = (await res.json()) as CacheRow[];
        const row = rows[0];
        if (row?.ai_summary) {
          // hit_count の加算はベストエフォート（失敗しても結果は返す）
          void fetch(
            `${supa.url}/rest/v1/archive_item_cache?cache_key=eq.${encodeURIComponent(cacheKey)}`,
            {
              method: "PATCH",
              headers: {
                apikey: supa.key,
                Authorization: `Bearer ${supa.key}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ hit_count: row.hit_count + 1 }),
            },
          ).catch(() => undefined);
          return {
            aiSupplement: row.ai_summary,
            priceRange:
              row.market_price_min && row.market_price_max
                ? { min: row.market_price_min, max: row.market_price_max }
                : undefined,
            hitCount: row.hit_count + 1,
          };
        }
        return null;
      }
    } catch {
      // Supabase 障害時はインメモリへフォールバック
    }
  }

  const hit = memoryCache.get(cacheKey);
  if (!hit) return null;
  hit.hitCount += 1;
  hit.updatedAt = new Date().toISOString();
  return hit;
}

export interface SetCacheParams {
  cacheKey: string;
  brand: BrandId;
  normalizedCode: string;
  adYear: number | null;
  aiSupplement: AiSupplement;
  priceRange?: PriceRange;
}

export async function setCachedSupplement(params: SetCacheParams): Promise<void> {
  const supa = supabaseConfig();
  if (supa) {
    try {
      const res = await fetch(`${supa.url}/rest/v1/archive_item_cache`, {
        method: "POST",
        headers: {
          apikey: supa.key,
          Authorization: `Bearer ${supa.key}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates",
        },
        body: JSON.stringify({
          cache_key: params.cacheKey,
          brand: params.brand,
          normalized_code: params.normalizedCode,
          ad_year: params.adYear,
          ai_summary: params.aiSupplement,
          market_price_min: params.priceRange?.min ?? null,
          market_price_max: params.priceRange?.max ?? null,
          hit_count: 1,
        }),
      });
      if (res.ok) return;
    } catch {
      // フォールバックへ
    }
  }

  memoryCache.set(params.cacheKey, {
    aiSupplement: params.aiSupplement,
    priceRange: params.priceRange,
    hitCount: 1,
    updatedAt: new Date().toISOString(),
  });
}
