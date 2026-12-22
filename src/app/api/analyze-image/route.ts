import { NextRequest, NextResponse } from "next/server";
import { analyzeImage, GEMINI_MODEL, hasGeminiKey } from "@/lib/gemini";
import {
  buildProductEstimate,
  matchBrandId,
  normalizeKind,
  normalizeTagOcr,
} from "@/lib/imageAnalysis";
import { analyze } from "@/lib/parser";
import type {
  AnalyzeImageErrorResponse,
  AnalyzeImageResponse,
  BrandId,
} from "@/types/archive";

export const runtime = "nodejs";

/*
 * 画像メイン検索（タグ写真 / 商品写真の自動判別）。
 * - tag: 品番・AD抽出 → 既存ルールベースパーサー解析へ接続
 * - product: ブランド/カテゴリ/特徴の推定 → 検索キーワード・横断リンク・
 *   カテゴリ相場（推定明記）へ接続
 * - unknown: 判別不能を正直に返す
 * キーは process.env.GEMINI_API_KEY のみ。未設定時は結果を捏造せず
 * 構造化エラーを返す。画像は保存しない。
 */

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8MB
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/heic",
  "image/heif",
]);

function errorResponse(
  status: number,
  code: string,
  message: string,
): NextResponse<AnalyzeImageErrorResponse> {
  return NextResponse.json(
    { ok: false, error: { code, message }, result: null },
    { status },
  );
}

export async function POST(req: NextRequest) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return errorResponse(
      400,
      "INVALID_FORM",
      "multipart/form-data で画像を送信してください",
    );
  }

  const file = form.get("image");
  const brandHint = String(form.get("brand") ?? "");
  const priceRaw = form.get("currentPrice");
  const currentPrice =
    priceRaw != null && String(priceRaw).trim() !== ""
      ? Number(priceRaw)
      : null;
  const price =
    currentPrice != null && Number.isFinite(currentPrice) && currentPrice > 0
      ? currentPrice
      : null;

  if (!(file instanceof File)) {
    return errorResponse(400, "IMAGE_REQUIRED", "画像（image）が添付されていません");
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return errorResponse(
      415,
      "UNSUPPORTED_TYPE",
      `対応していない画像形式です（${file.type || "不明"}）。JPEG / PNG / WebP 等で送ってください`,
    );
  }
  if (file.size === 0) {
    return errorResponse(400, "IMAGE_EMPTY", "画像ファイルが空です");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return errorResponse(413, "IMAGE_TOO_LARGE", "画像は8MB以下にしてください");
  }

  if (!hasGeminiKey()) {
    return errorResponse(
      503,
      "IMAGE_ANALYSIS_NOT_CONFIGURED",
      "画像解析は未接続です（GEMINI_API_KEY 未設定）。下の「品番で調べる」から品番入力で照会できます。",
    );
  }

  let raw;
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    raw = await analyzeImage(buffer.toString("base64"), file.type);
  } catch {
    return errorResponse(
      502,
      "IMAGE_ANALYSIS_FAILED",
      "画像解析に失敗しました。画像を変えて再試行するか、品番で調べるから入力してください",
    );
  }

  const kind = normalizeKind(raw.kind);

  if (kind === "tag") {
    const ocr = normalizeTagOcr(raw.tag);
    // ブランド特定: 抽出ブランド名の照合を優先し、なければヒントを使う
    const brandId: BrandId | null =
      matchBrandId(ocr.brand) ?? matchBrandId(brandHint);
    let analysis = null;
    if (brandId && ocr.productCode) {
      const extra = [
        ocr.adCode,
        ocr.distributor,
        // Jil Sanderの01SP表記はotherText側に入ることがあるため解析へ渡す
        ...(brandId === "jilsander" ? [ocr.otherText, ocr.companyText] : []),
      ]
        .filter(Boolean)
        .join(" ");
      analysis = analyze(brandId, ocr.productCode, extra || undefined, price);
    }
    const body: AnalyzeImageResponse = {
      ok: true,
      kind: "tag",
      ocr,
      analysis,
      modelUsed: GEMINI_MODEL,
    };
    return NextResponse.json(body);
  }

  if (kind === "product") {
    const estimate = buildProductEstimate(raw.product ?? {}, price);
    const body: AnalyzeImageResponse = {
      ok: true,
      kind: "product",
      estimate,
      modelUsed: GEMINI_MODEL,
    };
    return NextResponse.json(body);
  }

  const body: AnalyzeImageResponse = {
    ok: true,
    kind: "unknown",
    reason:
      (raw.reason ?? "").trim() ||
      "タグ写真か商品写真かを判別できませんでした。タグ全体か商品全体が写る写真で再試行してください。",
    modelUsed: GEMINI_MODEL,
  };
  return NextResponse.json(body);
}
