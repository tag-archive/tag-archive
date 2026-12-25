import { BRANDS } from "@/data/brands";
import { BRAND_NAMES, buildSearchLinks, priceVerdictFor } from "@/lib/parser";
import type {
  BrandId,
  Confidence,
  ImageKind,
  PriceRange,
  ProductImageEstimate,
  TagOcrResult,
} from "@/types/archive";

/*
 * 画像メイン検索の純粋ロジック（Gemini応答の正規化・ブランド照合・
 * 検索キーワード生成・カテゴリ相場）。ネットワーク・キーには触れないので
 * そのまま単体テストできる。
 *
 * 正直さの担保:
 * - ブランド/年代はすべて「推定」。根拠（ロゴ・タグ表記等）がなければ null
 * - 真贋の断定・保証はしない
 * - 相場はカテゴリベースの目安レンジで、推定であることを呼び出し側で明記する
 */

/** Gemini /api/analyze-image プロンプトが返す生JSONの形 */
export interface RawImageAnalysis {
  kind?: string;
  reason?: string | null;
  tag?: Partial<TagOcrResult> | null;
  product?: {
    brandName?: string | null;
    category?: string | null;
    color?: string | null;
    materialFeel?: string | null;
    details?: string[] | null;
    eraHint?: string | null;
    confidence?: string | null;
    confidenceNote?: string | null;
  } | null;
}

export function normalizeKind(raw: string | undefined | null): ImageKind {
  if (raw === "tag" || raw === "product") return raw;
  return "unknown";
}

export function normalizeConfidence(
  raw: string | undefined | null,
): Confidence {
  if (raw === "high" || raw === "medium") return raw;
  return "low";
}

function squash(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[\s\-_・,.()（）'’]/g, "");
}

/** 表記ゆれ吸収用の追加エイリアス（ブランドマスタのラベル/キーワードで足りない分） */
const EXTRA_ALIASES: Partial<Record<BrandId, string[]>> = {
  cdg: ["comme des garcons", "ギャルソン", "cdg", "play comme des garcons"],
  margiela: ["maison margiela", "マルジェラ", "mm6", "martin margiela"],
  yohji: ["yohji yamamoto", "ヨウジヤマモト", "y's", "ワイズ"],
  undercover: ["undercover", "アンダーカバー"],
  rick: ["rick owens", "リックオウエンス", "drkshdw"],
  issey: ["issey miyake", "イッセイミヤケ", "pleats please", "homme plisse"],
  dries: ["dries van noten", "ドリスヴァンノッテン"],
  numbernine: ["number (n)ine", "ナンバーナイン"],
  helmut: ["helmut lang", "ヘルムートラング"],
  sacai: ["sacai", "サカイ"],
  wtaps: ["wtaps", "ダブルタップス"],
  neighborhood: ["neighborhood", "ネイバーフッド"],
  kolor: ["kolor"], // カラー alone = generic word "color", must not match
  visvim: ["visvim", "ビズビム"],
  stoneisland: ["stone island", "ストーンアイランド"],
  louisvuitton: ["louis vuitton", "ルイヴィトン"],
  hermes: ["hermes", "エルメス"],
  chanel: ["chanel", "シャネル"],
  gucci: ["gucci", "グッチ"],
  prada: ["prada", "プラダ"],
  miumiu: ["miu miu", "ミュウミュウ"],
  burberry: ["burberry", "バーバリー"],
  moncler: ["moncler", "モンクレール"],
  supreme: ["supreme", "シュプリーム"],
  thenorthface: ["the north face", "ノースフェイス"],
  arcteryx: ["arc'teryx", "アークテリクス"],
  patagonia: ["patagonia", "パタゴニア"],
  levis: ["levi's", "リーバイス"],
  abathingape: ["a bathing ape", "bape", "ベイプ"],
  amiparis: ["ami", "ami paris", "アミパリス"],
  postarchivefaction: ["post archive faction", "post archive fiction", "ポストアーカイブファクション", "paf"],
};

/**
 * 推定ブランド名（自由文）を対応ブランドマスタへ照合する。
 * 一致しなければ null（無理に寄せない）。
 */
export function matchBrandId(brandName: string | null | undefined): BrandId | null {
  if (!brandName) return null;
  const target = squash(brandName);
  if (!target) return null;
  // Distinct brands that merely contain a supported name: never fold in.
  if (target.includes("headporter")) return null;
  if (target === "adidas") return null; // adidas本体は未対応。Y-3に流さない
  if (target === "dior") return null; // ウィメンズDiorをDior Hommeに流さない
  if (target === "カラー") return null; // 一般名詞「色」。kolorに流さない
  const all: { id: BrandId; c: string }[] = [];
  for (const meta of BRANDS) {
    const candidates = [
      meta.label.replace(/（.*?）/g, ""),
      ...meta.keyword.split(/\s+/).filter((t) => squash(t).length >= 3),
      ...(EXTRA_ALIASES[meta.id] ?? []),
    ];
    for (const cand of candidates) {
      const c = squash(cand);
      if (c) all.push({ id: meta.id, c });
    }
  }
  // 1) exact match wins (AMI -> amiparis, not nanamica containing "ami")
  for (const { id, c } of all) if (target === c) return id;
  // 2) longest candidate contained in target; short candidates never
  //    substring-match (1-char input must not hit CDG, Dior != Dior Homme)
  let best: { id: BrandId; len: number } | null = null;
  for (const { id, c } of all) {
    const minLen = /[^\x00-\x7f]/.test(c) ? 3 : 4;
    if (c.length >= minLen && target.includes(c) && (!best || c.length > best.len)) {
      best = { id, len: c.length };
    }
  }
  return best?.id ?? null;
}

/**
 * カテゴリベースの相場レンジ（目安・推定）。
 * 品番解析側のカテゴリレンジと同水準の粗い目安で、ブランド格差は含まない。
 */
const CATEGORY_RANGES: { pattern: RegExp; range: PriceRange }[] = [
  { pattern: /ダウン|down/i, range: { min: 20000, max: 80000 } },
  { pattern: /コート|coat/i, range: { min: 25000, max: 75000 } },
  { pattern: /ジャケット|ブルゾン|jacket|blouson/i, range: { min: 18000, max: 55000 } },
  { pattern: /バッグ|bag/i, range: { min: 15000, max: 60000 } },
  { pattern: /ワンピース|ドレス|dress/i, range: { min: 15000, max: 45000 } },
  { pattern: /パンツ|スラックス|デニム|ジーンズ|pants|trousers|denim|jeans/i, range: { min: 12000, max: 35000 } },
  { pattern: /スカート|skirt/i, range: { min: 10000, max: 30000 } },
  { pattern: /ニット|セーター|カーディガン|knit|sweater|cardigan/i, range: { min: 10000, max: 30000 } },
  { pattern: /Tシャツ|カットソー|t-shirt|tee/i, range: { min: 5000, max: 15000 } },
  { pattern: /シャツ|ブラウス|shirt|blouse/i, range: { min: 8000, max: 25000 } },
  { pattern: /スニーカー|シューズ|ブーツ|靴|sneaker|shoes|boots/i, range: { min: 10000, max: 40000 } },
  { pattern: /スウェット|パーカー|フーディ|sweat|hoodie/i, range: { min: 8000, max: 25000 } },
];

export function categoryPriceRange(
  category: string | null | undefined,
): PriceRange | null {
  if (!category) return null;
  for (const entry of CATEGORY_RANGES) {
    if (entry.pattern.test(category)) return { ...entry.range };
  }
  return null;
}

/** 横断検索キーワード。ブランド＋カテゴリ＋代表特徴（最大2つ）。 */
export function buildProductKeyword(parts: {
  brandName: string | null;
  category: string | null;
  color: string | null;
  details: string[];
}): string {
  const tokens = [
    parts.brandName,
    parts.category,
    parts.color,
    ...parts.details.slice(0, 2),
  ]
    .map((t) => (t ?? "").trim())
    .filter(Boolean);
  return tokens.join(" ").trim();
}

function cleanString(v: string | null | undefined): string | null {
  const s = (v ?? "").trim();
  return s ? s : null;
}

function cleanDetails(v: string[] | null | undefined): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((d) => String(d ?? "").trim())
    .filter(Boolean)
    .slice(0, 6);
}

/** Gemini生JSONの product 部分を、リンク・相場付きの推定結果へ正規化する。 */
export function buildProductEstimate(
  raw: NonNullable<RawImageAnalysis["product"]>,
  currentPrice: number | null,
): ProductImageEstimate {
  const brandName = cleanString(raw.brandName);
  const brandId = matchBrandId(brandName);
  const category = cleanString(raw.category);
  const color = cleanString(raw.color);
  const details = cleanDetails(raw.details);
  const searchKeyword =
    buildProductKeyword({ brandName, category, color, details }) ||
    "デザイナーズ 古着";
  const priceRange = categoryPriceRange(category);
  const ragtagBrand = brandId
    ? BRAND_NAMES[brandId]
    : (brandName ?? searchKeyword);
  return {
    brandName,
    brandId,
    category,
    color,
    materialFeel: cleanString(raw.materialFeel),
    details,
    eraHint: cleanString(raw.eraHint),
    // ブランド根拠がない推定は確度を上げない
    confidence: brandName ? normalizeConfidence(raw.confidence) : "low",
    confidenceNote: cleanString(raw.confidenceNote),
    searchKeyword,
    links: buildSearchLinks(searchKeyword, ragtagBrand),
    priceRange,
    priceVerdict:
      priceRange && currentPrice != null
        ? priceVerdictFor(priceRange, currentPrice)
        : null,
  };
}

/** Gemini生JSONの tag 部分を TagOcrResult へ正規化する。 */
export function normalizeTagOcr(
  raw: Partial<TagOcrResult> | null | undefined,
): TagOcrResult {
  return {
    brand: cleanString(raw?.brand),
    productCode: cleanString(raw?.productCode),
    adCode: cleanString(raw?.adCode),
    distributor: cleanString(raw?.distributor),
    materialText: cleanString(raw?.materialText),
    companyText: cleanString(raw?.companyText),
    otherText: cleanString(raw?.otherText),
    confidenceNote: cleanString(raw?.confidenceNote),
  };
}
