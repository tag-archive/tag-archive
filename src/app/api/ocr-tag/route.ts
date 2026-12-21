import { NextRequest, NextResponse } from "next/server";
import { GEMINI_MODEL, hasGeminiKey, ocrTagImage } from "@/lib/gemini";
import type { OcrErrorResponse, OcrSuccessResponse } from "@/types/archive";

export const runtime = "nodejs";

/*
 * 品質表示タグ画像のOCR抽出（サーバー側 Gemini）。
 * キーは process.env.GEMINI_API_KEY のみ。未設定時は抽出結果を捏造せず、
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
): NextResponse<OcrErrorResponse> {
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
    return errorResponse(400, "INVALID_FORM", "multipart/form-data で画像を送信してください");
  }

  const file = form.get("image");
  const brandHint = String(form.get("brand") ?? "");
  if (!(file instanceof File)) {
    return errorResponse(400, "IMAGE_REQUIRED", "タグ画像（image）が添付されていません");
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
      "OCR_NOT_CONFIGURED",
      "OCRは未接続です（GEMINI_API_KEY 未設定）。画像プレビューを見ながら品番・AD表記を手入力して確認してください。抽出結果の捏造表示はしません。",
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await ocrTagImage(buffer.toString("base64"), file.type, brandHint);
    const body: OcrSuccessResponse = { ok: true, result, modelUsed: GEMINI_MODEL };
    return NextResponse.json(body);
  } catch {
    return errorResponse(
      502,
      "OCR_FAILED",
      "OCR抽出に失敗しました。画像を変えて再試行するか、品番を手入力してください",
    );
  }
}
