export type BrandId =
  | "cdg"
  | "margiela"
  | "yohji"
  | "undercover"
  | "rick"
  | "issey"
  | "dries"
  | "numbernine"
  | "helmut"
  | "sacai"
  | "wtaps"
  | "neighborhood"
  | "kolor"
  | "visvim"
  | "stoneisland"
  | "rafsimons"
  | "anndemeulemeester"
  | "mcqueen"
  | "balenciaga"
  | "saintlaurent"
  | "celine"
  | "prada"
  | "miumiu"
  | "bottega"
  | "jilsander"
  | "apc"
  | "gaultier"
  | "westwood"
  | "chalayan"
  | "louisvuitton"
  | "hermes"
  | "auralee"
  | "chanel"
  | "diorhomme"
  | "gucci"
  | "needles"
  | "engineeredgarments"
  | "comoli"
  | "kapital"
  | "supreme"
  | "cpcompany"
  | "stussy"
  | "doublet"
  | "sophnet"
  | "whitemountaineering"
  | "moncler"
  | "burberry"
  | "loewe"
  | "givenchy"
  | "offwhite"
  | "nonnative"
  | "fearofgod"
  | "vetements"
  | "facetasm"
  | "fendi"
  | "valentino"
  | "thombrowne"
  | "hyke"
  | "isabelmarant"
  | "patagonia"
  | "snowpeak"
  | "graphpaper"
  | "hystericglamour"
  | "lemaire"
  | "kenzo"
  | "thenorthface"
  | "arcteryx"
  | "nanamica"
  | "canadagoose"
  | "goldwin"
  | "unused"
  | "mastermind"
  | "zucca"
  | "mercibeaucoup"
  | "tsumorichisato"
  | "levis"
  | "acnestudios"
  | "abathingape"
  | "maisonkitsune"
  | "amiparis"
  | "marni"
  | "msgm"
  | "dsquared2"
  | "neilbarrett"
  | "woolrich"
  | "ciota"
  | "henderscheme"
  | "porter"
  | "diesel"
  | "limifeu"
  | "syte"
  | "edwin"
  | "nudiejeans"
  | "wackomaria"
  | "humanmade"
  | "ladmusician"
  | "thesoloist"
  | "ambush"
  | "miharayasuhiro"
  | "y3"
  | "carharttwip"
  | "nike"
  | "postarchivefaction"
  | "descendant";

export type Confidence = "high" | "medium" | "low";
export type SupportLevel = "full" | "partial";
export type AlertLevel = "info" | "warn" | "alert";

export interface ConsistencyAlert {
  level: AlertLevel;
  text: string;
}

export interface PriceRange {
  min: number;
  max: number;
}

export interface PriceVerdict {
  status: "bargain" | "fair" | "high";
  label: string;
  currentPrice: number;
}

export interface SearchLink {
  label: string;
  url: string;
}

export interface ParseResult {
  ok: boolean;
  brand: BrandId;
  code: string;
  normalizedCode: string;
  error?: string;
  line: string | null;
  item: string | null;
  itemChar: string | null;
  season: string | null;
  seasonCandidates: string[];
  confidence: Confidence;
  alerts: ConsistencyAlert[];
  priceRange: PriceRange | null;
  priceVerdict: PriceVerdict | null;
  supportLevel: SupportLevel;
  checkpoints: string[];
  cacheKey: string;
  ad: number | null;
  calendar?: string | null;
  distributor?: string;
  distributorRange?: string;
  searchKeyword?: string;
  links?: SearchLink[];
}

export interface AiSupplement {
  summary: string;
  checkpoints: string[];
  measurementGuide: string;
  modelUsed: string;
}

export interface AnalyzeRequest {
  brand: BrandId;
  code: string;
  extra?: string;
  currentPrice?: number | null;
  enableAiSupplement?: boolean;
}

export interface AnalyzeResponse extends ParseResult {
  aiSupplement?: AiSupplement;
  cached?: boolean;
}

export interface TagOcrResult {
  brand: string | null;
  productCode: string | null;
  adCode: string | null;
  distributor: string | null;
  materialText: string | null;
  companyText: string | null;
  otherText: string | null;
  confidenceNote: string | null;
}

export interface OcrErrorResponse {
  ok: false;
  error: {
    code: string;
    message: string;
  };
  result: null;
}

export interface OcrSuccessResponse {
  ok: true;
  result: TagOcrResult;
  modelUsed: string;
}

/* ---- 画像メイン検索（タグ写真 / 商品写真の自動判別） ---- */

export type ImageKind = "tag" | "product" | "unknown";

/** 商品写真から抽出した推定情報。すべて「推定」であり真贋断定ではない。 */
export interface ProductImageEstimate {
  /** 推定ブランド名（読み取れた表記・ロゴ等が根拠。根拠がなければ null） */
  brandName: string | null;
  /** 対応ブランドマスタに一致した場合の BrandId */
  brandId: BrandId | null;
  category: string | null;
  color: string | null;
  materialFeel: string | null;
  details: string[];
  /** 年代感の手がかり（例: 「2010年代後半のシルエット」）。断定しない */
  eraHint: string | null;
  confidence: Confidence;
  confidenceNote: string | null;
  /** 横断検索用キーワード（ブランド＋カテゴリ＋特徴） */
  searchKeyword: string;
  links: SearchLink[];
  /** カテゴリベースの相場レンジ（推定）。カテゴリ不明なら null */
  priceRange: PriceRange | null;
  priceVerdict: PriceVerdict | null;
}

export type AnalyzeImageResponse =
  | {
      ok: true;
      kind: "tag";
      ocr: TagOcrResult;
      /** 品番が抽出でき、ブランドが特定できた場合のパーサー解析結果 */
      analysis: AnalyzeResponse | null;
      modelUsed: string;
    }
  | {
      ok: true;
      kind: "product";
      estimate: ProductImageEstimate;
      modelUsed: string;
    }
  | {
      ok: true;
      kind: "unknown";
      reason: string;
      modelUsed: string;
    };

export interface AnalyzeImageErrorResponse {
  ok: false;
  error: {
    code: string;
    message: string;
  };
  result: null;
}
