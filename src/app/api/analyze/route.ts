import { NextRequest, NextResponse } from "next/server";
import { analyze } from "@/lib/parser";
import { getCachedSupplement, setCachedSupplement } from "@/lib/cacheStore";
import {
  generateAiSupplement,
  hasGeminiKey,
  ruleBasedSupplement,
} from "@/lib/gemini";
import { BRANDS } from "@/data/brands";
import type { AnalyzeRequest, AnalyzeResponse, BrandId } from "@/types/archive";

export const runtime = "nodejs";

/*
 * ルールベース解析（テキスト入力はAPIコスト0）＋キャッシュ優先のAI補足。
 * 同じ品番の2回目以降はキャッシュから返し、LLM APIを呼ばない。
 */
export async function POST(req: NextRequest) {
  let body: Partial<AnalyzeRequest>;
  try {
    body = (await req.json()) as Partial<AnalyzeRequest>;
  } catch {
    return NextResponse.json(
      { ok: false, error: "リクエスト形式が不正です" },
      { status: 400 },
    );
  }

  const brand = (BRANDS.some((b) => b.id === body.brand)
    ? body.brand
    : "cdg") as BrandId;
  const code = String(body.code ?? "");
  const extra = body.extra ? String(body.extra) : undefined;
  const currentPrice =
    typeof body.currentPrice === "number" && Number.isFinite(body.currentPrice)
      ? body.currentPrice
      : null;
  const enableAiSupplement = Boolean(body.enableAiSupplement);

  const result = analyze(brand, code, extra, currentPrice);
  const response: AnalyzeResponse = { ...result, cached: false };

  if (!result.ok || !enableAiSupplement) {
    return NextResponse.json(response);
  }

  // キャッシュ優先
  const cached = await getCachedSupplement(result.cacheKey);
  if (cached) {
    response.aiSupplement = cached.aiSupplement;
    if (cached.priceRange) response.priceRange = cached.priceRange;
    response.cached = true;
    return NextResponse.json(response);
  }

  // AI補足: キーがあれば Gemini、なければルールベース文言（コスト0）
  let supplement = ruleBasedSupplement(result);
  if (hasGeminiKey()) {
    try {
      supplement = await generateAiSupplement(result);
    } catch {
      // Gemini障害時はルールベース解説にフォールバック（結果自体は返す）
      supplement = ruleBasedSupplement(result);
    }
  }
  response.aiSupplement = supplement;
  await setCachedSupplement({
    cacheKey: result.cacheKey,
    brand: result.brand,
    normalizedCode: result.normalizedCode,
    adYear: result.ad,
    aiSupplement: supplement,
    priceRange: result.priceRange ?? undefined,
  });

  return NextResponse.json(response);
}
