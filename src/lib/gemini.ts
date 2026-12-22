import type { RawImageAnalysis } from "@/lib/imageAnalysis";
import type { AiSupplement, ParseResult, TagOcrResult } from "@/types/archive";

/*
 * Gemini API（サーバー側専用）。キーは process.env.GEMINI_API_KEY のみから読む。
 * ブラウザにキーを置かないこと。未設定時は呼び出し側でルールベース解説 /
 * 構造化エラーにフォールバックする（抽出結果の捏造はしない）。
 */

export const GEMINI_MODEL = "gemini-3.5-flash-lite";
const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";

function geminiApiKey(): string | undefined {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  try {
    // Cloudflare Workers: secrets live on the env binding, not process.env.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getCloudflareContext } = require("@opennextjs/cloudflare");
    return getCloudflareContext().env.GEMINI_API_KEY as string | undefined;
  } catch {
    return undefined;
  }
}

export function hasGeminiKey(): boolean {
  return Boolean(geminiApiKey());
}

interface GeminiPart {
  text?: string;
  inlineData?: { mimeType: string; data: string };
}

async function generateJson(parts: GeminiPart[]): Promise<string> {
  const apiKey = geminiApiKey();
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");
  const res = await fetch(`${GEMINI_BASE}/models/${GEMINI_MODEL}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
    }),
  });
  if (!res.ok) {
    throw new Error(`Gemini API error: ${res.status}`);
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini API returned no text");
  return text;
}

/** タグ画像から品番・AD表記等を構造化抽出する。見えないものは null。 */
export async function ocrTagImage(
  imageBase64: string,
  mimeType: string,
  brandHint: string,
): Promise<TagOcrResult> {
  const prompt =
    "You are reading a designer clothing care label / tag photo for a vintage archive checker. " +
    `Brand hint: ${brandHint || "unknown"}. ` +
    "Extract only what is actually visible. Do not guess. " +
    "For productCode, include the full adjacent alphanumeric code lines exactly as visible (style code plus season/manufacture code lines, space-separated); do not drop season code lines such as 01SP 23. Put any remaining visible code lines in otherText. " +
    "Reply with JSON only, keys: brand, productCode, adCode, distributor, materialText, companyText, otherText, confidenceNote. " +
    "Use null for anything not visible.";
  const text = await generateJson([
    { text: prompt },
    { inlineData: { mimeType, data: imageBase64 } },
  ]);
  const parsed = JSON.parse(text) as Partial<TagOcrResult>;
  return {
    brand: parsed.brand ?? null,
    productCode: parsed.productCode ?? null,
    adCode: parsed.adCode ?? null,
    distributor: parsed.distributor ?? null,
    materialText: parsed.materialText ?? null,
    companyText: parsed.companyText ?? null,
    otherText: parsed.otherText ?? null,
    confidenceNote: parsed.confidenceNote ?? null,
  };
}

/**
 * 画像メイン検索: タグ写真か商品写真かを判別し、構造化JSONで返す。
 * - tag: 品番/AD/ブランド等を「見えたものだけ」抽出（推測禁止）
 * - product: ブランド推定はロゴ・タグ等の根拠がある場合のみ。年代は手がかり止まり
 * - unknown: 判別不能なら正直に unknown
 * 真贋の断定はさせない。
 */
export async function analyzeImage(
  imageBase64: string,
  mimeType: string,
): Promise<RawImageAnalysis> {
  const prompt = [
    "You are analyzing a photo for a designer vintage clothing archive checker.",
    "First classify the image:",
    '- "tag": a care label / quality tag / brand tag close-up where text codes are readable',
    '- "product": a garment, bag, or shoes product photo. This includes marketplace listing screenshots (e.g. Mercari): ignore all app UI (buttons, prices, like counts, seller info, navigation) and analyze only the product photo area. If a listing title is visible, use it as a clue for brand/item name and note in confidenceNote that the title was used. A product photo without any tag must still be classified product and estimated, never unknown just because no tag is visible.',
    '- "unknown": neither, or too unclear to judge',
    "",
    "Rules:",
    "- Extract only what is actually visible. Do not guess product codes.",
    "- For tag.productCode, include the full adjacent alphanumeric code lines exactly as visible (style code plus season/manufacture code lines, space-separated); do not drop season code lines such as 01SP 23. Put any remaining visible code lines in tag.otherText.",
    "- For product photos, set brandName only when a logo, tag, or unmistakable signature detail is visible; otherwise null.",
    "- eraHint is a rough clue only (e.g. silhouette/tag style), never a definite year. Use null when unsure.",
    "- Never claim authenticity. This is estimation only.",
    "- Answer in Japanese for category/color/materialFeel/details/eraHint/confidenceNote/reason.",
    "",
    "Reply with JSON only:",
    "{",
    '  "kind": "tag" | "product" | "unknown",',
    '  "reason": "判別理由（unknownの場合はなぜ判別できないか）",',
    '  "tag": { "brand": null, "productCode": null, "adCode": null, "distributor": null,',
    '           "materialText": null, "companyText": null, "otherText": null, "confidenceNote": null },',
    '  "product": { "brandName": null, "category": null, "color": null, "materialFeel": null,',
    '               "details": [], "eraHint": null, "confidence": "high"|"medium"|"low", "confidenceNote": null }',
    "}",
    "Fill only the section matching kind; set the other to null.",
  ].join("\n");
  const text = await generateJson([
    { text: prompt },
    { inlineData: { mimeType, data: imageBase64 } },
  ]);
  return JSON.parse(text) as RawImageAnalysis;
}

/** ルールベース解析結果へのAI補足解説を生成する。 */
export async function generateAiSupplement(
  result: ParseResult,
): Promise<AiSupplement> {
  const prompt = [
    "あなたはデザイナーズ古着アーカイブの専門バイヤーです。",
    "以下のルールベース解析情報に基づき、二次流通での確認ポイントを簡潔な日本語JSONのみで出力してください。",
    "真贋を保証する表現は使わず、整合性チェックの観点で書いてください。",
    "",
    `ブランド: ${result.brand}`,
    `品番: ${result.normalizedCode}`,
    `推定ライン: ${result.line ?? "不明"}`,
    `推定シーズン: ${result.season ?? (result.seasonCandidates.join(" / ") || "未特定")}`,
    `カテゴリ: ${result.item ?? "不明"}`,
    "",
    "出力JSON形式:",
    "{",
    '  "summary": "1〜2文のアイテム特徴・位置づけ",',
    '  "checkpoints": ["確認ポイント1", "確認ポイント2"],',
    '  "measurementGuide": "実寸確認時の注意点（1文）"',
    "}",
  ].join("\n");
  const text = await generateJson([{ text: prompt }]);
  const parsed = JSON.parse(text) as Partial<AiSupplement>;
  if (!parsed.summary) throw new Error("Gemini supplement missing summary");
  return {
    summary: parsed.summary,
    checkpoints: parsed.checkpoints ?? [],
    measurementGuide: parsed.measurementGuide ?? "",
    modelUsed: GEMINI_MODEL,
  };
}

/** API未接続時のルールベース解説（コスト0円）。 */
export function ruleBasedSupplement(result: ParseResult): AiSupplement {
  const seasonLabel =
    result.season ??
    (result.seasonCandidates.length
      ? `候補: ${result.seasonCandidates.join(" / ")}`
      : "シーズン未特定");
  return {
    summary:
      `${result.line || "対象ブランド"}（${seasonLabel}）として解析されました。` +
      (result.supportLevel === "partial"
        ? "このブランドは部分対応のため、判定は候補・目安として扱ってください。"
        : ""),
    checkpoints:
      result.checkpoints.length > 0
        ? result.checkpoints
        : ["タグ実物の表記・フォント・縫製を確認してください。"],
    measurementGuide:
      "年代・ラインでシルエットが大きく異なるため、着丈・身幅・肩幅・袖丈の実寸比較を推奨します。",
    modelUsed: "rule-fallback",
  };
}
