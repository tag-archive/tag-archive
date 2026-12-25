/*
 * TAG ARCHIVE parser (TypeScript port of the static prototype parser.js v0.3)
 * デザイナーズ古着 品番パーサー（ルールベース / APIコスト0）
 *
 * 注意: 品番ルールは各ブランド公式が公開しているものではなく、
 * 実物タグ確認に基づく二次情報の集約。結果は「整合性チェック」であって
 * 真贋の保証ではない。例外品番は実在するため、確度と警告を必ず併記する。
 */
import {
  BRAND_KEYWORDS,
  BRAND_PRICE_DEFAULTS,
  CDG_EARLY,
  CDG_ITEMS,
  CDG_LINES,
  CDG_PRICE_RANGES,
  DISTRIBUTORS,
  ISSEY_LINES,
  MARGIELA_LINES,
  MARGIELA_PRICE_RANGES,
  N9_SEASONS,
  RICK_LINES,
  UC_1999,
  UC_PREFIX,
  YOHJI_LINES,
  YOHJI_SEASONS,
} from "@/data/brands";
import type {
  BrandId,
  ConsistencyAlert,
  ParseResult,
  PriceRange,
  PriceVerdict,
  SearchLink,
  SupportLevel,
} from "@/types/archive";

type Season = "SS" | "AW";

export function priceRangeFor(itemChar: string | null): PriceRange {
  return (itemChar && CDG_PRICE_RANGES[itemChar]) || CDG_PRICE_RANGES.DEFAULT;
}

// 入力価格の相場判定（割安 / 適正 / 高値）。境界値は適正。
export function priceVerdictFor(
  range: PriceRange | null,
  currentPrice?: number | null,
): PriceVerdict | null {
  const price = Number(currentPrice);
  if (!range || !Number.isFinite(price) || price <= 0) return null;
  if (price < range.min) return { status: "bargain", label: "割安", currentPrice: price };
  if (price <= range.max) return { status: "fair", label: "適正", currentPrice: price };
  return { status: "high", label: "高値", currentPrice: price };
}

function seasonIndex(year: number, season: Season): number {
  return year * 2 + (season === "AW" ? 1 : 0);
}

function emptyResult(brand: BrandId, code: string, error: string): ParseResult {
  return {
    ok: false,
    brand,
    code,
    normalizedCode: code.toUpperCase().replace(/\s+/g, ""),
    error,
    line: null,
    item: null,
    itemChar: null,
    season: null,
    seasonCandidates: [],
    confidence: "low",
    alerts: [],
    priceRange: null,
    priceVerdict: null,
    supportLevel: "partial",
    checkpoints: [],
    cacheKey: `${brand}:${code.toUpperCase().replace(/\s+/g, "")}`,
    ad: null,
  };
}

/* ---------------- COMME des GARÇONS ---------------- */

const SEASON_LETTERS = "ABCDEFGHIJKLMNOPQRST"; // A〜T 20文字 = 10年周期

// 2008SS = A を基準に、シーズン（year, 'SS'|'AW'）→ 2文字目
function cdgSeasonLetter(year: number, season: Season): string {
  const idx = (year - 2008) * 2 + (season === "AW" ? 1 : 0);
  return SEASON_LETTERS[((idx % 20) + 20) % 20];
}

export function parseCDG(
  codeRaw: string,
  adRaw?: string,
  currentPrice?: number | null,
): ParseResult {
  const alerts: ConsistencyAlert[] = [];
  let code = String(codeRaw || "").toUpperCase().replace(/\s+/g, "");
  let ad: number | null = null;
  const adMatch = String(adRaw || "").toUpperCase().match(/(?:AD)?\s*(19|20)\d{2}/);
  if (adMatch) ad = parseInt(adMatch[0].replace(/AD|\s/g, ""), 10);
  // 品番欄に AD2013 が混ざっていたら拾う
  const embedded = code.match(/AD((?:19|20)\d{2})/);
  if (embedded && !ad) {
    ad = parseInt(embedded[1], 10);
    code = code.replace(embedded[0], "");
  }

  if (!code) return emptyResult("cdg", code, "品番を入力してください");
  const m = code.match(/^([A-Z0-9])([A-Z])?-?([A-Z])?(\d{2,4})?/);
  const unknownLine = !CDG_LINES[code[0]] && /^[A-Z][A-Z]-[A-Z]\d{3}/.test(code);
  if (!m || (!CDG_LINES[code[0]] && !unknownLine)) {
    return emptyResult("cdg", code, "品番の形式が読み取れませんでした（例: DM-P062）");
  }

  const lineChar = code[0];
  const seasonChar = /^[A-Z]$/.test(code[1] || "") ? code[1] : null;
  let itemChar: string | null = null;
  const hyphen = code.indexOf("-");
  if (hyphen >= 0 && /^[A-Z]$/.test(code[hyphen + 1] || "")) itemChar = code[hyphen + 1];

  const range = priceRangeFor(itemChar);
  const result: ParseResult = {
    ok: true,
    brand: "cdg",
    code,
    normalizedCode: code,
    line: CDG_LINES[lineChar] || `ライン文字「${lineChar}」（未登録・要確認）`,
    item: itemChar ? CDG_ITEMS[itemChar] || `不明（文字: ${itemChar}）` : null,
    itemChar,
    priceRange: range,
    priceVerdict: priceVerdictFor(range, currentPrice),
    cacheKey: `cdg:${code}:${ad || "NONE"}`,
    season: null,
    seasonCandidates: [],
    confidence: "low",
    alerts,
    ad,
    supportLevel: "full",
    checkpoints: [
      "「株式会社コムデギャルソン」表記と組成表示の印字",
      "品番タグのフォント・サイズ表記・縫製ステッチ",
    ],
  };

  if (unknownLine) {
    alerts.push({
      level: "warn",
      text: `先頭文字「${lineChar}」は当ツールのライン辞書に未登録です（OD/NN/XA/OX等の実例あり）。ライン名は断定せず、織りネームで確認してください。シーズン文字の読みは通常形式として推定しています。`,
    });
  }
  if (lineChar === "R") {
    alerts.push({
      level: "warn",
      text: "Rは年代により「COMME des GARÇONS COMME des GARÇONS」と「robe de chambre」の両方に使われます。織りネームで確認してください。",
    });
  }

  // SHIRT 旧形式（先頭S/W+数字）は別体系。通常パースをしない。
  // 2021AW以降のSHIRTは先頭Fで、2文字目を通常のシーズン文字として読む。
  if (lineChar === "S") {
    const oldShirt = code.match(/^S(\d{2})/);
    alerts.push({
      level: "warn",
      text: `COMME des GARÇONS SHIRT の旧形式は品番体系が他ラインと異なります（先頭S=SS／W=AW＋2桁数字、数字−8=年という読み方の報告があります${oldShirt ? `。この品番では ${2000 + parseInt(oldShirt[1], 10) - 8}SS候補` : ""}）。未検証のためシーズンは断定しません。2021AW以降のSHIRTは先頭F形式です。`,
    });
    result.confidence = "low";
    return result;
  }
  if (lineChar === "F") alerts.push({ level: "info", text: "先頭Fは2021AW以降のCOMME des GARÇONS SHIRTとされます。2文字目を通常のシーズン文字として読んでいます。" });
  if (lineChar === "W") alerts.push({ level: "info", text: "WはJUNYA WATANABE MANとeYe JUNYA WATANABE MANの両方に使われます。織りネームで確認してください。" });
  if (lineChar === "T") alerts.push({ level: "info", text: "Tはtricotとtaoの両方に使われる場合があります。織りネームで確認してください。" });
  if (lineChar === "I") alerts.push({ level: "warn", text: "Iのライン対応は資料間で食い違い（JAN／HOMME HOMME等）、年代で切り替わる可能性も未確定です。織りネームで確認してください。" });
  if (lineChar === "A") {
    alerts.push({
      level: "info",
      text: "PLAY は定番品が多く、品番だけでは年代特定が難しい場合があります。",
    });
  }
  // 2文字目Z = 定番（シーズン文字なし）。ADから候補を提示し、alertは出さない。
  if (seasonChar === "Z") {
    if (ad) {
      result.seasonCandidates = [`${ad}AW`, `${ad + 1}SS`];
      result.season = `${result.seasonCandidates.join(" / ")}（定番品・ADからの候補）`;
      result.confidence = "medium";
      alerts.push({ level: "info", text: `品番2文字目「Z」は定番品でシーズンを表さない形式とされます。AD${ad} から候補を提示しています。` });
    } else {
      result.confidence = "low";
      alerts.push({ level: "info", text: "品番2文字目「Z」は定番品でシーズンを表さない形式とされます。AD表記を入れると候補（AD年AW／翌年SS）を提示できます。" });
    }
    if (unknownLine && (result.confidence as string) === "high") result.confidence = "medium";
    return result;
  }

  if (!seasonChar) {
    alerts.push({
      level: "warn",
      text: "品番2文字目（シーズン文字）が読み取れません。2000年以前の旧形式の可能性があります。",
    });
    return result;
  }

  if (ad) {
    if (ad < 1988) {
      alerts.push({
        level: "alert",
        text: `AD表記は1988年以降とされています。AD${ad} は表記の読み違いか、整合性に問題がある可能性があります。`,
      });
    }
    // AD年は製造年。候補は「AD年AW」と「翌年SS」
    const cands: { year: number; season: Season }[] = [
      { year: ad, season: "AW" },
      { year: ad + 1, season: "SS" },
    ];
    let matched: { year: number; season: Season } | null = null;
    for (const c of cands) {
      const key = `${c.year}${c.season}`;
      const letters = CDG_EARLY[key] || [cdgSeasonLetter(c.year, c.season)];
      if (letters.includes(seasonChar)) matched = c;
    }
    if (matched) {
      result.season = `${matched.year}${matched.season}`;
      result.confidence = "high";
      if (lineChar === "F" && seasonIndex(matched.year, matched.season) < seasonIndex(2021, "AW")) {
        alerts.push({ level: "warn", text: `先頭F（SHIRT）は2021AW以降とされるため、${result.season} という判定とは整合しません。AD表記の読み違いを確認してください。` });
        result.confidence = "low";
      }
    } else if (ad >= 2001) {
      result.seasonCandidates = [`${ad}AW`, `${ad + 1}SS`];
      alerts.push({
        level: "alert",
        text: `品番2文字目「${seasonChar}」が AD${ad} から想定されるシーズン（${ad}AW / ${ad + 1}SS）と一致しません。定番・継続生産品では初出シーズンの品番が残ることがありますが、例外品番・読み違い・タグの不整合の可能性も否定できません。`,
      });
      result.confidence = "low";
    } else {
      alerts.push({
        level: "warn",
        text: "2000年以前は品番形式が異なるため、シーズン文字による判定は参考程度です。",
      });
      result.season = `${ad}年頃（AD表記より）`;
      result.confidence = "medium";
    }
    if (unknownLine && result.confidence === "high") result.confidence = "medium";
  } else {
    // ADなし: 10年周期で候補を列挙（2004〜2026）
    const years: string[] = [];
    for (let y = 2004; y <= 2026; y++) {
      for (const s of ["SS", "AW"] as Season[]) {
        if (cdgSeasonLetter(y, s) === seasonChar) years.push(`${y}${s}`);
      }
    }
    result.seasonCandidates = years;
    result.confidence = "low";
    alerts.push({
      level: "info",
      text: `AD表記がないため、シーズン文字は10年周期で繰り返します。候補: ${years.join(" / ")}。AD表記を入れると絞り込めます。1988年以前の個体にはAD表記自体がありません。`,
    });
  }
  return result;
}

/* ---------------- Maison Margiela ---------------- */

export interface MargielaSeasonCode {
  year: number;
  season: Season;
  format: string;
  raw?: string;
}

// 品質表示タグのシーズンコードを解釈
//  991 → 1999SS / 002 → 2000AW（3桁: 年下2桁+1/2）
//  0052 → 2005AW / 0021 → 2002SS（4桁: 00+年1桁+1/2）
//  00101 → 2010SS（5桁の例外形）
//  2026 02 → 2026AW（6桁: 年4桁+01/02）
export function parseMargielaSeasonCode(raw: string): MargielaSeasonCode | null {
  const s = String(raw || "").replace(/[^\d]/g, "");
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^(\d{4})(01|02)$/))) {
    const y6 = parseInt(m[1], 10);
    if (y6 < 1988 || y6 > 2027) return null;
    return { year: y6, season: m[2] === "01" ? "SS" : "AW", format: "6桁（YYYY 01/02）" };
  }
  if ((m = s.match(/^00(\d{2})([12])$/))) {
    if (parseInt(m[1], 10) > 27) return null;
    return { year: 2000 + parseInt(m[1], 10), season: m[2] === "1" ? "SS" : "AW", format: "5桁（例外形）" };
  }
  if ((m = s.match(/^00(\d)([12])$/))) {
    return { year: 2000 + parseInt(m[1], 10), season: m[2] === "1" ? "SS" : "AW", format: "4桁" };
  }
  if ((m = s.match(/^(\d{2})([12])$/))) {
    const yy = parseInt(m[1], 10);
    if (yy < 88 && yy > 27) return null;
    const year = yy >= 88 ? 1900 + yy : 2000 + yy;
    return { year, season: m[2] === "1" ? "SS" : "AW", format: "3桁" };
  }
  return null;
}

// codeRaw 例: "10 / 0052" "14 2018 01" など。extraRaw は代理店表記。
export function parseMargiela(
  codeRaw: string,
  extraRaw?: string,
  currentPrice?: number | null,
): ParseResult {
  const alerts: ConsistencyAlert[] = [];
  const input = String(codeRaw || "");
  const extra = String(extraRaw || "");

  // スタイルコード（S50AM0629等）は生コード。内部の数字をラインと誤認しない。
  const styleMatch = input.toUpperCase().match(/\bS[A-Z0-9]{2}[A-Z]{2}\d{4}(?:S\d{5})?\b/);
  const MARGIELA_PREFIX_GROUPS: Record<string, string> = {
    S50: 'スタイルコード接頭辞S50＝メンズ群（ライン10/14にまたがる推定）',
    S51: 'スタイルコード接頭辞S51＝ウィメンズ・ライン1群（推定）',
    S52: 'スタイルコード接頭辞S52＝MM6群（推定）',
    S62: 'スタイルコード接頭辞S62＝MM6群（推定）',
    S67: 'スタイルコード接頭辞S67＝MM6群（推定）',
    SH0: 'スタイルコード接頭辞SH0＝MM6群（推定）',
    SB6: 'スタイルコード接頭辞SB6＝MM6バッグ群（推定）',
    S58: 'スタイルコード接頭辞S58＝シューズ群（推定）',
    S56: 'スタイルコード接頭辞S56＝小物群（推定）',
    SB2: 'スタイルコード接頭辞SB2＝バッグ群（推定）',
    S30: 'スタイルコード接頭辞S30＝メンズ・ライン14群（推定）',
    S31: 'スタイルコード接頭辞S31＝ウィメンズ・ライン4群（推定）',
    SI0: 'スタイルコード接頭辞SI0＝ニット系群（推定・男女未確定）',
    SI1: 'スタイルコード接頭辞SI1＝コート系群（推定・男女未確定）'
  };
  const prefixGroup = styleMatch ? (MARGIELA_PREFIX_GROUPS[styleMatch[0].slice(0, 3)] || null) : null;
  // カレンダー番号は独立トークンのみ採用（先頭の単独数字／「ライン10」明示／
  // 「0052 / 10」形式の末尾単独数字）。英数字コード内部の数字は拾わない。
  let calendar: string | null = null;
  const calMatch =
    input.match(/(?:ライン|line)\s*(0|1|3|4|6|8|10|11|12|13|14|22)(?!\d)/i) ||
    input.trim().match(/^(0|1|3|4|6|8|10|11|12|13|14|22)(?=$|[\s\/,、])/) ||
    input.trim().match(/^\d{3,6}\s*\/\s*(0|1|3|4|6|8|10|11|12|13|14|22)\s*$/);
  if (calMatch) calendar = calMatch[1];

  // シーズンコード: スタイル/カラーコードを除去し、英字に隣接しない数字列から探す
  let season: MargielaSeasonCode | null = null;
  const cleaned = input.toUpperCase().replace(/\bS[A-Z0-9]{2}[A-Z]{2}\d{4}(?:S\d{5})?\b/g, " ").replace(/\bS\d{5}\b/g, " ");
  const digitGroups = cleaned.match(/(?<![A-Z0-9])\d[\d\s]{2,}\d(?![A-Z0-9])|(?<![A-Z0-9])\d{3,}(?![A-Z0-9])/g) || [];
  const candidates = digitGroups
    .map((g) => g.replace(/\s+/g, ""))
    .filter((g) => g !== calendar)
    .sort((a, b) => b.length - a.length);
  for (const cand of candidates) {
    if (season) break;
    season = parseMargielaSeasonCode(cand);
    if (season) season.raw = cand;
  }

  if (!season) {
      const explicit = input.match(/\b(19\d{2}|20\d{2})[\s\/](01|02)\b/);
      if (explicit) season = parseMargielaSeasonCode(explicit[1] + explicit[2]);
      if (season && explicit) season.raw = explicit[1] + ' ' + explicit[2];
    }
    if (!calendar && !season && !extra && !styleMatch) {
    return emptyResult(
      "margiela",
      input.trim(),
      "カレンダー番号かシーズンコードを入力してください（例: 10 / 0052）。スタイルコード（S50AM0629等）だけではシーズン判定できません。",
    );
  }

  const result: ParseResult = {
    ok: true,
    brand: "margiela",
    code: input.trim(),
    normalizedCode: input.trim().toUpperCase().replace(/\s+/g, ""),
    line: calendar ? MARGIELA_LINES[calendar] || "不明なライン番号" : null,
    calendar,
    item: prefixGroup,
    itemChar: null,
    priceRange: null,
    priceVerdict: null,
    cacheKey: `margiela:${input.trim().toUpperCase().replace(/\s+/g, "")}:${extra.trim()}`,
    season: season ? `${season.year}${season.season}` : null,
    seasonCandidates: [],
    confidence: "low",
    alerts,
    ad: null,
    supportLevel: "full",
    checkpoints: [
      "白タグ四隅ステッチと丸数字の印刷位置",
      "代理店表記とシーズンコードの年代整合",
      "本人期（〜2009SS）かどうかで相場評価が変わります",
    ],
  };

  if (calendar) {
    alerts.push({
      level: "info",
      text: `カレンダータグの数字「${calendar}」はラインを示すもので、年代ではありません。`,
    });
  }
  if (styleMatch) {
    alerts.push({
      level: season ? "info" : "warn",
      text: `「${styleMatch[0]}」はスタイルコードです。${prefixGroup ? prefixGroup + "。出品実例の並びからの推定で、公式の対応表は未確認のためライン番号・年代は断定しません。" : "接頭辞の群対応は未確認です。"}${season ? "シーズンはケアラベルのシーズンコードから判定しています。" : "シーズン判定にはケアラベルのシーズンコード（例: 2019 02 / 0052）が必要です。スタイルコードだけではシーズン・年代は特定できません。"}`,
    });
  }
  if (calendar === "4" && season && season.year < 2004) {
    alerts.push({ level: "alert", text: `ライン4は2004SS開始とされています。${result.season} という年代と整合しません。` });
  }
  if (calendar === "14" && season && season.year < 2005) {
    alerts.push({ level: "alert", text: `ライン14は2005年頃開始とされています。${result.season} という年代と整合しません。` });
  }
  if (
    calendar === "10" &&
    season &&
    seasonIndex(season.year, season.season) < seasonIndex(1999, "SS")
  ) {
    alerts.push({ level: "alert", text: `ライン10は1999SS開始とされています。${result.season} という年代と整合しません。` });
  }

  // 代理店表記との整合性
  const dist = DISTRIBUTORS.find((d) => d.match.test(extra) || d.match.test(input)) || null;
  if (dist) {
    result.distributor = dist.label;
    result.distributorRange = `${dist.from[0]}${dist.from[1]}〜${dist.to[0] > 2090 ? "現在" : `${dist.to[0]}${dist.to[1]}`}`;
    if (season) {
      const idx = seasonIndex(season.year, season.season);
      if (idx < seasonIndex(dist.from[0], dist.from[1]) || idx > seasonIndex(dist.to[0], dist.to[1])) {
        alerts.push({
          level: "alert",
          text: `代理店表記「${dist.label}」の年代レンジ（${result.distributorRange}）と、シーズンコードから読める ${result.season} が一致しません。境界年には資料間で揺れがあるため、タグ実物の確認が必要です。`,
        });
      } else {
        alerts.push({
          level: "info",
          text: `代理店表記「${dist.label}」（${result.distributorRange}）とシーズンが整合しています。`,
        });
      }
    }
    if (dist.key === "kokonoe-ja" || dist.key === "staff") {
      alerts.push({
        level: "warn",
        text: "2011AWは「ここのえ」と「スタッフインターナショナル」の移行期で、両方の表記が混在します。",
      });
    }
  }

  result.priceRange =
    (calendar && MARGIELA_PRICE_RANGES[calendar]) || MARGIELA_PRICE_RANGES.DEFAULT;
  result.priceVerdict = priceVerdictFor(result.priceRange, currentPrice);

  if (season && dist) {
    result.confidence = alerts.some((a) => a.level === "alert") ? "low" : "high";
  } else if (season) {
    result.confidence = "medium";
  } else if (dist) {
    result.confidence = "medium";
    result.season = `${dist.to[0] > 2090 ? `${dist.from[0]}年以降` : `${dist.from[0]}〜${dist.to[0]}年頃`}（代理店表記より）`;
  } else {
    alerts.push({
      level: "warn",
      text: "シーズンコードも代理店表記もないため、年代は特定できません。品質表示タグの数字（例: 0052 / 2018 01）を入れてください。",
    });
  }

  return result;
}

/* ---------------- 追加ブランド ----------------
 * いずれも公式公開の仕様ではなく、実物タグ確認に基づく二次情報。
 * 確度と不確実性フラグを必ず併記する。
 */

function baseResult(brand: BrandId, code: string, supportLevel: SupportLevel): ParseResult {
  const range = BRAND_PRICE_DEFAULTS[brand] || null;
  return {
    ok: true,
    brand,
    code,
    normalizedCode: String(code || "").toUpperCase().replace(/\s+/g, ""),
    line: null,
    item: null,
    itemChar: null,
    priceRange: range,
    priceVerdict: null,
    cacheKey: `${brand}:${String(code || "").toUpperCase().replace(/\s+/g, "")}`,
    season: null,
    seasonCandidates: [],
    confidence: "low",
    supportLevel,
    checkpoints: [],
    alerts: [],
    ad: null,
  };
}

/* 6桁連番（ケリング系等）の実測レンジ候補。同一接頭辞（先頭2桁）で複数実測が
 * ある範囲のみ年候補・確度lowで表示する。継続品・再販ではずれる。 */
function serialYearCandidates(r: ParseResult, code: string, bins: [number, number, number[]][], label: string): boolean {
  const m = String(code || '').match(/^(\d{2})\d{4}\b/);
  if (!m) return false;
  const head = parseInt(m[1], 10);
  for (const bin of bins) {
    if (head >= bin[0] && head <= bin[1]) {
      const years = bin[2];
      r.seasonCandidates = years.concat([Math.max(...years) + 1, Math.max(...years) + 2]).map((y) => y + '年');
      r.season = years.join(' / ') + '年頃候補（' + label + '連番レンジからの推定・SS/AWは特定不可）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '6桁連番の先頭2桁と出品シーズン年の相関（同一接頭辞で複数実測がある範囲のみ）からの年候補・推定です。公式の日付コードではなく、継続品・再販品では後年の表記になる実例があります。SS/AWは読めません。ケアタグの年入り表記があればそちらを優先してください。' });
      return true;
    }
  }
  return false;
}
/* カテゴリが判明したブランド（WTAPS/NEIGHBORHOOD/kolor/Stone Island）は
 * ブランド既定レンジにカテゴリ係数を掛けて相場目安を寄せる。
 * 係数はMVP初期値の目安で、実相場は横断リンクで確認する前提。 */
const CATEGORY_PRICE_FACTOR: [RegExp, number][] = [
  [/コート|ジャケット|アウター|ブルゾン/, 1.4],
  [/パンツ|ショーツ/, 0.9],
  [/ニット|スウェット|シャツ/, 0.8],
  [/Tシャツ|カットソー|ポロ/, 0.5],
  [/アクセサリー|小物|ジレ|シューズ/, 0.6],
];
const CATEGORY_PRICE_BRANDS: Partial<Record<BrandId, true>> = {
  wtaps: true,
  neighborhood: true,
  kolor: true,
  stoneisland: true,
};

function finishPrice(r: ParseResult, currentPrice?: number | null): ParseResult {
  if (r.priceRange && r.item && CATEGORY_PRICE_BRANDS[r.brand]) {
    for (const [pattern, factor] of CATEGORY_PRICE_FACTOR) {
      if (pattern.test(r.item)) {
        r.priceRange = {
          min: Math.round((r.priceRange.min * factor) / 1000) * 1000,
          max: Math.round((r.priceRange.max * factor) / 1000) * 1000,
        };
        break;
      }
    }
  }
  r.priceVerdict = priceVerdictFor(r.priceRange, currentPrice);
  return r;
}

/* Yohji Yamamoto: 型番2文字目=シーズン文字（再利用されるため候補列挙。
 * サイズ表記/印字/JIS世代のヒントで絞り込む）。 */
export function parseYohji(
  codeRaw: string,
  extraRaw?: string,
  currentPrice?: number | null,
): ParseResult {
  const code = String(codeRaw || "").toUpperCase().replace(/\s+/g, "");
  const extra = String(extraRaw || "");
  if (!code) return emptyResult("yohji", code, "品番を入力してください（例: HR-C80-002）");
  const r = baseResult("yohji", code, "partial");
  const m = code.match(/^([A-Z])([A-Z])-?([A-Z])?/);
  if (!m) {
    r.ok = false;
    r.error = "品番の形式が読み取れませんでした（例: HR-C80-002）";
    return r;
  }
  r.line = YOHJI_LINES[m[1]] || `不明なライン文字「${m[1]}」（織りネームで確認）`;
  const letter = m[2];
  if (m[1] === "U") {
    r.line = "S'YTE（推定）";
    r.alerts.push({ level: "warn", text: "先頭UはS'YTE（2020年〜）の品番体系と推定されます。2文字目はシーズン文字ではなくカテゴリ系の文字とみられ、メインラインのシーズン文字表を当てはめると誤判定します（実例: UT-T41-002は2020年頃の出品）。シーズンは断定しません。織りネームで確認してください。" });
    r.checkpoints = ["織りネームがS'YTEかどうか", "S'YTEはジェンダーレスラインで、メインラインとして出品されていないか"];
    return finishPrice(r, currentPrice);
  }
  if (/^YI-/.test(code)) {
    r.line = "Y's（YI形式・推定）";
    r.alerts.push({ level: "warn", text: "「YI-」形式はシーズン文字表の範囲外の組み合わせ（Iは通常のシーズン文字に現れません）で、2018AW掲載の実例があります。表を機械的に当てはめると誤判定するため、シーズンは断定しません。" });
    r.checkpoints = ["織りネームのライン名", "サイズ表記・印字方式の世代"];
    return finishPrice(r, currentPrice);
  }
  if (m[1] === "F") r.line = "Yohji Yamamoto FEMME / REGULATION（推定）";
  let cands = Object.keys(YOHJI_SEASONS).filter((k) => YOHJI_SEASONS[k].includes(letter));
  const yr = (s: string) => parseInt(s.slice(0, 4), 10);
  let filtered = cands.slice();
  if (/SML|アルファベット|英字サイズ/.test(extra)) filtered = filtered.filter((s) => yr(s) <= 1999);
  if (/数字サイズ|数字表記/.test(extra)) filtered = filtered.filter((s) => yr(s) >= 2000);
  if (/スタンプ/.test(extra)) filtered = filtered.filter((s) => yr(s) <= 2009);
  if (/プリント/.test(extra)) filtered = filtered.filter((s) => yr(s) >= 2010);
  if (/JIS1|旧型|第1世代/.test(extra)) filtered = filtered.filter((s) => yr(s) <= 2016);
  if (/JIS2|新型|第2世代/.test(extra)) filtered = filtered.filter((s) => yr(s) >= 2017 && yr(s) <= 2024);
  if (/JIS3|再改正|第3世代/.test(extra)) filtered = filtered.filter((s) => yr(s) >= 2025);
  if (filtered.length && filtered.length < cands.length) cands = filtered;
  r.seasonCandidates = cands;
  if (cands.length === 1) {
    r.season = cands[0];
    r.confidence = "medium";
  }
  if (m[1] === "F") {
    r.confidence = "low";
    r.alerts.push({ level: "warn", text: "先頭F（FEMME/REGULATIONと推定）はシーズン文字表との整合が実例で崩れる場合があります（FB-C53-900は2020AW掲載だが表ではB=2011AW/2021AW）。候補は推定として扱い、織りネームとサイズ・印字世代で確認してください。" });
  }
  if (m[1] === "G") {
    r.confidence = "low";
    r.alerts.push({ level: "warn", text: "先頭G（Ground Yと推定）にメインラインのシーズン文字表がそのまま適用できるかは未検証です。候補は推定として扱ってください。" });
  }
  r.alerts.push({
    level: "info",
    text: `型番2文字目「${letter}」は複数シーズンで再利用されます。候補: ${cands.join(" / ")}。サイズ表記（S/M/L=1999AW以前、数字=2000SS以降）・印字（スタンプ=2009AW以前、プリント=2010SS以降）・JIS世代を補助欄に入れると絞り込めます。`,
  });
  r.checkpoints = [
    "織りネームのロゴ形状（丸文字=1991SS以前、角張った現行=1991AW以降）",
    "サイズ表記と印字方式が候補シーズンと整合するか",
    "LIMI feu / +noir 等は型番判別が使えない場合があります",
  ];
  return finishPrice(r, currentPrice);
}

/* UNDERCOVER: 品番の「形」で体系が変わる。 */
function ucSeasonFrom(startYear: number, startSeason: Season, offset: number): string {
  const idx = seasonIndex(startYear, startSeason) + offset;
  return `${Math.floor(idx / 2)}${idx % 2 ? "AW" : "SS"}`;
}

export function parseUndercover(
  codeRaw: string,
  _extraRaw?: string,
  currentPrice?: number | null,
): ParseResult {
  const code = String(codeRaw || "").toUpperCase().replace(/\s+/g, "");
  if (!code) {
    return emptyResult("undercover", code, "品番を入力してください（例: UC2E4310 / E4518 / M318）");
  }
  const r = baseResult("undercover", code, "full");
  let core = code.split("-")[0];
  let m: RegExpMatchArray | null;
  const ucInsert = core.match(/^UC[A-Z]([12][A-Z][A-Z0-9]{4})$/);
  if (ucInsert) {
    core = 'UC' + ucInsert[1];
    r.alerts.push({ level: 'warn', text: 'UCI1A1807等の変則形として、挿入英字を除いて判定しています（推定）。タグ実物の表記を確認してください。' });
  }
  if ((m = core.match(/^([A-Z][A-Z0-9])([012])([A-Z])([A-Z0-9]{4})$/))) {
    r.line = UC_PREFIX[m[1]] || `接頭辞「${m[1]}」（ライン未特定）`;
    const year = 2021 + (m[3].charCodeAt(0) - 65);
    if (m[2] === "0") {
      r.season = `${year}年（定番品・シーズンなし）`;
      r.alerts.push({
        level: "info",
        text: "3文字目「0」はシーズン未設定（BASIC等の継続品）。年文字から製造年だけが読めます。",
      });
    } else {
      r.season = `${year}${m[2] === "1" ? "SS" : "AW"}`;
    }
    r.confidence = "high";
    if (/[A-Z]/.test(m[4])) { r.confidence = "medium"; r.alerts.push({ level: "warn", text: "アイテム部分に英字が混ざる形式（アクセサリー・小物等）として判定しています。" }); }
  } else if ((m = core.match(/^([A-Z][A-Z0-9])([P-Z])([A-Z0-9]{4})$/))) {
    r.line = UC_PREFIX[m[1]] || `接頭辞「${m[1]}」（ライン未特定）`;
    r.season = ucSeasonFrom(2015, "AW", m[2].charCodeAt(0) - 80); // P=2015AW
    r.confidence = "medium";
    r.alerts.push({
      level: "warn",
      text: "2015AW〜2020AWの7文字形式として判定。定番品は導入シーズンの品番のまま継続販売される場合があります。" + (/[A-Z]/.test(m[3]) ? "アイテム部分に英字が混ざる形式（アクセサリー・小物等）です。" : ""),
    });
  } else if ((m = core.match(/^([A-O])[A-Z0-9]{4}$/))) {
    r.line = "UNDERCOVER メイン（接頭辞なし形式）";
    r.season = ucSeasonFrom(2008, "SS", m[1].charCodeAt(0) - 65); // A=2008SS
    r.confidence = "medium";
  } else if ((m = core.match(/^([5-7])([SA])\d/))) {
    r.line = "UNDERCOVER メイン";
    r.season = `${2000 + parseInt(m[1], 10)}${m[2] === "S" ? "SS" : "AW"}`;
    r.confidence = "medium";
  } else if ((m = core.match(/^([5-7])W\d/))) {
    r.line = "UNDERCOVER メイン";
    r.season = `${2000 + parseInt(m[1], 10)}AW候補（W表記・要確認）`;
    r.confidence = "low";
    r.alerts.push({ level: "warn", text: "2005〜2007年のAW文字は「A」とされ、「W」形式は実在しない可能性が高いと報告されています。Aの読み違いか確認してください（1998SS以前のUC-5W形式とは別です）。" });
  } else if ((m = code.match(/^UC-?(\d)([SW])-/))) {
    r.line = "UNDERCOVER メイン（初期形式）";
    r.season = `${1990 + parseInt(m[1], 10)}${m[2] === "S" ? "SS" : "AW"}`;
    r.confidence = "medium";
    r.alerts.push({
      level: "warn",
      text: "1998SS以前の初期形式として判定。裏原期はコレクション名・タグ形状との照合が重要です。",
    });
  } else if ((m = core.match(/^([A-Z])\d{2,3}$/)) && UC_1999[m[1]]) {
    r.line = "UNDERCOVER メイン";
    r.season = UC_1999[m[1]];
    r.confidence = "low";
    r.alerts.push({
      level: "warn",
      text: "1999〜2004年の不規則表による判定です。この表は検証が最も薄いため、コレクション名（Witch / SCAB / but期等）と必ず照合してください。",
    });
  } else {
    r.ok = false;
    r.error =
      "品番の形式が既知の体系に当てはまりませんでした（例: UC2E4310 / UCS4801 / E4518 / 5A679 / M318 / UC-5W-P-02）";
    return r;
  }
  r.checkpoints = [
    "タグの会社表記（（株）アンダーカバー／UNDERCOVER Co.,Ltd）と年代の整合",
    "コレクション名が分かる場合はシーズンと照合",
    "出品者が古い品番に「UC」を付け足している場合があるためタグ実物で確認",
  ];
  return finishPrice(r, currentPrice);
}

/* Rick Owens: 接頭2文字=ライン。2013頃〜2021SS: 年2桁+S/F。
 * 2021AW〜: 01/02+年文字(A=2021〜)。2013以前は年が入らない。 */
export function parseRick(
  codeRaw: string,
  _extraRaw?: string,
  currentPrice?: number | null,
): ParseResult {
  const code = String(codeRaw || "").toUpperCase().replace(/\s+/g, "");
  if (!code) {
    return emptyResult("rick", code, "品番を入力してください（例: RU02B2395 / DU15F5152）");
  }
  const r = baseResult("rick", code, "full");
  let m: RegExpMatchArray | null;
  if ((m = code.match(/^MU(01|02)([A-Z])\d[A-Z]\d{2}/))) {
    // Rick Owens x Moncler: MU02D1A10=2024AW / MU01F1A09・MU01F2B01=2026SS の実測3件。候補・低確度。
    r.line = 'Rick Owens × MONCLER（MU形式・推定）';
    r.seasonCandidates = [(2021 + (m[2].charCodeAt(0) - 65)) + (m[1] === '01' ? 'SS' : 'AW')];
    r.season = r.seasonCandidates[0] + '候補（MU形式・推定）';
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: 'MU形式はMonclerコラボ品番とみられます（実測: MU02D1A10=2024AW、MU01F1A09/MU01F2B01=2026SS）。Rick本体の年文字読みと整合しますが実測3件のみのため、候補・推定として扱い、コラボタグと照合してください。' });
  } else if ((m = code.match(/^([A-Z]{2})(01|02)([A-Z])\d{4}/))) {
    r.line = RICK_LINES[m[1]] || `不明な接頭辞「${m[1]}」`;
    r.season = `${2021 + (m[3].charCodeAt(0) - 65)}${m[2] === "01" ? "SS" : "AW"}`;
    r.confidence = "high";
  } else if ((m = code.match(/^([A-Z]{2})(\d{2})([SF])\d{4}/))) {
    r.line = RICK_LINES[m[1]] || `不明な接頭辞「${m[1]}」`;
    const y = 2000 + parseInt(m[2], 10);
    r.season = `${y}${m[3] === "S" ? "SS" : "AW"}`;
    r.confidence = "high";
    if (y < 2013 || y > 2021) {
      r.alerts.push({
        level: "warn",
        text: `年2桁+S/F形式は2013頃〜2021SSの体系とされています。${r.season} はその範囲外のため読み違いの可能性があります。`,
      });
    }
  } else if ((m = code.match(/^RF00(M)\d{4}/))) {
    r.line = RICK_LINES.RF;
    r.season = "定番（FOREVER・シーズンなし）";
    r.confidence = "medium";
    r.alerts.push({ level: "info", text: "RF00M形式はシーズンを持たない定番ライン（FOREVER）とされます。販売時期は品番から分かりません。" });
  } else if ((m = code.match(/^([A-Z]{2})\d{4}\//))) {
    r.line = RICK_LINES[m[1]] || `不明な接頭辞「${m[1]}」`;
    r.season = "2013年以前（品番に年が入らない旧形式）";
    r.confidence = "medium";
    r.alerts.push({
      level: "info",
      text: "旧形式は品番から年が読めません。タグ上部の「OLMAR and MIRTA」表記等で年代を絞ってください。",
    });
  } else if ((m = code.match(/^([A-Z]{2})\d{4}[A-Z]{0,3}$/))) {
    r.line = RICK_LINES[m[1]] || `不明な接頭辞「${m[1]}」`;
    r.season = "2013年以前の可能性（スラッシュなし旧形式・推定）";
    r.confidence = "low";
    r.alerts.push({ level: "warn", text: "素材コードのスラッシュが落ちた旧形式として判定しています。正確な年は品番から読めません。" });
  } else {
    r.ok = false;
    r.error = "品番の形式が読み取れませんでした（例: RU02B2395-CF / DU15F5152-R / RU5256/UC）";
    return r;
  }
  if (/^(DU|DS)/.test(code)) {
    r.alerts.push({
      level: "info",
      text: "DRKSHDW（ディフュージョン）です。メインラインとして出品されていないか確認してください。",
    });
  }
  if (r.line && r.line.indexOf("不明な接頭辞") === 0 && r.confidence === "high") {
    r.confidence = "medium";
    r.alerts.push({ level: "warn", text: "接頭辞のライン意味が未確認のため、シーズンのみ判定し確度を下げています（RL等の新規接頭辞は出典確認後に追加します）。" });
  }
  r.checkpoints = [
    "接頭辞と出品説明のライン名が一致するか（DRKSHDWをメインと偽る出品に注意）",
    "タグ末尾の製造者表記（Owenscorp Italia等）と原産国",
    "ハイフン後は素材コード、末尾数字はカラーコード",
  ];
  return finishPrice(r, currentPrice);
}

/* ISSEY MIYAKE: 先頭2文字=ライン、続く数字1桁目=年の末尾（10年周期）、
 * 2桁目=季節区分（1/2=SS、3/4=AW、5=定番）。ライン開始年で候補を絞る。 */
export function parseIssey(
  codeRaw: string,
  _extraRaw?: string,
  currentPrice?: number | null,
): ParseResult {
  const code = String(codeRaw || "").toUpperCase().replace(/[\s-]/g, "");
  if (!code) {
    return emptyResult("issey", code, "品番を入力してください（例: PP51JG584 / HP63JD150）");
  }
  const r = baseResult("issey", code, "partial");
  const m = code.match(/^([A-Z]{2})(\d)(\d)(?:[A-Z]{2}\d{3}|[A-Z]\d{3})$/); // IM23K068等の1英字変則も受付
  if (!m) {
    r.ok = false;
    r.error = "品番の形式が読み取れませんでした（例: PP51JG584 / ME93FF943。1990年以前は別形式）";
    return r;
  }
  const info = ISSEY_LINES[m[1]];
  r.line = info ? info[0] : `不明な接頭辞「${m[1]}」（織りネームで確認）`;
  const startYear = info ? info[1] : 1971;
  const yearDigit = parseInt(m[2], 10);
  const seasonDigit = parseInt(m[3], 10);
  const seasonLabel: Record<number, Season> = { 1: "SS", 2: "SS", 3: "AW", 4: "AW" };
  if (seasonDigit === 5) {
    r.season = "定番品（シーズンなし）";
    r.confidence = "medium";
    r.alerts.push({
      level: "info",
      text: "2桁目「5」は定番（クラシック）区分です。年数字は製造年を意味しない場合があります（例: HP55-…）。",
    });
  } else if (seasonLabel[seasonDigit]) {
    const cands: string[] = [];
    for (let y = 1991; y <= 2026; y++) {
      if (y % 10 === yearDigit && y >= startYear) cands.push(`${y}${seasonLabel[seasonDigit]}`);
    }
    r.seasonCandidates = cands;
    if (cands.length === 1) {
      r.season = `${cands[0]}（推定）`;
      r.confidence = "low";
      r.alerts.push({ level: "warn", text: "候補が1件に絞れる場合でも、季節区分の資料揺れや出品表記の誤りがあり得るため推定表示に留めます。" });
    }
    r.alerts.push({
      level: "info",
      text: `年数字「${yearDigit}」は西暦の末尾で10年周期です。ライン開始年で絞った候補: ${cands.join(" / ")}。タグ形状・会社表記で年代を確定してください。`,
    });
  } else if (seasonDigit === 6 || seasonDigit === 8 || seasonDigit === 9) {
    // 実測: PP36=2023SS / HP66=2026AW（6は混在）、HP58・HP59=2025AW。季節は断定せず年候補のみ。
    const ycands: string[] = [];
    for (let yy = 1991; yy <= 2026; yy++) {
      if (yy % 10 === yearDigit && yy >= startYear) ycands.push(yy + '年');
    }
    r.seasonCandidates = ycands;
    r.season = ycands.join(' / ') + '候補（季節区分「' + seasonDigit + '」は実測混在のため季節は断定不可・推定）';
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: '2桁目「' + seasonDigit + '」は既知の季節区分（1〜5）外です。実測では6が2023SS（PP36）と2026AW（HP66）の両方、8/9が2025AW（HP58/HP59）に現れるため、季節は読めず年候補のみ提示します。' });
  } else {
    r.alerts.push({
      level: "warn",
      text: `2桁目「${seasonDigit}」は既知の季節区分（1〜5）にありません。読み違いか別形式の可能性があります。`,
    });
  }
  r.checkpoints = [
    "織りネームのライン名と接頭辞が一致するか",
    "会社表記（ISSEY MIYAKE INTL. INC.は1990年8月以前、ISSEY MIYAKE INC.は1990年以降とされる）",
    "プリーツ系はサイズが着丈基準の場合があるため実寸確認",
  ];
  return finishPrice(r, currentPrice);
}

/* Dries Van Noten: Ref先頭3桁 = 年下2桁+季節(1=SS/2=AW)。2010年代以降で確認。 */
export function parseDries(
  codeRaw: string,
  _extraRaw?: string,
  currentPrice?: number | null,
): ParseResult {
  const code = String(codeRaw || "").toUpperCase().replace(/\s+/g, "");
  if (!code) return emptyResult("dries", code, "Ref番号を入力してください（例: 252-010224-4020）");
  const r = baseResult("dries", code, "partial");
  const m = code.match(/^(?:([A-Z]{2,3})-?)?(1[5-9]|2[0-9])([12])(?:-|\d{6}|$)/);
  if (!m) {
    r.line = "Dries Van Noten";
    r.confidence = "low";
    r.alerts.push({ level: "warn", text: "国内流通形式・短縮形として受け付けていますが、この品番にシーズンは含まれていません（73-02-… / 80908等の数字から年を読む規則は確認できていません）。内タグのRef番号（252-010224-4020 / DVN-252-…形式）を確認してください。" });
    r.checkpoints = ["内タグのRef番号と紙タグの一致", "本人期（〜2024年）かどうかで相場評価が変わります"];
    return finishPrice(r, currentPrice);
  }
  const yy = parseInt(m[2], 10);
  const year = 2000 + yy; // Ref 15-29 = 2015-2029 (271=2027SS; 1927 misread fixed 2026-12-25)
  r.line = "Dries Van Noten";
  r.season = `${year}${m[3] === "1" ? "SS" : "AW"}`;
  if (m[1]) r.alerts.push({ level: "info", text: `英字接頭辞「${m[1]}」（バッグ・小物系等）は解釈せず、直後の3桁を季節コードとして読んでいます。` });
  r.confidence = year >= 2010 ? "medium" : "low";
  if (year < 2010) {
    r.alerts.push({
      level: "warn",
      text: `この読み方は2010年代以降のRefで確認されたものです。${year}年への適用は資料が薄いため、柄・素材・タグ形状と照合してください。`,
    });
  }
  if (year >= 2025) {
    r.alerts.push({
      level: "info",
      text: "ドリス本人は2024年6月（2025SSメンズ）で退任しています。それ以降は新体制のコレクションです。",
    });
  }
  r.checkpoints = [
    "内タグのRef番号と紙タグの一致",
    "プリント・刺繍の裏側の仕上がり",
    "本人期（〜2024年）かどうかで相場評価が変わります",
  ];
  return finishPrice(r, currentPrice);
}

/* NUMBER (N)INE: 品番先頭 F/S+年2桁（F04=2004AW等）＋タグ色で宮下期判定。 */
export function parseNumberNine(
  codeRaw: string,
  extraRaw?: string,
  currentPrice?: number | null,
): ParseResult {
  const code = String(codeRaw || "").toUpperCase().replace(/\s+/g, "");
  const extra = String(extraRaw || "");
  if (!code && !extra) {
    return emptyResult("numbernine", code, "品番（例: F04-NJ003）かタグの種類を入力してください");
  }
  const r = baseResult("numbernine", code || extra, "partial");
  r.line = "NUMBER (N)INE";
  const m = code.match(/^([FS])(\d{2})-/);
  if (m) {
    const year = 2000 + parseInt(m[2], 10);
    r.season = `${year}${m[1] === "S" ? "SS" : "AW"}`;
    if (N9_SEASONS[r.season]) r.season += `（${N9_SEASONS[r.season]}）`;
    r.confidence = "medium";
    if (year > 2009) {
      r.alerts.push({
        level: "info",
        text: "宮下貴裕氏は2009-10AWで離脱しています。それ以降は別体制のNUMBER (N)INEです。",
      });
    }
  }
  let tagEra: string | null = null;
  if (/青タグ/.test(extra)) tagEra = "青タグ（1996〜1999年頃・宮下期）";
  else if (/銀タグ|シルバー/.test(extra)) tagEra = "銀タグ（1999〜2003年頃・宮下期）";
  else if (/黒タグ.*名前|名前.*黒タグ|MIYASHITA/.test(extra.toUpperCase()))
    tagEra = "名前入り黒タグ（2003〜2009年頃・宮下期）";
  else if (/黒タグ/.test(extra)) tagEra = "ブランド名のみ黒タグ（2009年以降・宮下期ではない）";
  if (tagEra) {
    r.alerts.push({
      level: "info",
      text: `タグ判定: ${tagEra}。境界年は推定で、アイテムにより例外があります。`,
    });
    if (!r.season) {
      r.season = tagEra;
      r.confidence = "low";
    }
  }
  if (!m && !tagEra) {
    r.alerts.push({
      level: "warn",
      text: "品番先頭が「F04」「S04」形式でないためシーズン特定はできません。補助欄にタグの種類（青タグ/銀タグ/黒タグ等）を入れると宮下期かどうか判定できます。",
    });
  }
  r.checkpoints = [
    "タグに「Takahiro Miyashita」の名前があるか（宮下期の目安）",
    "シーズン名（カート期/GIVE期等）とデザイン・品番の整合",
    "サイズは数字表記で年代によりフィットが大きく異なるため実寸確認",
  ];
  return finishPrice(r, currentPrice);
}

/* Helmut Lang: 「PRODUCED IN YYYY」等の製造年表記と
 * 本人期（〜2005年1月退任）/再始動（2007年〜）の境界で判定する部分対応。 */
export function parseHelmut(
  codeRaw: string,
  extraRaw?: string,
  currentPrice?: number | null,
): ParseResult {
  const input = `${String(codeRaw || "")} ${String(extraRaw || "")}`.toUpperCase();
  if (!input.trim()) {
    return emptyResult("helmut", "", "タグ表記を入力してください（例: PRODUCED IN 1998 / 06/1998）");
  }
  const r = baseResult("helmut", String(codeRaw || "").trim(), "partial");
  r.line = "HELMUT LANG";
  // 745 HL 0001 2002 9 のHL品番中の4桁は製造年ではない（1998年本人期の実例）。
  const m =
    input.match(/PRODUCED\s*(?:IN\s*)?(\d{4})/) ||
    input.match(/\b(\d{2})\/(\d{4})\b/) ||
    input.match(/^\s*(19\d{2}|20\d{2})\s*$/);
  if (/HELMUT LANG JEANS/.test(input)) r.line = "HELMUT LANG JEANS（デニムライン）";
  if (/\bGIBO\b/.test(input)) r.alerts.push({ level: "info", text: "GIBOはメインラインのイタリア工場表記です。" });
  if (/\bGTR\b|GRUPPO TESSILE/.test(input)) r.alerts.push({ level: "info", text: "GTR（Gruppo Tessile Riunito）はジーンズ系のイタリア工場表記です。" });
  if (m) {
    const year = parseInt(m[m.length - 1], 10);
    const month = m.length === 3 && m[1] && parseInt(m[1], 10) >= 1 && parseInt(m[1], 10) <= 12 ? parseInt(m[1], 10) : null;
    r.season = month ? `${year}年${month}月製造（MM/YYYY表記）` : `${year}年製造（PRODUCED IN表記）`;
    r.confidence = "medium";
    if (year <= 2005) {
      r.alerts.push({
        level: "info",
        text: "本人期（ヘルムート・ラング在籍は2005年1月まで）の製造年です。ただし製造年≠コレクション年で、翌シーズン品の場合があります。",
      });
    } else if (year >= 2007) {
      r.alerts.push({
        level: "warn",
        text: "2007年以降は再始動後の別体制です。本人期アーカイブとして出品されていないか確認してください。",
      });
    } else {
      r.alerts.push({
        level: "warn",
        text: "2005〜2006年は退任・休止の移行期です。タグ実物の確認が必要です。",
      });
    }
  } else {
    r.alerts.push({
      level: "warn",
      text: "製造年表記が読み取れませんでした。HL品番中の4桁数字（例: 745 HL 0001 2002 9 の「2002」）は製造年ではないため読みません。タグの「PRODUCED IN ○○○○」や「MM/YYYY」を入力してください。",
    });
  }
  if (/MADE IN CHINA|中国製/.test(input)) {
    r.alerts.push({
      level: "warn",
      text: "本人期はイタリア／オーストリア製が中心とされます。中国製で90年代アーカイブを謳う場合は要注意です。",
    });
  }
  if (/RE-EDITION|REEDITION|復刻/.test(input)) {
    r.alerts.push({
      level: "warn",
      text: "Re-Edition（2017年以降の復刻）は本人期の実物ではありません。",
    });
  }
  r.checkpoints = [
    "白地に黒サンセリフのラベル字体と原産国表記",
    "GIBO（メイン）/ GTR（ジーンズ）等のイタリア工場タグ",
    "ラベルの白/黒は服の色に合わせたもので年代判定には使えません",
  ];
  return finishPrice(r, currentPrice);
}

/* sacai: STYLE番号先頭2桁=年（24-03339M=2024年）。季節は番号だけでは
 * 特定できないため部分対応。末尾Mはメンズと推定（未確認）。 */
export function parseSacai(
  codeRaw: string,
  _extraRaw?: string,
  currentPrice?: number | null,
): ParseResult {
  const code = String(codeRaw || "").toUpperCase().replace(/\s+/g, "");
  if (!code) return emptyResult("sacai", code, "STYLE番号を入力してください（例: 24-03339M）");
  const r = baseResult("sacai", code, "partial");
  const m = code.match(/^(\d{2})-(\d{4,5})([A-Z])?(?:-?\d{3})?$/) || code.match(/^(\d{2})(\d{5})([A-Z])?$/);
  if (!m) {
    if (/^SC[WM]-?\d{3,4}$/.test(code)) {
      r.line = "sacai" + (code[2] === "M" ? " メンズ（SCM形式・推定）" : " ウィメンズ（SCW形式・推定）");
      r.alerts.push({ level: "warn", text: "SCW/SCM形式（例: SCW-070）は受け付けていますが、この形式からシーズン・年代は読めません。STYLE番号（例: 24-03339M）や下げ札のシーズン表記を確認してください。" });
      r.checkpoints = ["下げ札のSTYLE番号・シーズン表記", "ドッキング部分のステッチ・リブの状態"];
      return finishPrice(r, currentPrice);
    }
    r.ok = false;
    r.error = "STYLE番号の形式が読み取れませんでした（例: 24-03339M / 26-08349 / SCW-070）";
    return r;
  }
  const year = 2000 + parseInt(m[1], 10);
  r.line = "sacai" + (m[3] === "M" ? " メンズ（末尾Mからの推定）" : "（末尾Mなし・ウィメンズ寄りの可能性、未検証）");
  if (m[3] && m[3] !== 'M') r.alerts.push({ level: 'info', text: '末尾英字「' + m[3] + '」の意味は未解釈です（S付き等の実例があります）。' });
  r.season = `${year}年（季節はSTYLE番号だけでは特定不可）`;
  r.seasonCandidates = [(year - 1) + 'AW', year + '年'];
  r.confidence = "medium";
  r.alerts.push({ level: 'warn', text: 'STYLE番号の年と発売シーズンがずれる実例があります（23-03147M=2022AW表記、26-03956M=2025AW表記）。前年AWも候補として併記しています: ' + r.seasonCandidates.join(' / ') + '。' });
  if (year < 1999) {
    r.alerts.push({
      level: "warn",
      text: "sacaiは1999年設立です。それ以前の年になる場合は読み違いの可能性があります。",
    });
  }
  r.checkpoints = [
    "公式商品ページのSTYLE番号・商品名・色との照合",
    "ドッキング部分のステッチ・リブの状態",
    "コラボ品（Nike / WTAPS等）・レザー品は相場レンジを大きく超える実例があります（レザージャケット買取50万円例）。価格判定は横断検索を優先してください",
  ];
  return finishPrice(r, currentPrice);
}

/* ============ 2026-12-17 ブランド拡張（第2弾） ============
 * いずれも公式公開の仕様ではなく、買取店ガイド・鑑定二次資料・
 * シーズン明記のある出品例の照合に基づく。出典と不確実性は SOURCES.md。
 * 確度・警告を必ず併記し、真贋保証はしない。 */

const STREET_CATEGORIES: Record<string, string> = {
  JKM: 'ジャケット', SHM: 'シャツ／トップス系', PTM: 'パンツ', KNM: 'ニット',
  TSM: 'Tシャツ', STM: '半袖Tシャツ', CSM: 'スウェット／カットソー系', ACM: 'アクセサリー', AC: 'アクセサリー',
  LT: 'ロングスリーブTシャツ', SS: 'ショートスリーブ',
    CG: 'バッグ／小物系（推定）', ST: 'ショートスリーブTシャツ', HT: '帽子／キャップ系（推定）'
};
/* WTAPS / NEIGHBORHOOD: 先頭2桁=年、3桁目=シーズン(1=SS/2=AW)。
 * WTAPSは買取店ガイド明記、NEIGHBORHOODは同一形式の出品例照合（推論）。
 * 中間2文字（素材系と推測）は未検証のため読まない。コラボは相手側品番。 */
function parseStreetYY(brand: BrandId, label: string, suffix: string, codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
  if (!code) return emptyResult(brand, code, '品番を入力してください（例: ' + (brand === 'wtaps' ? '212TQDT-JKM01' : '172SZNH-JKM06') + '）');
  let r = baseResult(brand, code, 'full');
  let m = code.match(new RegExp('^(\\d{2})([12])[A-Z]{2}' + suffix + '-([A-Z]{2,3})\\d'));
  let collab = false;
  if (!m) {
    // コラボ品フォールバック: 中間コードが相手方に置き換わる／年+シーズンが中間に来る形式
    m = code.match(/^(\d{2})([12])[A-Z]+-([A-Z]{2,3})\d/) || (brand === 'wtaps' ? code.match(/^(\d{2})([12])\d{4}[A-Z]-([A-Z]{2,3})\d/) : null) || (brand === 'neighborhood' ? code.match(/^(\d{2})([12])[A-Z0-9]+-([A-Z]{2,3})\d/) : null)
      || code.match(new RegExp('-(\\d{2})([12])-(?:NH|DT)-([A-Z]{2,3})-?\\d'));
    collab = !!m;
  }
  if (!m) {
    if (/^(SM-HR\d|C\d-|M9\d\d|VN\d|\d{2}-\d{4}[A-Z]$)/.test(code)) {
      r.line = label + ' コラボ品番の可能性（推定）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: 'コラボ相手側の品番形式（SM-HR3-0000-C73=SAINT MICHAEL系、C8-Z411=Champion系、M990WT6=New Balance系、VN000MYGCJI=Vans系、25-0931S=sacai系等の実例）として受け付けていますが、この品番にシーズンは含まれていません。' + label + '側の品番（年+シーズン形式）や紙タグのシーズン表記を確認してください。' });
      r.checkpoints = ['コラボタグ・相手ブランド側の表記と合わせて確認してください'];
      return finishPrice(r, currentPrice);
    }
    r.ok = false;
    r.error = '品番の形式が既知の体系に当てはまりませんでした。コラボ品は相手ブランドの品番（例: adidas GY4157）で年が読めない場合があります。旧形式（年数字なし）も対象外です。';
    return r;
  }
  let year = 2000 + parseInt(m[1], 10);
  r.line = label;
  r.item = STREET_CATEGORIES[m[3]] || ('カテゴリコード「' + m[3] + '」（未特定）');
  r.season = year + (m[2] === '1' ? 'SS' : 'AW');
  r.confidence = (year >= 2009 && year <= 2027) ? 'high' : 'low';
  if (collab) {
    if (r.confidence === 'high') r.confidence = 'medium';
    if (brand === 'wtaps') {
      const nextSeason = m[2] === '2' ? (year + 1) + 'SS' : year + 'AW';
      r.seasonCandidates = [r.season as string, nextSeason];
      r.alerts.push({ level: 'warn', text: 'コラボ品は発売が翌シーズンにずれる実例があります（252系・262系が2026SS表記）。候補: ' + r.seasonCandidates.join(' / ') + '。2628378D-CSM02S等の数字中間形式もこの変則として受け付けています。' });
    }
    r.alerts.push({ level: 'warn', text: 'コラボ品の可能性（中間コードが通常形式と異なる、または相手ブランド側の品番形式）として判定しています。先頭／中間の年+シーズンのみを根拠に確度を下げています。' });
  }
  if (r.confidence === 'low') r.alerts.push({ level: 'warn', text: '確認できた適用範囲は2009〜2027年です。' + year + '年は範囲外のため読み違いの可能性があります。' });
  if (brand === 'neighborhood') r.alerts.push({ level: 'info', text: 'NEIGHBORHOODは明文化された読み方ガイドがなく、WTAPSと同一形式の出品例照合による判定です。復刻モデルは復刻年の品番になります。' });
  const middle = code.match(/^\d{2}[12]([A-Z]{2})(?:DT|NH|DS)-/);
  if (middle && middle[1] !== 'TQ' && middle[1] !== 'SZ') r.alerts.push({ level: 'info', text: '中間2文字「' + middle[1] + '」は素材系コード（未解読）とみられ、GW/WV/CW/AT等の実例でも先頭3桁の年+シーズンの読み方は同じです。通常形式として判定しています。' });
  r.checkpoints = ['中間2文字は素材系コードと推測されますが未検証のため判定に使っていません', 'コラボ品は相手側品番・コラボタグの有無で相場が大きく変わります', 'シーズン明記の出品と比較する際は品番優先で照合してください'];
  return finishPrice(r, currentPrice);
}
export function parseWtaps(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult { return parseStreetYY('wtaps', 'WTAPS', 'DT', codeRaw, extraRaw, currentPrice); }
export function parseNeighborhood(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult { return parseStreetYY('neighborhood', 'NEIGHBORHOOD', 'NH', codeRaw, extraRaw, currentPrice); }
export function parseDescendant(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult { return parseStreetYY('descendant', 'DESCENDANT', 'DS', codeRaw, extraRaw, currentPrice); }

/* kolor: 先頭2桁=年、3文字目 S=SS/W=AW、4-5文字目=ライン（CM/CL/BM）。
 * 公式ストア含む多数例で一致（推論だが例外なし）。初期形式は未確認。 */
const KOLOR_LINES: Record<string, string> = { CM: 'kolor メンズ', CL: 'kolor レディース', BM: 'kolor BEACON メンズ', BL: 'kolor BEACON レディース（推定）', PL: 'kolor PLライン（意味未検証）' };
const KOLOR_CATEGORIES: Record<string, string> = { C: 'コート', J: 'ジャケット', G: 'ブルゾン', P: 'パンツ', B: 'シャツ', T: 'トップス／カットソー', N: 'ニット', S: 'スカート', A: 'シューズ・小物', V: 'ベスト' };
export function parseKolor(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
  if (!code) return emptyResult('kolor', code, '品番を入力してください（例: 21SCM-C06108）');
  let r = baseResult('kolor', code, 'full');
  let m = code.match(/^(\d{2})([SW])(CM|CL|BM|BL|PL)-?([A-Z]{1,2})\d/);
  if (!m) {
    r.ok = false;
    r.error = '品番の形式が読み取れませんでした（例: 21SCM-C06108 / 25WCM-J04107）。adidasコラボ等は相手側品番で読めません。';
    return r;
  }
  let year = 2000 + parseInt(m[1], 10);
  r.line = KOLOR_LINES[m[3]];
  r.item = KOLOR_CATEGORIES[m[4]] || KOLOR_CATEGORIES[m[4][0]] || ('カテゴリ文字「' + m[4] + '」（未特定）');
  r.season = year + (m[2] === 'S' ? 'SS' : 'AW');
  r.confidence = (year >= 2015 && year <= 2027) ? 'high' : 'medium';
  if (m[3] === 'PL') r.alerts.push({ level: 'warn', text: 'PLライン（例: 18WPL-C07107S）は実在が確認できていますが、ラインの意味は未検証です。年+シーズンの読み方は他ラインと同型として判定しています。' });
  if (year < 2015) r.alerts.push({ level: 'warn', text: '実例で確認できたのは2015年以降の形式です。創業初期（2005SS〜）の形式は未確認のため、古い個体はタグ実物と照合してください。' });
  if (/S$/.test(code)) r.alerts.push({ level: 'info', text: '末尾Sは通常品にも付く実例があり（例: 24WCM-C09121S）、サンプル品と断定できません。' });
  r.checkpoints = ['末尾の「-76」等はカラーコードです', 'サンプル品番（-SAMPLE等）は通常流通品と扱いが異なります。末尾Sだけではサンプルと断定できません', '新しいシーズンほど相場が付きやすい傾向が買取実績で指摘されています'];
  return finishPrice(r, currentPrice);
}

/* visvim: 13桁数字。1-2桁=ライン(01通常/02 I.C.T./03 WMV)、3-4桁=年、
 * 5桁目 1=SS/2=AW（通常ラインで一貫）。9/3/4は意味未確定で季節は読まない。 */
const VISVIM_LINES: Record<string, string> = { '01': 'visvim', '02': 'visvim I.C.T.', '03': 'WMV（visvim レディース）' };
export function parseVisvim(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').replace(/[\s-]/g, '');
  if (!code) return emptyResult('visvim', code, '13桁の品番を入力してください（例: 0121105005024）');
  let r = baseResult('visvim', code, 'partial');
  const droppedZero = /^[123]\d{11}$/.test(code); if (droppedZero) code = '0' + code; let m = code.match(/^(01|02|03)(\d{2})(\d)\d{8}$/);
  if (!m) {
    r.ok = false;
    r.error = '品番の形式が読み取れませんでした（13桁数字、例: 0121105005024）。2010年以前の初期形式は未確認です。';
    return r;
  }
  let year = 2000 + parseInt(m[2], 10);
  r.line = VISVIM_LINES[m[1]];
  const visCat = code.slice(4, 6);
  const VISVIM_CATEGORIES: Record<string, string> = { '10': 'アパレル系（推定・未検証）', '20': 'シューズ系（推定・未検証）', '40': '限定系（推定・未検証）' };
  if (VISVIM_CATEGORIES[visCat]) r.item = VISVIM_CATEGORIES[visCat];
    if (droppedZero) r.alerts.push({ level: 'warn', text: '12桁のため先頭の「0」が落ちた表記として13桁に補って判定しています（推定）。タグ実物の桁数を確認してください。' });
  if (m[3] === '1' || m[3] === '2') {
    r.season = year + (m[3] === '1' ? 'SS' : 'AW');
    r.confidence = 'medium';
    const idx = seasonIndex(year, m[3] === '1' ? 'SS' : 'AW');
    r.seasonCandidates = [idx - 1, idx, idx + 1].map(function (i) { return Math.floor(i / 2) + (i % 2 ? 'AW' : 'SS'); });
    r.alerts.push({ level: 'warn', text: '5桁目の季節数字は実例で±1シーズンずれる場合があります（0124205010017は2024SS読みだが2024AW掲載）。候補: ' + r.seasonCandidates.join(' / ') + '。定番モデルの再発・継続販売でもずれます。' });
    if (visCat === '20') { r.confidence = 'low'; r.alerts.push({ level: 'warn', text: 'シューズ系（5〜6桁目20）とみられる個体は5桁目の季節読みが崩れる反例があります（0125201001002は5桁目2でも2025SS、0125405010004は5桁目4で2025SS）。確度を下げています。' }); }
  } else {
    r.season = year + '年（季節区分「' + m[3] + '」は意味未確定のため季節は特定不可）';
    r.confidence = 'low';
    r.seasonCandidates = [(year - 1) + 'AW', year + 'SS', year + 'AW', (year + 1) + 'SS'];
    r.alerts.push({ level: 'warn', text: '5桁目「9」はI.C.T.等でSS/AW両方に現れ、「3」「4」も意味が確定していません（0122105011014は2022年読みだが2023AW掲載の実例あり）。年も含め推定として扱ってください。候補: ' + r.seasonCandidates.join(' / ') + '。' });
  }
  if (year < 2012 || year > 2026) r.alerts.push({ level: 'warn', text: '確認できた適用範囲は2012〜2026年です。範囲外は読み違いの可能性があります。' });
  r.checkpoints = ['定番モデル（THORSON / FBT等）は毎季再発され、品番が違えば別シーズンとして相場が分かれます', 'I.C.T. / F.I.L.限定は通常ラインより高相場になりやすいとされます', '5〜6桁目の区分推定（10アパレル/20シューズ/40限定）は未検証です'];
  return finishPrice(r, currentPrice);
}

/* Stone Island: ART番号先頭2桁=シーズン（偶数SS/奇数AW、60=2014SS基準、
 * 複数資料で一致）、3-4桁=ライン、5桁目=カテゴリ目安。
 * 10始まり=継続品（シーズンなし）、2025〜新形式（K1S等、年文字は推定）。
 * 1994年以前は資料間で揺れるため確度を下げる。 */
const STONE_LINES: Record<string, string> = { '15': 'Stone Island メインライン', '19': 'Stone Island Shadow Project', '16': 'Stone Island Junior', '14': 'Stone Island Denims' };
const STONE_CATEGORIES: Record<string, string> = { '0': 'レザー', '1': 'シャツ', '2': 'Tシャツ／ポロ', '3': 'パンツ', '4': 'ジャケット／アウター', '5': 'ニット', '6': 'スウェット', '7': 'ロングコート', 'A': 'ジャケット', 'M': 'ジャケット', 'G': 'ジレ', 'L': 'ショーツ', 'S': 'シューズ', 'Q': 'スウェット／フーディー系（要確認）' };
export function parseStoneIsland(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
  if (!code) return emptyResult('stoneisland', code, 'ART番号を入力してください（例: 791563051 / 601540223）');
  let r = baseResult('stoneisland', code, 'full');
  let m: RegExpMatchArray | null;
  if ((m = code.match(/^([A-Z])([12])S(\d{2})/))) {
    let y2025 = 2025 + (m[1].charCodeAt(0) - 75); // K=2025 とされる（推定）
    r.line = STONE_LINES[m[3]] || ('ラインコード「' + m[3] + '」（未特定）');
    r.season = y2025 + (m[2] === '1' ? 'SS' : 'AW') + '（2025年〜の新形式・推定）';
    r.confidence = 'medium';
    r.alerts.push({ level: 'warn', text: '2025年以降の新形式（K1S=2025SS / K2S=2025AW / L1S=2026SSの実例確認済み）ですが、年文字の対応は推定段階です。紙タグのシーズン表記と照合してください。' });
  } else if (/^\d4100\d{3}(S\d+)?$/.test(code)) {
    r.line = 'Stone Island（2025年〜新形式・推定）';
    r.season = '2025SS以降の新形式（推定・シーズンは断定不可）';
    r.seasonCandidates = ['2025SS', '2025AW', '2026SS', '2026AW'];
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: '54100019 S0019等の形式は2025年以降の新形式（4100xxx）の連結表記とみられます（実測1件・2026AW表記）。単体では年・SS/AWを断定できません。旧ART解釈は誤りです。紙タグのシーズン表記と照合してください。' });
  } else if (/^40\d{3}$/.test(code)) {
    r.line = 'Stone Island（ART番号の後半のみ・推定）';
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: '40xxxの5桁はART番号の後半のみとみられ（40823は781540823、40623は791540623の末尾）、この品番にシーズンは含まれていません。先頭のシーズン連番（79=2023AW、81=2024AW等）を含む9桁全体を入力してください。2004SS等と読むのは誤りです。' });
  } else if (/^[23567][12]000\d{2}$/.test(code)) {
    // 新数値形式 x1000xx（3100015/6100017/2100001/5100045/7100007/2200010等）。実測FW25〜FW26。
    // 旧ART読み（1994AW/1999AW/2009AW/2014AW等）は誤判定。下限＋候補のみ・低確度。4100xxxは下の分岐。
    r.line = 'Stone Island（2025年〜新数値形式）';
    r.season = '2025AW以降の新形式（推定・シーズンは断定不可）';
    r.seasonCandidates = ['2025AW', '2026SS', '2026AW'];
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: 'x1000xx形式（3100015/6100017/2100001/5100045等）は2025AW以降の新形式の実測（FW25〜FW26）です。旧ART番号として1990〜2010年代と読むのは誤りです。先頭数字から年・SS/AWは読めないため下限と候補のみ示します。紙タグのシーズン表記・Certilogoと照合してください。' });
  } else if (/^4100\d{3}$/.test(code)) {
    r.line = 'Stone Island（2025年〜新形式の後半部と推定）';
    r.season = '2025SS以降の新形式（推定・シーズンは断定不可）';
    r.seasonCandidates = ['2025SS', '2025AW', '2026SS', '2026AW'];
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: '「4100」始まり7桁は2025年以降の新形式（K1S154100038 / K2S154100011等の後半部）の省略表記と推定されます。実例分布は4100037=2025SS、4100xxx多数=2025AW、4100002=2026SSで、末尾3桁は連番のためシーズンは断定できません。旧ART番号として2004AW等と読むのは誤りです。紙タグ・Certilogoで確認してください。' });
  } else if (/^Q100\d{3}$/.test(code)) {
    r.line = 'Stone Island（2025年〜新形式Q接頭・推定）';
    r.season = '2025AW以降の新形式（推定・シーズンは断定不可）';
    r.seasonCandidates = ['2025AW', '2026SS', '2026AW'];
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: 'Q1000xx形式は2025AW〜2026AW表記の実測（Q100027/Q100010=2025AW、Q100019/Q100045=2026AW）です。一般規則は未確認のため下限と候補のみ示し、年・SS/AWは断定しません。紙タグのシーズン表記と照合してください。' });
  } else if (/^Q\d{6}$/.test(code)) {
    r.line = 'Stone Island（Q形式・未解釈）';
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: 'Q接頭形式は実在が確認されていますが、Q1000xx以外の一般規則は未確認のため年・シーズンは断定しません。紙タグ・Certilogoで確認してください。' });
  } else if (/^MO\d{4}[A-Z]\d{4}$/.test(code)) {
    const inner = parseInt(code.slice(2, 4), 10);
    r.line = 'Stone Island（MO接頭辞・意味未確認）';
    r.item = STONE_CATEGORIES[code[9]] ? (STONE_CATEGORIES[code[9]] + '（目安）') : null;
    if (inner >= 20 && inner <= 81) {
      const cand = (1990 + Math.floor((inner - 12) / 2)) + (inner % 2 === 0 ? 'SS' : 'AW');
      r.seasonCandidates = [cand];
      r.season = cand + '候補（MO形式・推定）';
    }
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: 'MO接頭辞（例: MO7615B0643、2022SS掲載）の意味は未確認です。内部の数字を旧ART番号として読んだ候補を推定として提示していますが、断定はできません。' });
  } else if ((m = code.match(/^(\d{2})(\d{2})([0-9A-Z])/))) {
    let n = parseInt(m[1], 10);
    r.line = STONE_LINES[m[2]] || ('ラインコード「' + m[2] + '」（未特定）');
    r.item = STONE_CATEGORIES[m[3]] ? (STONE_CATEGORIES[m[3]] + '（5桁目からの目安）') : null;
    if (n === 10) {
      r.season = '継続品（シーズン表記なし）';
      r.confidence = 'medium';
      r.alerts.push({ level: 'info', text: '先頭「10」はシーズンをまたぐ継続・再生産品とされ、年は読めません。' });
    } else if (n >= 20 && n <= 81) {
      let year = 1990 + Math.floor((n - 12) / 2);
      r.season = year + (n % 2 === 0 ? 'SS' : 'AW');
      r.confidence = 'high';
      if (m[2] === '16') {
        if (n >= 73) r.alerts.push({ level: 'info', text: 'Junior（ライン16）のCertilogoは2020AW以降とされます。この個体はその範囲で、公式照合が可能な個体です。' });
        else r.alerts.push({ level: 'warn', text: 'Junior（ライン16）のCertilogo開始は2020AW（FW20-21）からで、メインラインの2014SSとは異なります。2020AWより前のJuniorにCertilogoがないのは正常です。' });
      } else if (year >= 2014) r.alerts.push({ level: 'info', text: '2014SS以降はCertilogo（CLGコード・QR）のセキュリティラベルが付くとされます（Juniorは2020AW以降）。公式照合が可能な個体です。' });
    } else if (n >= 12 && n < 20) {
      let y2 = 1990 + Math.floor((n - 12) / 2);
      r.season = y2 + (n % 2 === 0 ? 'SS' : 'AW') + '（推定）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '1994年以前は資料間で対応が揺れます。バッジ形状（緑縁は1999AWまでとされる）等と照合してください。' });
    } else {
      r.ok = false;
      r.error = '先頭2桁「' + m[1] + '」は既知のシーズンコード範囲（12〜81、10=継続品）にありません。2025年以降はK1S等の新形式です。';
      return r;
    }
  } else {
    r.ok = false;
    r.error = 'ART番号の形式が読み取れませんでした（例: 791563051）。内タグの「ART」番号を入力してください。';
    return r;
  }
  r.checkpoints = ['ラインコードとバッジ（メイン=緑黄コンパス、Shadow Project=黒系、Ghost=同色）が一致するか', 'Certilogoラベルの有無と公式照合結果（メイン/Shadowは2014SS以降、Juniorは2020AW以降）', 'ART番号はコピー可能なため、番号一致だけでは真贋の証明になりません'];
  return finishPrice(r, currentPrice);
}

/* RAF SIMONS: タグ明記シーズン（1998AW-2009AWネックタグ、2014SS〜ケア略記）は
 * そのまま読める。品番先頭3桁（181=SS18等）は実例からの推測で候補表示のみ。 */
export function parseRafSimons(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
  let extra = String(extraRaw || '').toUpperCase();
  if (!code && !extra) return emptyResult('rafsimons', code, '品番（例: 181-220-15010-00030）かタグのシーズン表記（例: SS18）を入力してください');
  let r = baseResult('rafsimons', code || extra, 'partial');
  r.line = 'RAF SIMONS';
  if (/RAF BY RAF/.test(extra)) r.line = 'Raf by Raf Simons（ディフュージョン、2005〜2011年）';
  else if (/1995/.test(extra)) r.line = 'Raf Simons 1995（ディフュージョン、2011年〜）';
  let plain = (code + ' ' + extra).match(/\b(SS|AW|FW)\s?(\d{2}|\d{4})\b/);
  let m = code.match(/^(\d{2})([12])(?:[-.]|[A-Z])/); // 222 W450 / 231 M166等の空白・英字区切りも受付
  if (plain) {
    let yy = plain[2].length === 4 ? parseInt(plain[2], 10) : 2000 + parseInt(plain[2], 10);
    r.season = yy + (plain[1] === 'SS' ? 'SS' : 'AW') + '（タグ明記）';
    r.confidence = 'high';
  } else if (m) {
    let y = 2000 + parseInt(m[1], 10);
    r.seasonCandidates = [y + (m[2] === '1' ? 'SS' : 'AW')];
    r.season = r.seasonCandidates[0] + '（品番先頭3桁からの候補・未検証）';
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: '品番先頭3桁=年+シーズン（1=SS/2=AW）は実例の並びからの推測で、明文化した出典を確認できていません。ケアタグの略記（SS18等）と必ず照合してください。' });
  } else {
    r.alerts.push({ level: 'warn', text: 'この形式の品番にシーズンは含まれていません（25008-09913=2020AW表記、709-10011=2017AW表記のように先頭数字が年+季節にならない別体系があります）。ケアタグの略記（SS18等）やネックタグのシーズン表記を入力してください。1995AW〜1998年はネックタグに年・シーズンなし、2010AW〜2014SSは判定困難な時期で（ケアラベル略記はSS2014から）、ランウェイ照合が必要です。' });
  }
  if (/ARCHIVE/.test(extra)) r.alerts.push({ level: 'warn', text: 'ケアタグに「Archive」表記がある場合は2020年12月のArchive Redux再発で、オリジナルではありません。' });
  r.alerts.push({ level: 'info', text: '本人レーベルは1995AW〜2023SSで終了しています。それ以降の「新品」表記は要注意です。' });
  r.checkpoints = ['ネックタグの書体・シーズン表記の有無が年代区分と整合するか', '「Archive」表記の有無（再発かオリジナルかで相場が大きく変わります）', 'ディフュージョン（Raf by / 1995）をメインラインとして出品していないか'];
  return finishPrice(r, currentPrice);
}

/* Ann Demeulemeester: 記事番号ルールはコレクター単一系統（081=2008SS、
 * 1902=2019AW）。現行品番先頭（2510=SS2025等）も推測。候補表示のみ。 */
export function parseAnnDemeulemeester(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
  let extra = String(extraRaw || '');
  if (!code && !extra) return emptyResult('anndemeulemeester', code, '記事番号・品番を入力してください（例: 1902 / 2610-M-TR03-FA710-099）');
  let r = baseResult('anndemeulemeester', code || extra, 'partial');
  r.line = 'Ann Demeulemeester';
  let m: RegExpMatchArray | null;
  if ((m = code.match(/^(\d{2})(01|10|02|20)(?:-|[WM][A-Z]{2}\d)/)) && parseInt(m[1], 10) >= 15 && parseInt(m[1], 10) <= 27) {
    let y = 2000 + parseInt(m[1], 10);
    r.season = y + ((m[2] === '01' || m[2] === '10') ? 'SS' : 'AW');
    r.confidence = 'medium';
    r.alerts.push({ level: 'warn', text: '先頭4桁=年2桁+01/10（SS）・02/20（AW）は出品実例12件で全件一致した読み方ですが、公式公開の規則ではありません（推定）。下げ札・ラベル様式と照合してください。' });
  } else if (/^B001/.test(code)) {
    r.alerts.push({ level: 'warn', text: 'B001始まりの形式（例: B001193FA099）は受け付けていますが、年代・シーズンは読めません。下げ札・ラベル様式で確認してください。' });
  } else if ((m = code.match(/^(\d{2})0?([12])$/))) {
    const yyAnn = parseInt(m[1], 10);
    r.confidence = 'low';
    if (yyAnn >= 85) {
      r.seasonCandidates = [(1900 + yyAnn) + (m[2] === '1' ? 'SS' : 'AW')];
      r.season = r.seasonCandidates[0] + '（コレクター出典ルールによる候補）';
      r.alerts.push({ level: 'warn', text: '先頭2桁「' + m[1] + '」を2000年代と読むと未来年になるため、1900年代（' + (1900 + yyAnn) + '年）として読んでいます（例: 961=1996SS候補）。記事番号の読み方は単一系統のコレクター出典に基づきます。下げ札・ラベル様式と照合してください。' });
    } else if (yyAnn <= 27) {
      r.seasonCandidates = [(2000 + yyAnn) + (m[2] === '1' ? 'SS' : 'AW')];
      r.season = r.seasonCandidates[0] + '（コレクター出典ルールによる候補）';
      r.alerts.push({ level: 'warn', text: '記事番号の読み方は単一系統のコレクター出典に基づきます（081=2008SS、1902=2019AW等の読み方）。下げ札・ラベル様式と照合してください。' });
    } else {
      r.alerts.push({ level: 'warn', text: '先頭2桁「' + m[1] + '」は1900年代でも2000年代でもブランドの活動期間（1985年〜）と合わないため、年代は出しません。記事番号の読み違いの可能性があります。' });
    }
  } else {
    r.alerts.push({ level: 'warn', text: '記事番号の形式が既知のパターンに当てはまりませんでした。下げ札がない個体はラベル様式で年代幅を絞るしかありません。' });
  }
  if (/BLANCHE|白タグ|ホワイトタグ/.test(extra.toUpperCase())) r.alerts.push({ level: 'warn', text: '白いブランドタグはCollection Blanche（2008年開始のアーカイブ再発ライン）です。本人期に開始された再発企画のため「本人期ではない」とは言えませんが、オリジナルシーズンの個体ではありません。' });
  r.alerts.push({ level: 'info', text: '本人期は1985年〜2014SSまで。2015SS以降は後継デザイナー期です。' });
  r.checkpoints = ['下げ札の紙質（2005年頃に片面光沢→マットブラックへ変化とされる）', '白タグ（Collection Blanche）かどうか', '本人期／後継期のどちらとして出品されているか'];
  return finishPrice(r, currentPrice);
}

/* Alexander McQueen: 衣類ケアタグにライン＋製造年が平文印字
 * （UP55 2015 = ウィメンズ・メイン、2015年製造）。シーズンではなく製造年で、
 * SSコレクションは前年製造のため最大1年ずれる。バッグ・靴は年代なし。 */
export function parseMcQueen(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, ' ').trim();
  if (!code) return emptyResult('mcqueen', code, 'ケアタグ表記を入力してください（例: UP55 2015 00319）');
  let r = baseResult('mcqueen', code, 'partial');
  let m: RegExpMatchArray | null;
  let year: number | null = null;
  if ((m = code.match(/\b(UP|JP)(54|55|59|60)\s+(19\d{2}|20\d{2})\b/))) {
    r.line = ({ '54': 'Alexander McQueen メンズ・メインライン', '55': 'Alexander McQueen ウィメンズ・メインライン', '59': 'McQ ウィメンズ（ディフュージョン）', '60': 'McQ メンズ（ディフュージョン）' } as Record<string, string>)[m[2]];
    year = parseInt(m[3], 10);
    if (m[1] === 'JP' && m[2] === '60') r.alerts.push({ level: 'warn', text: 'JP60はUP60（McQメンズ）に対応する可能性として受け付けていますが、実例確認は未検証です。' });
  } else if ((m = code.match(/C-(?:JP(54|55|59|60)|WRTW|MRTW)-(19\d{2}|20\d{2})/))) {
    r.line = /WRTW/.test(code) ? 'Alexander McQueen ウィメンズ' : (/MRTW/.test(code) ? 'Alexander McQueen メンズ' : 'Alexander McQueen（ラインコード' + m[1] + '）');
    year = parseInt(m[2], 10);
  } else if (/^\d{6}(\s?[A-Z0-9]{4,5})?$/.test(code) || /^\d{10}[A-Z]\d{0,4}$/.test(code) || /^\d{6}-[A-Z0-9]{4,5}-\d{3,4}$/.test(code) || /^\d{6}\s\d[A-Z]{4}\d{3,4}$/.test(code) || /^\d{6}[A-Z0-9]{5,8}$/.test(code)) {
    r.line = 'Alexander McQueen';
    r.confidence = 'low';
    if (!serialYearCandidates(r, code, [[60, 64, [2019, 2022]], [66, 69, [2021, 2022, 2023]], [70, 76, [2023]], [79, 80, [2024]], [86, 87, [2026]]], 'Alexander McQueen')) {
      r.alerts.push({ level: 'warn', text: '製品品番形式（例: 641894 Q1ARM / 758771WHYKJ）として受け付けていますが、この品番にシーズンは含まれていません。ケアタグの平文年（例: UP55 2015）があれば入力してください。コード一致は真贋の証明にはなりません。' });
    }
    r.checkpoints = ['McQ（59）はディフュージョンで、メインラインとして出品されていないか', 'コードは同スタイルで共有されるため、一致だけでは真贋の証明になりません', '1990年代前半の個体にはこのコード体系がなく、ラベル様式で判定します'];
    return finishPrice(r, currentPrice);
  } else {
    r.ok = false;
    r.error = 'ケアタグ表記の形式が読み取れませんでした（例: UP55 2015 00319 / C-JP54-2021-1516-1166）。バッグ・スニーカーの品番には年代が含まれません。この品番にシーズンは含まれていません。ケアタグ1行目の平文年を確認してください。';
    return r;
  }
  r.season = year! + '年製造（ケアタグ平文）';
  r.seasonCandidates = [year! + 'AW', (year! + 1) + 'SS'];
  r.confidence = 'high';
  r.alerts.push({ level: 'info', text: '印字年は製造年で、コレクション年とは最大1年ずれます（例: SS2010のドレスに2009と印字）。候補: ' + r.seasonCandidates.join(' / ') + '。' });
  if (year! <= 2010) r.alerts.push({ level: 'info', text: '本人期（1992〜2010年2月死去、最終は2010AW）の製造年です。' });
  else if (year! <= 2023) r.alerts.push({ level: 'info', text: 'Sarah Burton期（2010〜2023年）の製造年です。' });
  else r.alerts.push({ level: 'info', text: 'Seán McGirr期（2023年〜）の製造年です。' });
  r.checkpoints = ['McQ（59）はディフュージョンで、メインラインとして出品されていないか', 'コードは同スタイルで共有されるため、一致だけでは真贋の証明になりません', '1990年代前半の個体にはこのコード体系がなく、ラベル様式で判定します'];
  return finishPrice(r, currentPrice);
}

/* ケアタグ平文年（JP57 2020 01044形式等）: 製造年として表示し、
 * コレクション年とのずれを必ず警告する共通処理。 */
function applyCareYear(r: ParseResult, yearText: string): void {
  const year = parseInt(yearText, 10);
  r.season = year + '年製造（ケアタグ平文）';
  r.seasonCandidates = [year + 'AW', (year + 1) + 'SS'];
  r.confidence = 'medium';
  r.alerts.push({ level: 'warn', text: '印字年は製造年で、コレクション年とは限りません（SSコレクションは前年に製造されることが多く、候補は' + year + 'AW / ' + (year + 1) + 'SS）。この表記だけではSS/AWは特定できません。' });
}
const NO_SEASON_GUIDANCE = 'この品番にシーズンは含まれていません。ケアタグ1行目の平文年（例: JP57 2020 01044）を確認して入力してください。';

/* Balenciaga: バッグのシーズンレター（2003AW=Dから逆順、X欠番、2016SSで
 * リセットのためA〜Dは2候補）。衣類ケアの年は生産年でコレクション年と
 * ずれうる。2018年以降のレター継続は未確定。 */
const BALENCIAGA_LETTERS: Record<string, string[]> = {
  D: ['2003AW', '2016SS'], C: ['2004SS', '2016AW'], B: ['2004AW', '2017SS'], A: ['2005SS', '2017AW'],
  Z: ['2005AW', '2018SS'], Y: ['2006SS', '2018AW'], X: ['2019SS'], W: ['2006AW', '2019AW'],
  V: ['2007SS', '2020SS'], U: ['2007AW', '2020AW'], T: ['2008SS', '2021SS'], S: ['2008AW', '2021AW'],
  R: ['2009SS', '2022SS'], Q: ['2009AW', '2022AW'], P: ['2010SS'], O: ['2010AW'], N: ['2011SS'],
  M: ['2011AW'], L: ['2012SS'], K: ['2012AW'], J: ['2013SS'], I: ['2013AW'], H: ['2014SS'],
  G: ['2014AW'], F: ['2015SS'], E: ['2015AW']
};
export function parseBalenciaga(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().trim();
  let extra = String(extraRaw || '').toUpperCase().trim();
  if (!code && !extra) return emptyResult('balenciaga', code, 'バッグ内タグの品番＋シーズンレター（例: 115748 J）か、衣類ケア表記（例: UP57 2018）を入力してください');
  let r = baseResult('balenciaga', code || extra, 'partial');
  r.line = 'Balenciaga';
  let letter: string | null = null;
  let lm = (code + ' ' + extra).match(/(?:^|[\s\/])([A-Z])(?:$|[\s\/])/);
  let yearM = (code + ' ' + extra).match(/\b[A-Z]{2}\d{2}\s+(19\d{2}|20\d{2})\b/);
  if (lm && BALENCIAGA_LETTERS[lm[1]]) {
    letter = lm[1];
    r.seasonCandidates = BALENCIAGA_LETTERS[letter].slice();
    r.season = r.seasonCandidates.join(' / ') + '（シーズンレター「' + letter + '」）';
    r.confidence = (r.seasonCandidates.length === 1 && letter !== 'X') ? 'medium' : 'low';
    if (r.seasonCandidates.length > 1) r.alerts.push({ level: 'warn', text: 'シーズンレターは逆順で循環し、2017AW以降も継続したとする複数ガイドが一致します（Z=2018SS、Y=2018AW、X=2019SS、W=2019AW、V=2020SS、U=2020AW、T=2021SS、S=2021AW、R=2022SS、Q=2022AW）。そのため同じレターに旧サイクルと新サイクルの2候補があります。金具世代・革・タグ/ロゴ表記（2018SSのロゴ変更等）で絞ってください。' });
    if (letter === 'X') r.alerts.push({ level: 'warn', text: 'Xは第1サイクルでは飛ばされ、第2サイクルの2019SSで使われたとされます。単一候補ですが確度は下げています。' });
    r.alerts.push({ level: 'info', text: '2023年以降のレター対応（P/O、M/N、K/L等とする表）は裏付けが薄く未検証のため候補に入れていません。2003AW以前はレターがありません。' });
  } else if (yearM) {
    applyCareYear(r, yearM[1]);
  } else if (serialYearCandidates(r, code, [[53, 59, [2018, 2019, 2020]], [60, 64, [2019, 2020, 2021, 2022]], [65, 73, [2022, 2023]], [74, 77, [2023]], [78, 79, [2023, 2024]], [80, 82, [2024]]], 'Balenciaga')) {
    // 連番レンジ候補
  } else if (/^[A-Z]{2}\d{2}[A-Z0-9]*$/.test(code.replace(/\s/g, '')) || /^\d{6}[A-Z0-9]*$/.test(code.replace(/\s/g, ''))) {
    r.alerts.push({ level: 'warn', text: NO_SEASON_GUIDANCE + 'バッグの場合は内タグ6桁品番の横のシーズンレター（1文字）を確認してください。' });
  } else {
    r.alerts.push({ level: 'warn', text: 'シーズンレターもケア表記年も読み取れませんでした。バッグは内タグの6桁品番の横の1文字、衣類はケアラベル1行目の年を入力してください。' });
  }
  r.checkpoints = ['ネックラベル表記（2018SSのロゴ変更で「BALENCIAGA / PARIS」→「BALENCIAGA」単独）', 'デザイナー期（Ghesquière 1997〜2012 / Wang 2013〜2015 / Demna 2015〜2025）と主張年代の整合', 'レター・品番はコピー可能なため、一致だけでは真贋の証明になりません'];
  return finishPrice(r, currentPrice);
}

/* Saint Laurent: 2012年改名以降のバッグ末尾4桁=月年、衣類ケアに年平文。
 * 旧YSL期の12桁形式には日付なし。Rive Gaucheラベルは長く使われ
 * デザイナー特定には使えない。 */
export function parseSaintLaurent(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, ' ').trim();
  let extra = String(extraRaw || '');
  if (!code && !extra) return emptyResult('saintlaurent', code, 'バッグ内タグ表記（例: MAL657228 0721）か衣類ケア表記を入力してください');
  let r = baseResult('saintlaurent', code || extra, 'partial');
  r.line = 'Saint Laurent';
  let m: RegExpMatchArray | null;
  if ((m = code.match(/^[A-Z]{3}\d{6}[ .]?(\d{2})(\d{2})$/))) {
    let month = parseInt(m[1], 10), yy = parseInt(m[2], 10);
    if (month >= 1 && month <= 12 && yy >= 12) {
      r.season = (2000 + yy) + '年' + month + '月（バッグ末尾4桁=月年）';
      r.confidence = 'high';
    } else {
      r.alerts.push({ level: 'warn', text: '末尾4桁が月年の範囲（月01〜12、2012年以降）に合いません。読み違いか別形式の可能性があります。' });
    }
  } else if ((m = (code + ' ' + extra).match(/\b[A-Z]{2}\d{2}\s+(19\d{2}|20\d{2})\b/))) {
    applyCareYear(r, m[1]);
  } else if ((m = (code + ' ' + extra).match(/\b(20\d{2})\b/))) {
    r.season = m[1] + '年（ケアタグ表記年）';
    r.confidence = 'medium';
    r.alerts.push({ level: 'warn', text: '印字年は製造年で、コレクション年とは限りません。この表記だけではSS/AWは特定できません。' });
  } else if (serialYearCandidates(r, code, [[35, 37, [2021, 2022]], [46, 51, [2016, 2017, 2018, 2019]], [52, 58, [2018, 2019]], [64, 68, [2020, 2021, 2022, 2023]], [70, 71, [2022]], [75, 77, [2023]]], 'Saint Laurent')) {
    // 連番レンジ候補
  } else if (/^[A-Z0-9-]{6,}$/.test(code.replace(/\s/g, ''))) {
    r.alerts.push({ level: 'warn', text: NO_SEASON_GUIDANCE + '旧YSL期の12桁形式には日付が含まれません。' });
  } else {
    r.alerts.push({ level: 'warn', text: '月年コードも表記年も読み取れませんでした。旧YSL期の12桁形式には日付が含まれません。' });
  }
  if (/RIVE GAUCHE/i.test(code + extra)) r.alerts.push({ level: 'info', text: '「Rive Gauche」ラベルは創業者期からPilati期まで長く使われたため、ラベルだけではデザイナーを特定できません。' });
  r.alerts.push({ level: 'info', text: '2012年に「Yves Saint Laurent」から「Saint Laurent」へ改名（Slimane期）。YSLモノグラムは改名後も存続するため境界にはなりません。' });
  r.checkpoints = ['改名境界（2012年）と主張年代の整合', 'デザイナー期（Ford 2000〜2004 / Pilati 2004〜2012 / Slimane 2012〜2016 / Vaccarello 2016〜）', '先頭3英字の意味は非公開のため判定に使っていません'];
  return finishPrice(r, currentPrice);
}

/* CELINE: バッグはLVMH式デートコード（4桁の1・3桁目=週、2・4桁目=年。
 * 2014年半ば以前は月/年）。衣類品番に年代なし。アクサン有無が強い境界
 * （2018年9月削除）だがKors期もアクサンなしのため単純化しない。 */
export function parseCeline(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
  let extra = String(extraRaw || '');
  if (!code && !extra) return emptyResult('celine', code, 'バッグのデートコード（例: S-CU-3196）を入力してください');
  let r = baseResult('celine', code || extra, 'partial');
  r.line = 'CELINE';
  let m = code.match(/^[A-Z]-?[A-Z]{2}-?(\d)(\d)(\d)(\d)$/);
  const careYear = (String(codeRaw || '').toUpperCase() + ' ' + extra.toUpperCase()).match(/\b[A-Z]{2}\d{2}\s+(19\d{2}|20\d{2})\b/);
  if (!m && careYear) {
    applyCareYear(r, careYear[1]);
  } else if (m) {
    let weekOrMonth = parseInt(m[1] + m[3], 10);
    let year = 2000 + parseInt(m[2] + m[4], 10);
    if (weekOrMonth >= 1 && weekOrMonth <= 53) {
      if (year <= 2014 && weekOrMonth <= 12) {
        r.season = year + '年' + weekOrMonth + '月（2014年半ば以前は月/年形式）';
        r.seasonCandidates = [year + '年 第' + weekOrMonth + '週'];
      } else {
        r.season = year + '年 第' + weekOrMonth + '週（LVMH式デートコード）';
      }
      r.confidence = 'high';
    } else {
      r.alerts.push({ level: 'warn', text: '週番号が範囲（01〜53）に合いません。読み違いの可能性があります。' });
    }
  } else if (/^[A-Z0-9.]{6,}$/.test(code)) {
    r.alerts.push({ level: 'warn', text: 'この品番にシーズンは含まれていません（衣類の型番に年代コードはありません）。バッグは内側のデートコード（例: S-CU-3196）、衣類はケアタグの平文年を確認してください。2009年以前のバッグは別形式（MC97/2等）です。' });
  } else {
    r.alerts.push({ level: 'warn', text: 'デートコード形式（例: S-CU-3196）に当てはまりませんでした。2009年以前は別形式（MC97/2等）で、衣類品番には年代が含まれません。' });
  }
  if (/CÉLINE|MODELE DEPOSE/i.test(code + extra)) r.alerts.push({ level: 'info', text: 'アクサン付き「CÉLINE」＋MODELE DEPOSEケアはPhoebe Philo期（2008〜2018年）の特徴とされます。' });
  if (/CELINE PARIS/i.test(code + extra)) r.alerts.push({ level: 'info', text: 'アクサンなし「CELINE PARIS」は2018年9月以降（Slimane期〜）の特徴とされます。ただしMichael Kors期（1997〜2003年頃）もアクサンなしのため、タグ形状と合わせて判断してください。' });
  r.checkpoints = ['ネックラベルとケアラベルの世代混在（CELINE PARIS＋MODELE DEPOSE等）は強い不整合サインとされます', '先頭1英字・中間2英字（工場等とされる）は公式キーがないため判定に使っていません', 'Philo期最終コレクション生産分は境界が曖昧なため、2018年付近は断定しないでください'];
  return finishPrice(r, currentPrice);
}

/* Prada / Miu Miu: 衣類ケアラベルに年が平文（2010年代半ば〜）。
 * バッグ品番はカテゴリのみで年代は読めない。先頭英字グループの意味は未確認。 */
const PRADA_CATEGORIES: Record<string, string> = { '1B': 'ウィメンズバッグ', '1N': 'ポーチ', '1M': 'ウィメンズ財布', '2V': 'メンズバッグ', '2M': 'メンズ財布', '5B': 'Miu Miu バッグ', '5M': 'Miu Miu 財布・小物' };
function parsePradaGroup(brand: BrandId, label: string, codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, ' ').trim();
  let extra = String(extraRaw || '');
  if (!code && !extra) return emptyResult(brand, code, '衣類ケア表記（例: ACU1 2019 3443）かバッグ品番（例: 1BA863）を入力してください');
  let r = baseResult(brand, code || extra, 'partial');
  r.line = label;
  let yearM = (code + ' ' + extra).match(/\b[A-Z]{2,4}\d{0,2}\s+(19\d{2}|20\d{2})\b/);
  let catM = code.replace(/\s/g, '').match(/^([12][BNMV]|5[BM])[A-Z0-9]{3,4}$/);
  if (catM && PRADA_CATEGORIES[catM[1]]) r.item = PRADA_CATEGORIES[catM[1]] + '（品番接頭辞から）';
  const syyM = code.match(/(?:^|\s)S(\d{2})([12])(?=\s|$|\d[A-Z])/);
  const bagBlocks = code.match(/^(5[A-Z]{2}\d{3})\s?([A-Z0-9]{4})\s?(F\d{4})$/);
  if (brand === 'miumiu' && bagBlocks) r.item = 'モデル「' + bagBlocks[1] + '」/ 素材「' + bagBlocks[2] + '」/ カラー「' + bagBlocks[3] + '」（3ブロック分解・推定）';
  if (yearM) {
    applyCareYear(r, yearM[1]);
    r.alerts.push({ level: 'info', text: 'ケアラベル先頭の英字グループ（ACU1 / AMM1等）の意味は未確認のため、シーズン（SS/AW）は判定していません（例: ACU1 2021が2022AWとして流通）。' });
  } else if (syyM && parseInt(syyM[1], 10) >= 15 && parseInt(syyM[1], 10) <= 27) {
    // S212=2021AW / S222=2022AW / S221=2022SS / S232=2023AWと2023SSの両方。年候補のみ・低確度。
    const syyYear = 2000 + parseInt(syyM[1], 10);
    r.seasonCandidates = [syyYear + '年'];
    r.season = syyYear + '年候補（S' + syyM[1] + syyM[2] + '形式・推定、SS/AWは断定不可）';
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: '第2トークンSYY形式は年と概ね一致する実測があります（S212=2021AW、S222=2022AW、S221=2022SS）が、S232は2023AW（MH1870）と2023SS（MJN499）の両方に現れ、S182が2019年表記のずれ例もあります。末尾数字でSS/AWは断定せず、年候補・推定として扱ってください。ケアタグ平文年（例: ACU1 2013 4946）があればそちらが確実です。' });
  } else if (catM || /^[A-Z]{2,4}\d[A-Z0-9]*$/.test(code.replace(/\s/g, ''))) {
    r.alerts.push({ level: 'warn', text: 'この品番にシーズンは含まれていません（バッグ品番はカテゴリのみ）。衣類はケアタグ1行目の平文年（例: ACU1 2013 4946 / ACU1 2021 1200）を確認して入力してください。先頭グループ（ACU1等）単独では年は決まりません。' });
  } else {
    r.alerts.push({ level: 'warn', text: 'バッグ品番からは年代は読めません（カテゴリのみ）。衣類はケアラベル1行目の年を入力してください。' });
  }
  if (brand === 'prada') {
    r.alerts.push({ level: 'info', text: 'Linea Rossa（赤ストライプ）は1997年開始・2000年代半ば終了・2018AW復活のため、赤タブだけでは90年代オリジナルと復刻を区別できません。' });
    r.checkpoints = ['ラベル世代（90年代はコード行なし小タグ、2000年代は短いケアラベル、年入りラベルは2012年時点で実例あり）', '白タグの工場番号→国対応はコミュニティ作成の非公式情報のため判定に使っていません', 'カード類は分離・コピーが容易なため、品番一致だけでは真贋の証明になりません'];
  } else {
    r.checkpoints = ['Pradaと同一のラベルシステムです（衣類は年平文、バッグは年代なし）', '内側の小さい白タグの1〜3桁数字は工場番号で、製造年でも固有シリアルでもありません', '旧形式（英字2+4桁）は未解読のため年代判定に使っていません', '品番一致だけでは真贋の証明になりません'];
  }
  return finishPrice(r, currentPrice);
}
export function parsePrada(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult { return parsePradaGroup('prada', 'Prada', codeRaw, extraRaw, currentPrice); }
export function parseMiuMiu(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult { return parsePradaGroup('miumiu', 'Miu Miu', codeRaw, extraRaw, currentPrice); }

/* Bottega Veneta: 旧タグ（〜2010年頃）のみ年平文（EPEV行）。
 * 現行1行コードに年代なし。移行年は資料間で2010〜2012と揺れる。 */
export function parseBottega(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, ' ').trim();
  let extra = String(extraRaw || '');
  if (!code && !extra) return emptyResult('bottega', code, 'タグ表記を入力してください（例: 192931 VFFA1 1000 2007 / EPEV 2007）');
  let r = baseResult('bottega', code || extra, 'partial');
  r.line = 'Bottega Veneta';
  let yearM = (code + ' ' + extra).match(/EPEV\s+(19\d{2}|20\d{2})\b/) || (code + ' ' + extra).match(/\b[A-Z]{2}\d{2}\s+(19\d{2}|20\d{2})\b/) || code.match(/^\d{6}\s[A-Z]{4}\d\s\d{4}\s(19\d{2}|20\d{2})$/);
  if (yearM) {
    applyCareYear(r, yearM[1]);
    r.alerts.push({ level: 'info', text: '旧タグ（〜2010年頃）の年表記として読んでいます。無関係な4桁ブロック（カラー/スタイル番号）を年と誤読しないよう、EPEV行・旧タグ全体形式の場合のみ年を採用しています。' });
  } else if (serialYearCandidates(r, code, [[60, 65, [2019, 2020, 2021, 2022]], [66, 69, [2021, 2022, 2023, 2024]], [70, 74, [2022, 2023]], [75, 78, [2023, 2024]], [81, 84, [2024, 2025]]], 'Bottega Veneta')) {
    // 連番レンジ候補
  } else if (/^[A-Z]\d{8}[A-Z]$/.test(code.replace(/\s/g, '')) || /^\d{6}\s?[A-Z]{4}\d\s?\d{4}$/.test(code)) {
    r.alerts.push({ level: 'warn', text: 'この品番にシーズンは含まれていません（現行の1行コードに年代はありません）。旧タグの2行目「EPEV ○○○○」があれば入力してください。タグ世代の確認のみ可能です。' });
  } else {
    r.alerts.push({ level: 'warn', text: '年表記が読み取れませんでした。旧タグの2行目「EPEV ○○○○」があれば入力してください。2001年以前はコードタグ自体がない個体も多いとされます。' });
  }
  r.checkpoints = ['カラーコード例（1000黒、2072 Ebano等）は第三者出典で未検証のため判定に使っていません', '2022年11月以降はCertificate of Craft付き個体があります', 'タグ世代（旧2行・年入り → 2010年頃から年なし1行。移行年は資料間で揺れます）', 'ロゴレス方針のためデザイナー期（Maier 2001〜2018 / Lee 2018〜2021 / Blazy 2021〜2024）はラベルにほぼ現れません', 'EPEVの意味自体は未文書化で、年行の目印としてのみ使っています'];
  return finishPrice(r, currentPrice);
}

/* Jil Sander: 旧来の年+1/2・年+I/Eは単独ソースのため候補表示。
 * 現行ケアタグ実例（J47GC0002 J45048 / 01SP 23 / 2023 01）では、
 * J47始まりがJIL SANDER+、01SP+2桁年が春夏シーズンを示す表記として
 * 読める。未確認の秋冬コード等は推測で読まない。 */
export function parseJilSander(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, ' ').trim();
  let extra = String(extraRaw || '');
  if (!code && !extra) return emptyResult('jilsander', code, 'ケアタグ表記を入力してください（例: J47GC0002 J45048 01SP 23 / 2019E）');
  let r = baseResult('jilsander', code || extra, 'partial');
  r.line = 'Jil Sander';
  const input = (code + ' ' + extra).toUpperCase();
  const isJ47 = /\bJ0?47(?:[A-Z]{2}\d{4})?\b/.test(input);
  if (isJ47 || /JIL SANDER\s*\+/.test(input)) r.line = 'JIL SANDER+（J47）';
  const styleCode = input.match(/\b(J47[A-Z]{2}\d{4}(?:\s+J[A-Z0-9]{5})?)\b/);
  if (styleCode) {
    // 画像OCRではシーズン・製造行まで品番欄に入るため、検索用コードは型番のみに絞る
    r.code = styleCode[1];
    r.normalizedCode = styleCode[1].replace(/\s+/g, '');
    r.cacheKey = 'jilsander:' + r.normalizedCode;
  }

  const sp = input.match(/\b01\s?SP\s?(\d{2})\b/);
  const spYear = sp ? 2000 + parseInt(sp[1], 10) : null;
  if (sp && spYear !== null && spYear >= 2019 && spYear <= 2035) {
    r.season = spYear + 'SS';
    r.confidence = 'medium';
    const manufacture = input.match(/\b(20\d{2})\s+(0[1-9]|1[0-2])\b/);
    const corroboration = manufacture && parseInt(manufacture[1], 10) === spYear
      ? '同じタグの' + manufacture[1] + ' ' + manufacture[2] + '製造表記とも整合します。'
      : '';
    r.alerts.push({ level: 'info', text: 'ケアタグの「01SP ' + sp[1] + '」を' + spYear + 'SSとして読んでいます。' + corroboration + '品番だけではシーズンは決まらないため、01SP表記がある場合のみ判定しています。' });
  } else {
    let m = input.match(/\b(20\d{2})\s?([12IE])\b/);
    if (m) {
      let season = (m[2] === '1' || m[2] === 'E') ? 'SS' : 'AW';
      r.season = m[1] + season + '（単独ソースのルールによる候補・要実物照合）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '年+1/2（SS/AW）、2013年以降は年+I（冬）/E（夏）という読み方は単独ソースに基づきます。実物タグ写真での検証が済むまで候補として扱ってください。' });
    } else if (isJ47) {
      r.alerts.push({ level: 'warn', text: 'J47始まりのためJIL SANDER+として読んでいます。シーズンは品番だけでは決まらないため、ケアタグの「01SP 23」のようなシーズン表記も入力してください。' });
    } else if (/^[A-Z0-9-]{6,}$/.test(code.replace(/\s/g, ''))) {
      r.alerts.push({ level: 'warn', text: 'この品番だけではシーズンは読めません。ケアタグのシーズン表記（例: 01SP 23）やプロダクトコード（例: 2019 1）を確認して入力してください。' });
    } else {
      r.alerts.push({ level: 'warn', text: 'シーズン表記が読み取れませんでした。ケアタグの品番行と、その下のシーズン表記（例: 01SP 23）を確認してください。' });
    }
  }
  if (/\+J|プラスJ/.test(extra)) r.alerts.push({ level: 'warn', text: '+JはUniqloとのコラボ（2009〜2011年、2020AW・2021SS・2022AW復活）で、本体ラインとは価格帯が大きく異なります。' });
  if (/NAVY/i.test(extra)) r.alerts.push({ level: 'warn', text: 'JIL SANDER NAVYはディフュージョン（2011〜2019年）で、本体ラインとは価格帯が異なります。' });
  r.checkpoints = ['J47始まりの品番はJIL SANDER+の目印ですが、本体ラインとして出品されていないか確認してください', 'CA番号は3476/34767の表記食い違いがあるため、真贋の硬い判定には使わないでください（RN 104642）', 'デザイナー期はコードの年から逆算（本人〜2000/2003-04/2012-13、Raf Simons 2005〜2012、Meier夫妻 2017〜2025）', '+J / NAVY / JIL SANDER+ を本体ラインとして出品していないか', 'ラベルはミニマルなロゴで一貫し、見た目だけでは年代判定できません'];
  return finishPrice(r, currentPrice);
}

/* A.P.C.: ケアタグに ÉTÉ/HIVER+年が平文（少なくとも90年代〜2000年代の
 * 日本流通品で確認）。現行品番の解読ルールは未確認のため読まない。 */
export function parseApc(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let input = (String(codeRaw || '') + ' ' + String(extraRaw || '')).toUpperCase();
  if (!input.trim()) return emptyResult('apc', '', 'ケアタグ表記を入力してください（例: HIVER 2002 / ETE 1999）');
  let r = baseResult('apc', String(codeRaw || '').trim(), 'partial');
  r.line = 'A.P.C.';
  let m = input.match(/(ETE|ÉTÉ|HIVER)\s?(\d{2,4})\b/);
  if (m) {
    const yyApc = m[2].length === 2 ? parseInt(m[2], 10) : null;
    let year = yyApc === null ? parseInt(m[2], 10) : (yyApc <= 29 ? 2000 + yyApc : 1900 + yyApc);
    r.season = year + (m[1] === 'HIVER' ? 'AW' : 'SS') + '（ケアタグ平文' + (yyApc === null ? '' : '・2桁年の解釈は推定') + '）';
    r.confidence = yyApc === null ? 'medium' : 'low';
    if (yyApc !== null) r.alerts.push({ level: 'warn', text: '2桁年表記は世紀が曖昧なため推定です（ETE 24を1924年と断定しません）。4桁表記があればそちらを入力してください。' });
    if (year <= 1988) r.alerts.push({ level: 'info', text: '1987〜88年はブランド名なしでシーズン名のみの初期ラベルとされます。ただし30周年カプセルで復刻ラベルが使われているため注意してください。' });
  } else {
    r.alerts.push({ level: 'warn', text: 'ÉTÉ/HIVER表記が読み取れませんでした。現行品番（COGWZ-H26342等）は同コードがFW2024・FW2025・SS2026掲載にまたがる実例があり、品番だけではシーズンは決まらないため年代判定には使っていません。' });
  }
  r.checkpoints = ['ネックラベルの住所表記（RUE DE FLEURUS=旧 / RUE MADAME=現行と観察されますが切替年は未確認）', '初期ラベル（シーズン名のみ）は復刻カプセルの可能性も確認してください'];
  return finishPrice(r, currentPrice);
}

/* チェックポイント型3ブランド: 品番から年代は読めないため、ライン名・
 * タグ表記から年代幅と格付けを提示する（部分対応）。 */
function checkpointResult(brand: BrandId, label: string, codeRaw: string, extraRaw: string | undefined, currentPrice: number | null | undefined, table: [RegExp, string, string, string?][], checkpoints: string[], fallbackText: string): ParseResult {
  let input = (String(codeRaw || '') + ' ' + String(extraRaw || '')).toUpperCase();
  if (!input.trim()) return emptyResult(brand, '', 'ライン名・タグ表記を入力してください');
  let r = baseResult(brand, String(codeRaw || '').trim() || String(extraRaw || '').trim(), 'partial');
  r.line = label;
  let hit: [RegExp, string, string, string?] | null = null;
  table.forEach((t) => { if (!hit && t[0].test(input)) hit = t; });
  if (hit) {
    r.line = hit[1];
    r.season = hit[2];
    r.confidence = 'low';
    r.alerts.push({ level: 'info', text: '品番から年代は読めないブランドのため、ライン名による年代幅の目安です。' + (hit[3] || '') });
  } else {
    r.alerts.push({ level: 'warn', text: fallbackText });
  }
  r.checkpoints = checkpoints.length >= 2 ? checkpoints : checkpoints.concat(['タグ・素材表示・縫製など複数要素で総合判断してください（単一要素では真贋を断定できません）']);
  return finishPrice(r, currentPrice);
}
export function parseGaultier(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let r = checkpointResult('gaultier', 'Jean Paul Gaultier', codeRaw, extraRaw, currentPrice, [
    [/JUNIOR/, 'Junior Gaultier', '1988SS〜1994AW頃（大人向け）／2009年以降は子供服として復活', 'サイズ・プロポーションで大人用か子供用か必ず確認してください。'],
    [/JEAN'?S PAUL GAULTIER/, "Jean's Paul Gaultier", '概ね2004〜2008年頃（Gaultier Jean\'sの改名期）', '初期のGaultier Jean\'sとは区別してください。'],
    [/GAULTIER JEAN'?S|JEAN'?S|JEANS/, "Gaultier Jean's", '1992年開始（終了年未検証）', ''],
    [/\bJPG\b/, 'JPG by Gaultier', '1994年開始（Juniorの後継、終了年未検証）', ''],
    [/SOLEIL/, 'Jean Paul Gaultier Soleil', '1994年開始とされるライン', 'メインラインとは区別してください。'],
    [/GAULTIER²|GAULTIER2/, 'Gaultier²', '2014SS開始（衣類）', '2005年の同名フレグランスと混同しないでください。'],
    [/GIBO/, 'Jean Paul Gaultier pour GIBO’', '1981年以降の初期メインライン製造者表記', ''],
    [/HOMME|FEMME|MAILLE|CLASSIQUE|MATELOT/, 'Jean Paul Gaultier メインライン系', 'メインライン既製服は1976年開始〜2015SSで一旦終了、2025年にDuran Lantink就任で復活', '同じネックラベルが10年以上使われるため、ラベル単体では初期/後期を分けられません。']
  ], ['日本ケアタグの会社名（樫山株式会社=1988年9月以前／オンワード樫山=以降）と郵便番号・原産国', 'Juniorは大人用か子供用か（2009年以降は子供服）', '日本ライセンス品（〜2006年）とイタリア製輸入品の区別'], 'ライン名が読み取れませんでした。ネックラベルの表記（HOMME / JUNIOR / JPG / JEAN’S等）を入力してください。公式な日付コードはないとされます。');
  let input = (String(codeRaw || '') + ' ' + String(extraRaw || ''));
  if (/樫山株式会社/.test(input)) r.alerts.push({ level: 'info', text: '日本ケアタグ「樫山株式会社」は1988年9月の社名変更前の表記です。' });
  if (/オンワード樫山/.test(input)) r.alerts.push({ level: 'info', text: '日本ケアタグ「オンワード樫山」は1988年9月以降の表記で、日本ライセンスは2006年末までとされます。' });
  if (/〒\d{3}-\d{4}/.test(input)) r.alerts.push({ level: 'info', text: '7桁郵便番号は1998年2月以降に印刷された可能性が高い表記です（旧ラベル在庫の遅れがあり得ます）。' });
  return r;
}
export function parseWestwood(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  return checkpointResult('westwood', 'Vivienne Westwood', codeRaw, extraRaw, currentPrice, [
    [/RED\+MAN|RED \+ MAN/, 'Vivienne Westwood RED+MAN（日本限定）', '2025年3月開始（日本限定）', ''],
    [/KRONTHALER/, 'Andreas Kronthaler for Vivienne Westwood', '2016AW以降（旧Gold Labelの改称）', ''],
    [/GOLD/, 'Vivienne Westwood Gold Label', '1993AW開始の最上位ランウェイライン（2016AWに改称）', ''],
    [/ANGLOMANIA/, 'Vivienne Westwood Anglomania', '1998年頃開始のディフュージョン（本国は少なくともSS2020まで活動）', '日本統合時期（2019-20AW説）は未検証です。開始年は1997年説もあり揺れます。'],
    [/RED/, 'Vivienne Westwood RED LABEL', '1999年開始とされる既製服ライン（本国は2016年統合終了、日本はライセンス継続）', '日本流通品では「RED LABELだから2016年以前」は成立しません。'],
    [/\bMAN\b/, 'Vivienne Westwood MAN', '1996年開始のメンズ（本国は2016年統合、日本はライセンス継続）', '日本流通品では年代の下限判定に使えません。'],
    [/WORLDS END/, 'Worlds End', 'ブティック系ライン（年代幅はタグ実物で確認）', '']
  ], ['日本ケアタグ・原産国による日本ライセンス品かどうかの判定', 'ラインの格付け（Gold > RED LABEL / MAN / Anglomania）と出品価格の整合', 'オーブ・ロゴは1986年頃から使用（それ以前を謳う出品は要注意）'], 'ライン名が読み取れませんでした。ネックラベルの表記（GOLD LABEL / RED LABEL / MAN / Anglomania等）を入力してください。品番から年代を読む検証済みルールはありません。');
}
export function parseChalayan(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  return checkpointResult('chalayan', 'Chalayan', codeRaw, extraRaw, currentPrice, [
    [/CHALAYAN BY/, 'Chalayan by Hussein Chalayan', '2005SS向けに開始の二次ライン', 'メインラインではありません。'],
    [/GREY (LINE|LABEL)/, 'Chalayan Grey Line / Grey Label', '2012SS向けに開始の二次ライン', 'Grey Line / Grey Labelの両表記があります。'],
    [/HUSSEIN/, 'Hussein Chalayan', '1994年開始〜2012SS頃（ブランド名フル表記期）', 'SS2012サイクルから「Chalayan」に短縮されたとされます。'],
    [/CHALAYAN/, 'Chalayan', '2012SS頃以降（短縮表記期）〜2020年にスタジオ休止', '']
  ], ['コンセプト・ラベルの有無（特定シーズンの確定材料になる場合があります）', '日本ライセンス品は日本ケアタグを持つ可能性があるため実物確認', '年代はランウェイ照合が前提です'], 'ブランド名表記が読み取れませんでした。ネックラベルが「hussein chalayan」か「Chalayan」かを入力してください。品番の年代コードを説明する信頼できる出典はありません。');
}


/* ============ 2026-12-17 ブランド拡張（第3弾） ============
* 出典・不確実性は SOURCES.md。コード一致は真贋の証明ではない。
* コードがないこと自体が正常な年代もあるため、欠落を減点しない。 */

/* Louis Vuitton: デートコード。1990-2006は月/年、2007-2021年初頭は週/年
* （形式同一のため年で切替）。1980年代は数字先行形式。2021年3月頃〜は
* マイクロチップ化で刻印なしが正常。工場英字は国を断定しない。 */
export function parseLouisVuitton(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
let code = String(codeRaw || '').toUpperCase().replace(/[\s-]/g, '');
if (!code) return emptyResult('louisvuitton', code, 'デートコードを入力してください（例: SP0065 / SD1132）');
let r = baseResult('louisvuitton', code, 'full');
r.line = 'Louis Vuitton';
let m: RegExpMatchArray | null;
if ((m = code.match(/^R([WM])(\d{2})([12])[A-Z]{0,3}$/))) {
r.line = 'Louis Vuitton アパレル（' + (m[1] === 'W' ? 'ウィメンズ' : 'メンズ') + '・推定）';
r.season = (2000 + parseInt(m[2], 10)) + (m[3] === '1' ? 'SS' : 'AW') + '（アパレル品番からの推定）';
r.confidence = 'medium';
r.alerts.push({ level: 'warn', text: 'RW/RM形式はバッグのデートコードではなくアパレル品番です。年2桁+1=SS/2=AWは出品実測（RW242WB=2024AW、RM241Q=2024SS等23件）からの推定で、公式解読表ではありません。末尾英字は素材・カテゴリ系とみられ判定に使っていません。' });
} else if ((m = code.match(/^[A-Z]{2}(\d{2})(\d{2})$/)) && parseInt(m[1], 10) >= 80 && parseInt(m[1], 10) <= 89 && parseInt(m[2], 10) >= 1 && parseInt(m[2], 10) <= 12) {
r.season = (1900 + parseInt(m[1], 10)) + '年' + parseInt(m[2], 10) + '月製造候補（1980年代形式・推定）';
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: '1980年代形式（年2桁+月2桁）として読んだ候補・推定です。1990年以降の月/年インターリーブ形式とは読み方が異なります。' });
} else if ((m = code.match(/^[A-Z]{2}(\d)(\d)(\d)(\d)$/))) {
let a = parseInt(m[1] + m[3], 10);
let yyLv = parseInt(m[2] + m[4], 10);
let year = yyLv >= 90 ? 1900 + yyLv : 2000 + yyLv;
if (year >= 1990 && year <= 2006) {
if (a >= 1 && a <= 12) { r.season = year + '年' + a + '月製造（デートコード）'; r.confidence = 'high';}
else r.alerts.push({ level: 'alert', text: '月が範囲（01〜12）に合いません。1990〜2006年形式としては矛盾があります。'});
} else if (year >= 2007 && year <= 2021) {
if (a >= 1 && a <= 53) { r.season = year + '年 第' + a + '週製造（デートコード）'; r.confidence = 'high'; if (a === 53) r.alerts.push({ level: 'warn', text: '週番号53は資料では01〜52が通常で53は稀とされます。読み違いも確認してください。' }); }
else r.alerts.push({ level: 'alert', text: '週番号が範囲（01〜53）に合いません。2007〜2021年形式としては矛盾があります。'});
} else {
r.alerts.push({ level: 'warn', text: '年が既知のデートコード範囲（1990〜2021年）に合いません。2021年3月頃以降はマイクロチップ化で刻印がないのが正常です。'});
}
} else if ((m = code.match(/^(\d{2})(\d{1,2})[A-Z]{0,2}$/))) {
let y2 = 1900 + parseInt(m[1], 10);
let mo = parseInt(m[2], 10);
if (y2 >= 1980 && y2 <= 1989 && mo >= 1 && mo <= 12) {
r.season = y2 + '年' + mo + '月製造（1980年代形式）';
r.confidence = 'medium';
} else {
r.alerts.push({ level: 'warn', text: '1980年代形式（年2桁+月）として読み取れませんでした。1980年代初頭以前はコード自体がないのが正常です。'});
}
} else if ((m = code.match(/^[A-Z]{2}(\d{2})(\d)$/)) && parseInt(m[1], 10) >= 80 && parseInt(m[1], 10) <= 89 && parseInt(m[2], 10) >= 1 && parseInt(m[2], 10) <= 9) {
r.season = (1900 + parseInt(m[1], 10)) + '年' + parseInt(m[2], 10) + '月製造候補（1980年代形式・推定）';
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: 'VI871等の英字+3桁は1980年代形式（年2桁+月）として読んだ候補・推定です。刻印の位置・モデル年代と照合してください。' });
} else if (/^\d[A-Z]{3}\d[A-Z]$/.test(code)) {
r.line = 'Louis Vuitton アパレル（モデルコード・推定）';
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: '1ABJ5Y等のモデルコード形式として受け付けていますが、この品番にシーズンは含まれていません。RW/RM形式のアパレル品番か、ケアタグのシーズン表記を確認してください。' });
} else {
r.ok = false;
r.error = 'デートコードの形式が読み取れませんでした（例: SP0065 / SD1132 / 832 / RW242WB）。2021年以降の個体は刻印がなく、目視では判定できません。';
return r;
}
if (/202[2-9]年|202[2-9]SS|202[2-9]AW/.test(String(extraRaw || '')) && r.season) r.alerts.push({ level: 'warn', text: '2021年3月頃以降はマイクロチップ化で刻印なしが正常です。2022年以降の個体と主張しながら旧形式デートコードがある場合は要確認です。' });
r.checkpoints = ['工場英字（SP/CA等）は製造国と対応するとされますが複数国共用コードもあり、made-in刻印との一致で確認してください', 'デートコードはシリアル番号ではなく、同工場・同週の全個体で共通です', 'コードを持たないモデル・摩耗で消えた個体もあり、欠落だけで偽物とは言えません'];
return finishPrice(r, currentPrice);
}

/* Hermès: ブラインドスタンプ。英字＋枠（なし/○/□）で製造年。
* 枠なしは1945-1970と2015+（非アルファベット順）の両候補が出るため、
* 補助欄の枠指定・モデル・革で絞る。職人スタンプは解読不可。 */
const HERMES_2015: Record<string, number> = { T: 2015, X: 2016, A: 2017, C: 2018, D: 2019, Y: 2020, Z: 2021, U: 2022, B: 2023, W: 2024, K: 2025, G: 2026};
export function parseHermes(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
let extra = String(extraRaw || '');
if (!code) return emptyResult('hermes', code, '刻印の英字1文字を入力してください（例: H）');
let r = baseResult('hermes', code, 'full');
r.line = 'Hermès';
const codeFrame = code.match(/^([A-Z])[＋+](枠なし|○枠|□枠|なし|○|□)$/);
if (codeFrame) {
  code = codeFrame[1];
  if (!extra) extra = codeFrame[2];
}
const apparel = code.match(/^([2-6])([EH])\d{4}D[0-9A-Z]$/);
if (apparel) {
  const apYear = 2020 + parseInt(apparel[1], 10);
  const apSeason = apparel[2] === 'E' ? 'SS' : 'AW';
  const apOther = apparel[2] === 'E' ? 'AW' : 'SS';
  r.line = 'Hermès アパレル（推定）';
  r.seasonCandidates = [apYear + apSeason, apYear + apOther];
  r.season = apYear + apSeason + '候補（アパレル品番からの推定）';
  r.confidence = 'low';
  r.alerts.push({ level: 'warn', text: 'アパレル品番（2H0159D4=2022AW、4E2831DQ=2024SS等）の先頭数字は年の末尾、2文字目EはSS寄り・HはAW寄りという出品実測（季節が分かる20件中18件一致）からの候補・推定です。例外実例（3E2614D3=2023AW、4H2639DE=2024SS、5E0573DV=2024SS表記）があるため、候補: ' + r.seasonCandidates.join(' / ') + ' とし、断定はしません。バッグの刻印（英字1文字）とは別体系です。' });
  r.checkpoints = ['ケアタグ・下げ札のシーズン表記と照合してください', '刻印（ブラインドスタンプ）はバッグ・革小物側の判定です'];
  return finishPrice(r, currentPrice);
}
const apparel2 = code.match(/^([1-6])\d-\d{4}$/);
if (apparel2) {
  const ap2Year = 2020 + parseInt(apparel2[1], 10);
  r.line = 'Hermès アパレル（推定）';
  r.seasonCandidates = [ap2Year + '年'];
  r.season = ap2Year + '年候補（アパレル品番からの推定・SS/AWは特定不可）';
  r.confidence = 'low';
  r.alerts.push({ level: 'warn', text: '32-5520=2023AW、17-7707=2021AW等の実測4件では先頭数字が年の末尾と一致しますが、一般規則は未確認のため年候補・推定に留め、SS/AWは出しません。' });
  r.checkpoints = ['ケアタグ・下げ札のシーズン表記と照合してください'];
  return finishPrice(r, currentPrice);
}
if (/^(AP\d{6}|\d{4}D[0-9A-Z]|\d{4}DV|H\d{6}H[A-Z]|G\d{4,5}[A-Z])$/.test(code)) {
  r.line = 'Hermès アパレル（推定）';
  r.confidence = 'low';
  r.alerts.push({ level: 'warn', text: 'アパレル品番形式（AP185039 / H552040HY / G19721X等）として受け付けていますが、この品番にシーズンは含まれていません（数字から年を読む規則は実測で確認できていません）。ケアタグ・下げ札のシーズン表記を確認してください。バッグの場合は刻印の英字1文字と枠の形を入力してください。' });
  r.checkpoints = ['ケアタグ・下げ札のシーズン表記と照合してください'];
  return finishPrice(r, currentPrice);
}
let m = code.match(/^([A-Z])$/);
if (!m) {
r.ok = false;
r.error = '英字1文字で入力してください（例: H / T＋枠なし）。枠の形（なし/○/□）は補助欄に入れてください。アパレル品番（2H0159D4等）も受け付けています。';
return r;
}
let letter = m[1];
let idx = letter.charCodeAt(0) - 65;
let frame = /□|四角|スクエア/.test(extra)? 'square': (/○|丸|サークル/.test(extra)? 'circle': (/枠なし|なし/.test(extra)? 'none': null));
if (frame === 'circle') {
r.season = (1971 + idx) + '年製造（○枠スタンプ）';
r.confidence = 'high';
} else if (frame === 'square') {
if (idx <= 17) { r.season = (1997 + idx) + '年製造（□枠スタンプ）'; r.confidence = 'high';}
else r.alerts.push({ level: 'alert', text: '□枠はA（1997年）〜R（2014年）までで、S以降は存在しないとされます。読み違いか枠の誤認の可能性があります。'});
} else if (frame === 'none') {
let cands = [(1945 + idx) + '年（枠なし・旧）'];
if (letter === 'R') cands.push('2014年（移行期・枠なしR）');
if (HERMES_2015[letter]) cands.push(HERMES_2015[letter] + '年（枠なし・2015年以降）');
r.seasonCandidates = cands;
r.season = cands.join(' / ');
r.confidence = cands.length === 1? 'medium': 'low';
r.alerts.push({ level: 'info', text: '枠なし文字は1945〜1970年と2015年以降の両方にあります。モデル（Birkinは1984年誕生のため枠なしなら2015年以降）、革の登場年（Togo 1997年/Epsom 2004年）、刻印位置で絞ってください。'});
} else {
let all = [(1945 + idx) + '年（枠なし旧）', (1971 + idx) + '年（○枠）'];
if (letter === 'R') all.push('2014年（移行期・枠なしR）');
if (idx <= 17) all.push((1997 + idx) + '年（□枠）');
if (HERMES_2015[letter]) all.push(HERMES_2015[letter] + '年（枠なし新）');
r.seasonCandidates = all;
r.season = all.join(' / ');
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: '枠の形が未入力のため候補が複数あります。補助欄に「枠なし」「○」「□」のどれかを入れると1つに絞れます。'});
}
if (letter === 'G' && frame !== 'circle' && frame !== 'square') r.alerts.push({ level: 'warn', text: '枠なしG=2026年は報告ベースで未確定です。確定表として扱わないでください。' });
r.checkpoints = ['刻印は製造年であり販売年ではありません。浅い刻印が正常で、深く強い刻印は警告サインとされます', '職人スタンプ（年文字の隣の英数字）は対応表が非公開で解読できません', '2015年以降の文字表は毎年増えるため、2027年以降は要更新です'];
return finishPrice(r, currentPrice);
}

/* AURALEE: A+年+S/A。2016-2019は年1桁、2020以降は2桁。A00は無シーズン。
* 買取店ページが読み方を明示＋多数実例。 */
export function parseAuralee(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
if (!code) return emptyResult('auralee', code, '品番を入力してください（例: A9SP01DM / A24AJ01MG）');
let r = baseResult('auralee', code, 'full');
r.line = 'AURALEE';
let m: RegExpMatchArray | null;
if (/^A00/.test(code)) {
r.season = 'シーズン表記なし（A00・定番/継続品と推定）';
r.confidence = 'medium';
r.alerts.push({ level: 'info', text: '「A00」は2000年ではなく、品番にシーズンを符号化していない形式です。'});
} else if ((m = code.match(/^A(\d{2})([SA])([A-Z])/))) {
let year = 2000 + parseInt(m[1], 10);
r.season = year + (m[2] === 'S'? 'SS': 'AW');
r.confidence = (year >= 2020 && year <= 2026)? 'high': 'medium';
const AURALEE_CATEGORIES: Record<string, string> = { B: 'ブルゾン', C: 'コート', J: 'ジャケット', P: 'パンツ', S: 'シャツ', V: 'ベスト' };
if (AURALEE_CATEGORIES[m[3]]) r.item = AURALEE_CATEGORIES[m[3]] + '（カテゴリ文字から・目安、反例あり）';
} else if ((m = code.match(/^A([6-9])([SA])([A-Z])/))) {
r.season = (2010 + parseInt(m[1], 10)) + (m[2] === 'S'? 'SS': 'AW');
r.confidence = 'high';
const AURALEE_CATEGORIES2: Record<string, string> = { B: 'ブルゾン', C: 'コート', J: 'ジャケット', P: 'パンツ', S: 'シャツ', V: 'ベスト' };
if (AURALEE_CATEGORIES2[m[3]]) r.item = AURALEE_CATEGORIES2[m[3]] + '（カテゴリ文字から・目安、反例あり）';
} else if (/^A\d{2}[A-Z]\d{2}[A-Z]{2}$/.test(code)) {
r.alerts.push({ level: 'warn', text: '旧形式（例: A95P03TN）として受け付けていますが、この形式の数字から年代を読む根拠は確認できていないため、シーズンは断定しません。現行形式（A24AJ01MG等）とは体系が異なります。' });
} else {
r.ok = false;
r.error = '品番の形式が読み取れませんでした（例: A9SP01DM / A24AJ01MG）。2015年以前の表記は未確認です。';
return r;
}
r.checkpoints = ['カテゴリ文字は目安で反例があります（A24AP02CU=スウェット等）。末尾素材コードの辞書は未検証のため判定に使っていません', '定番品は継続販売されるため、品番年と購入年は一致しない場合があります'];
return finishPrice(r, currentPrice);
}

/* Chanel: シリアル先頭のシリーズで1-3年幅。単年は特定不可。
* 2021年〜はメタルプレート（ランダム）で年は読めない。 */
const CHANEL_SERIES_7: Record<string, string> = { '0': '1986〜1988年頃', '1': '1989〜1991年頃', '2': '1991〜1994年頃', '3': '1994〜1996年頃', '4': '1996〜1997年頃', '5': '1997〜1999年頃', '6': '2000〜2002年頃', '7': '2002〜2003年頃', '8': '2003〜2004年頃', '9': '2004〜2005年頃'};
function chanelSeries8(n: number): string | null {
if (n >= 10 && n <= 11) return '2005〜2008年頃';
if (n >= 12 && n <= 14) return '2008〜2011年頃';
if (n >= 15 && n <= 19) return '2011〜2014年頃';
if (n >= 20 && n <= 24) return '2014〜2018年頃';
if (n >= 25 && n <= 29) return '2018〜2020年頃';
if (n >= 30 && n <= 31) return '2020〜2021年頃';
if (n === 32) return '2021〜2022年頃（主に小物）';
return null;
}
export function parseChanel(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
let code = String(codeRaw || '').toUpperCase().replace(/[\s-]/g, '');
if (!code) return emptyResult('chanel', code, 'シリアル番号を入力してください（7桁または8桁）');
let r = baseResult('chanel', code, 'partial');
r.line = 'CHANEL';
  const bandai = (code + ' ' + String(extraRaw || '')).match(/(\d{1,2})\s*番台/);
  const mask = code.match(/^(\d{1,2})[\d\*]*\*[\d\*]*$/);
  if (bandai || mask) {
    const seriesNum = bandai ? bandai[1] : mask![1];
    if (seriesNum.length === 2) {
      const mrange = chanelSeries8(parseInt(seriesNum, 10));
      if (mrange) { r.season = mrange + '（シリーズ' + seriesNum + '・マスク表記から）'; r.confidence = 'medium'; }
      else r.alerts.push({ level: 'warn', text: 'シリーズ番号が既知の範囲（10〜32）にありません。' });
    } else {
      r.season = CHANEL_SERIES_7[seriesNum] + '（シリーズ' + seriesNum + '・7桁前提）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '1桁の「番台」は7桁シリアルのシリーズとして読んでいます。8桁（10番台以降）の場合は2桁で入力してください。' });
    }
  } else if (/^\d{7}$/.test(code)) {
r.season = CHANEL_SERIES_7[code[0]] + '（シリーズ' + code[0] + '）';
r.confidence = 'medium';
} else if (/^\d{8}$/.test(code)) {
let range = chanelSeries8(parseInt(code.slice(0, 2), 10));
if (range) { r.season = range + '（シリーズ' + code.slice(0, 2) + '）'; r.confidence = 'medium';}
else r.alerts.push({ level: 'warn', text: 'シリーズ番号が既知の範囲（10〜32）にありません。桁数の取り違え（7桁と8桁）も確認してください。'});
} else if (/^\d{6}$/.test(code)) {
r.season = '1984〜1986年頃（6桁・シリーズ読解不可）';
r.confidence = 'low';
} else if (/^AS\d{4}$/.test(code)) {
const asNum = parseInt(code.slice(2), 10);
r.line = 'CHANEL（AS形式バッグ型番）';
r.confidence = 'low';
if (asNum >= 4300 && asNum <= 4999) { r.seasonCandidates = ['2024年']; r.season = '2024年頃候補（AS形式実測・推定）'; }
else if (asNum >= 5300 && asNum <= 5399) { r.seasonCandidates = ['2025年']; r.season = '2025年頃候補（AS形式実測・推定）'; }
else if (asNum >= 6100 && asNum <= 6199) { r.seasonCandidates = ['2026年']; r.season = '2026年頃候補（AS形式実測・推定）'; }
r.alerts.push({ level: 'warn', text: 'AS形式（AS4370/AS4817/AS4986=2024年、AS5345=2025年、AS6132=2026年の実測5件）はバッグ型番で、シリアル番号ではありません。年は実測近傍の候補・推定に留め、SS/AWは断定しません。実測範囲外のAS番号からは年を出しません。メタルプレート／シリアルと照合してください。' });
} else if (/^(P|G)\d{5}([A-Z]\d{5})?$/.test(code) || /^AA\d{4}$/.test(code) || /^P\d{4}[A-Z]\d{5}$/.test(code) || /^P\d{5}K\d{5}NR\d{3}$/.test(code)) {
r.confidence = 'low';
const CHANEL_P_RANGES: Record<string, string[]> = { P24: ['2005年'], P73: ['2022年', '2023年'], P74: ['2023年', '2024年'], P75: ['2023年'], P77: ['2024年'], P78: ['2024年'], P80: ['2025年'] };
const pRange = CHANEL_P_RANGES[code.slice(0, 3)];
if (pRange && /^P\d{5}/.test(code)) {
  r.seasonCandidates = pRange.slice();
  r.season = pRange.join(' / ') + '頃候補（P連番レンジからの推定・SS/AWは特定不可）';
  r.alerts.push({ level: 'warn', text: 'アパレル型番のP連番は出品実測で年代と相関します（P75xxx=2023年7件、P78xxx=2024年6件、P24xxx=2005年4件等）。同一接頭辞で複数実測がある範囲のみ年候補・推定として表示し、SS/AWは断定しません。継続品・再販ではずれる場合があります。コレクション記号（23A/23P等）はタグ・下げ札側の表記で確認してください。' });
} else {
  r.alerts.push({ level: 'warn', text: 'アパレル型番形式（P73609 / G39171 / AA9468 / P7771V69605 / P74529-K10910-NR541等）として受け付けていますが、この品番にシーズンは含まれていません。コレクション記号（23A/23P等）はタグ・下げ札側の表記で確認してください。バッグの場合はシリアル番号を入力してください。' });
}
} else if (/^(\d{2})[A-Z]$/.test(code)) {
const collYY = parseInt(code.slice(0, 2), 10);
r.seasonCandidates = [(2000 + collYY) + '年'];
r.season = (2000 + collYY) + '年頃候補（コレクション記号「' + code + '」から・推定）';
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: 'コレクション記号（例: 23A/23P）の先頭2桁を年候補として読んでいます。末尾文字の意味は未検証のため、SS/AWは出しません。' });
} else if (/^[A-Z0-9]{8}$/.test(code)) {
r.season = '2021年以降と整合（メタルプレート・年は読めません）';
r.confidence = 'medium';
r.alerts.push({ level: 'info', text: '2021年以降はステッカーとカードを廃止し、チップ内蔵メタルプレートになりました。英数字はランダムで年とは無関係です。'});
} else {
r.ok = false;
r.error = 'シリアル番号の形式が読み取れませんでした（6桁/7桁/8桁、または英数字8文字のプレート）。';
return r;
}
r.alerts.push({ level: 'info', text: '公式表は非公開で、リセラー表同士でも±1年のずれがあります。幅表示として扱ってください。'});
r.checkpoints = ['ギャランティカードの番号とステッカーの一致（カード単体は証明になりません）', 'ステッカー意匠の時代整合（2000年〜ホログラム＋CC＋縦CHANEL＋金粉＋Xカット等）', 'シリーズと主張年代が大きくずれる出品は要注意です'];
return finishPrice(r, currentPrice);
}

/* Dior Homme: ケア品番先頭が年+シーズン（2001-2006: 数字+EH/HH、
* 2007-2010: 数字+E/H）。2011頃〜は読めない。エディ期判定が核。 */
const DIOR_HOMME_SEASONS: Record<string, string> = {
'2001AW': 'SOLITAIRE', '2002SS': 'RED', '2002AW': 'REFLEXION', '2003SS': 'FOLLOW ME',
'2003AW': 'LUSTER', '2004SS': 'STRIP', '2007AW': 'NAVIGATE（エディ最終）'
};
export function parseDiorHomme(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
if (!code) return emptyResult('diorhomme', code, 'ケアタグ品番を入力してください（例: 4EH1046688 / 7H3110530589）');
let r = baseResult('diorhomme', code, 'partial');
r.line = 'Dior Homme';
let m: RegExpMatchArray | null;
let year: number | null = null, season: string | null = null;
if ((m = code.match(/^([1-6])(EH|HH)/))) {
year = 2000 + parseInt(m[1], 10); season = m[2] === 'EH'? 'SS': 'AW';
} else if ((m = code.match(/^([7-9]|0)(E|H)/))) {
year = m[1] === '0'? 2010: 2000 + parseInt(m[1], 10);
season = m[2] === 'E'? 'SS': 'AW';
}
if (year && season) {
let key = year + season;
r.season = key + (DIOR_HOMME_SEASONS[key]? '「' + DIOR_HOMME_SEASONS[key] + '」': '');
r.confidence = 'medium';
if (year <= 2007) r.alerts.push({ level: 'info', text: 'Hedi Slimane期（2001AW〜2007AW）の品番形式です。'});
else r.alerts.push({ level: 'info', text: 'Kris Van Assche期（2008SS〜）の品番形式です。エディ期として出品されていないか確認してください。'});
} else if ((m = code.match(/^(\d)\d3[A-Z][A-Z0-9]{5,}$/))) {
const d1 = parseInt(m[1], 10);
const candYear = d1 >= 5 ? 2010 + d1 : 2020 + d1;
if (d1 === 6) {
  r.seasonCandidates = ['2016年', '2026年'];
  r.season = '2016年 / 2026年候補（推定・SS/AWは特定不可）';
} else {
  r.seasonCandidates = [candYear + '年'];
  r.season = candYear + '年候補（推定・SS/AWは特定不可）';
}
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: '後期形式（例: 533C110A4022=2015年）の先頭数字から年候補のみを推定しています。2桁目でSS/AWを読む説は反例が多く（193C402A5149は2021年候補だが2019AW掲載）、季節は出しません。ケアタグの年表記と照合してください。' });
} else {
r.alerts.push({ level: 'warn', text: '2001〜2010年の品番形式に当てはまりませんでした。2011年頃以降・「DIOR」表記（キム・ジョーンズ期）・レディース・レザーグッズには適用できません。'});
}
if (/銀タグ/.test(String(extraRaw || '')) && year && year <= 2007) r.alerts.push({ level: 'alert', text: '銀タグは2010AW以降の特徴とされ、エディ期（〜2007AW）の品番と矛盾します。' });
if (/黒タグ/.test(String(extraRaw || '')) && year && year >= 2010) r.alerts.push({ level: 'warn', text: '2010AW以降は銀タグとされます。黒タグ表記との組み合わせを確認してください。' });
r.checkpoints = ['品番後半の種別・モデル番号の対応表は未検証のため判定に使っていません', 'デニム等でコードが省略される場合があるとされます', 'シーズン通称はファンの愛称で公式名でない場合があります'];
return finishPrice(r, currentPrice);
}

/* Gucci: 革タグシリアルは型番+バッチで年は読めない。黒布ラベル先頭3桁の
* 年対応は第三者チャート（2014-2022のみ弱く提示、2023+は係争中）。 */
const GUCCI_BLACK_LABEL: [number, number, number][] = [
[19, 20, 2014], [21, 22, 2015], [23, 24, 2016], [25, 26, 2017], [27, 28, 2018],
[29, 30, 2019], [31, 32, 2020], [33, 34, 2021], [35, 36, 2022], [37, 39, 2023], [40, 42, 2024]
];
export function parseGucci(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
let code = String(codeRaw || '').replace(/\s+/g, ' ').trim();
let extra = String(extraRaw || '');
if (!code &&!extra) return emptyResult('gucci', code, '革タグのシリアル（例: 449661 525040）か黒ラベル先頭3桁を入力してください');
let r = baseResult('gucci', code || extra, 'partial');
r.line = 'GUCCI';
let black = (extra + ' ' + code).match(/黒ラベル\s*G?(\d{3})/) || code.match(/^G(0\d{2})\d{3,}$/) || (code.match(/^(\d{3})$/) ? code.match(/^(\d{3})$/) : null);
const careYear = (code + ' ' + extra).match(/\b[A-Z]{2}\d{2}\s+(20\d{2})\b/) || (code + ' ' + extra).match(/C-[A-Z]+-(20\d{2})\b/);
if (careYear && !black) {
applyCareYear(r, careYear[1]);
r.alerts.push({ level: 'info', text: '衣類の型番自体にシーズンは含まれていません。' });
} else if (black) {
let n = parseInt(black[1], 10);
let hit: number | null = null;
GUCCI_BLACK_LABEL.forEach(function (t) { if (n >= t[0] && n <= t[1]) hit = t[2];});
if (hit) {
r.season = hit + '年頃（黒ラベル第三者チャートによる推定・要裏付け）';
r.confidence = 'low';
if (n >= 37) {
r.seasonCandidates = [(hit - 1) + '年', hit + '年'];
r.alerts.push({ level: 'warn', text: '黒ラベル037〜039=2023年頃、040〜042=2024年頃とする資料が主流ですが、2023年以降はチャート同士が食い違い係争中です。候補: ' + r.seasonCandidates.join(' / ') + ' として扱い、断定しないでください。' });
}
} else {
r.alerts.push({ level: 'warn', text: '黒ラベル先頭3桁「' + black[1] + '」は既知チャート（019〜042、2014〜2024年頃）の範囲外のため判定を保留します。'});
}
} else if (/^\d{6}(\s|$)/.test(code) && serialYearCandidates(r, code, [[60, 65, [2020, 2021, 2022, 2023]], [66, 69, [2021, 2022, 2023]], [70, 73, [2022, 2023]], [74, 76, [2023, 2024, 2026]], [77, 79, [2024, 2025]], [81, 83, [2025]]], 'GUCCI')) {
// 連番レンジ候補
} else if (/^\d{4,6} \d{4,6}$/.test(code) || /^\d{6}$/.test(code.replace(/\s/g, ''))) {
r.alerts.push({ level: 'warn', text: 'この品番にシーズンは含まれていません。革タグのシリアル（上段=型番、下段=バッチ）からは年は読めません。「シリアルから◯年製」と断言する出品は根拠を確認してください。衣類はケアタグの平文年、バッグは黒ラベル先頭3桁を確認してください。'});
} else {
r.alerts.push({ level: 'warn', text: '形式が読み取れませんでした。革タグは数字のみ2段が正常形で、英字が混ざるものは現代物では不整合サインとされます。黒ラベルの年推定は補助欄に「黒ラベル 027」のように入れてください。'});
}
if (/1234567890/.test(code + extra)) r.alerts.push({ level: 'warn', text: 'controllatoカードの「1234567890」は全品共通の印刷で、真贋・年代の証明にはなりません。' });
r.checkpoints = ['controllatoカードの1234567890は全品共通で証明になりません', 'QRは公式アプリ（Gucci Tag）でのみ読め、通常のQRスキャナで読めるものは正規チェックではないとされます', '公式のシリアル照会DBは存在しません', '「Gucciにデートコードはない」とする見解もあり、黒ラベル推定は弱い提示に留めます'];
return finishPrice(r, currentPrice);
}

/* Needles: 1文字目がシーズンごとに進行（D=2018AW〜R=2025AW実測、
* S/Tは外挿）。2文字目は原則1文字目+5。E/F/Gは未実測のため読まない
* （EJ981が2023年発売とされる反例あり）。 */
const NEEDLES_FIRST: Record<string, string> = {
D: '2018AW', H: '2020AW', I: '2021SS', J: '2021AW', K: '2022SS', L: '2022AW',
M: '2023SS', N: '2023AW', O: '2024SS', P: '2024AW', Q: '2025SS', R: '2025AW',
S: '2026SS', T: '2026AW'
};
const NEEDLES_EXTRAPOLATED: Record<string, boolean> = { S: true, T: true };
export function parseNeedles(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
if (!code) return emptyResult('needles', code, '品番を入力してください（例: LQ224 / OT235C）');
let r = baseResult('needles', code, 'partial');
r.line = 'Needles';
let m: RegExpMatchArray | null;
if ((m = code.match(/^(\d{2})(SS|AW)-[A-Z0-9]{2,3}-\d{3}$/))) {
r.season = (2000 + parseInt(m[1], 10)) + m[2] + '（品番明記・推定）';
r.confidence = 'medium';
r.alerts.push({ level: 'warn', text: '「24AW-PA9-070」形式の明記シーズンとして読んでいます（実例1件）。小売側SKUの可能性も含め、タグ表記と照合してください。' });
} else if (/^BR[A-Z]{3}\d{4}$/.test(code)) {
r.alerts.push({ level: 'warn', text: 'コラボ形式（例: BRPAN0028）として受け付けていますが、年代・シーズンは読めません。コラボ相手の品番体系の可能性があります。' });
} else if ((m = code.match(/^J([A-Z]{2})\d{3}$/)) && NEEDLES_FIRST[m[1][0]]) {
r.seasonCandidates = [NEEDLES_FIRST[m[1][0]]];
r.season = NEEDLES_FIRST[m[1][0]] + '候補（接頭辞J付き形式・推定）';
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: '先頭Jの意味は未確認です（例: JLQ275）。内部の2文字を通常形式として読んだ候補であり、断定はできません。' });
} else if ((m = code.match(/^([A-Z])0\d{3,4}$/)) && NEEDLES_FIRST[m[1]]) {
r.seasonCandidates = [NEEDLES_FIRST[m[1]]];
r.season = NEEDLES_FIRST[m[1]] + '候補（2文字目0形式・推定）';
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: '2文字目が数字0の形式（例: J0265）は、英字Oの誤転記の可能性があります。1文字目からの候補として扱い、タグ実物で確認してください。' });
} else if ((m = code.match(/^([A-Z])([A-Z])\d{3,4}[A-Z]?$/)) && NEEDLES_FIRST[m[1]]) {
const base = NEEDLES_FIRST[m[1]];
r.season = base + '（接頭辞からの推定）';
r.confidence = NEEDLES_EXTRAPOLATED[m[1]] ? 'low' : 'medium';
if (NEEDLES_EXTRAPOLATED[m[1]]) r.alerts.push({ level: 'warn', text: '1文字目「' + m[1] + '」=' + base + 'は進行表からの外挿推定で、実測は未確認です。' });
const expectedSecond = String.fromCharCode(m[1].charCodeAt(0) + 5);
if (m[2] !== expectedSecond) {
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: '2文字目「' + m[2] + '」が通常の並び（1文字目+5=' + expectedSecond + '）と一致しません。誤転記か例外形式の可能性があります。' });
}
if (m[1] === 'M' && m[2] === 'R') {
r.seasonCandidates = ['2023SS', '2023AW'];
r.season = '2023SS / 2023AW（MR形式・候補）';
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: 'MRはRebuildラインで2023AWの実例が多く（MR509等）、通常の進行表（M=2023SS）とずれる場合があります。候補として扱ってください。' });
}
if (m[1] === 'Q' && m[2] === 'V') {
r.seasonCandidates = ['2024AW', '2025SS'];
r.season = '2024AW / 2025SS（QV形式・候補）';
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: 'QVは2025SSが中心ですが、QV093が2024AWとされる例外実例があります。候補として扱ってください。' });
}
} else if (/^RW\d{3}[A-Z]{2}$/.test(code)) {
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: 'RW形式（RW212PL等の実例）はNeedlesの通常体系（LQ224等）とは別形式とみられ、この品番にシーズンは含まれていません。タグ実物のブランド・品番表記を確認してください。'});
} else if (/^[A-Z]{2}\d{3,4}[A-Z]?$/.test(code)) {
r.alerts.push({ level: 'warn', text: '接頭辞「' + code.slice(0, 2) + '」は実測済み範囲（D=2018AW〜R=2025AW、外挿S/T）の表にありません。E/F/G期は未実測で反例（EJ981が2023年発売）もあるため、逆算せず判定しません。' });
} else {
r.ok = false;
r.error = '品番の形式が読み取れませんでした（例: LQ224 / OT235C）。';
return r;
}
r.alerts.push({ level: 'info', text: '定番型は導入シーズンの接頭辞のまま継続販売される場合があります（例: MR509が23AWとして流通）。出品表記と1シーズンずれる場合は継続品の可能性も含めて確認してください。' });
r.checkpoints = ['数字部分は型番連番で、1000番台は別注・限定品に多いとされます', 'パピヨン刺繍・タグ仕様は偽物対策の確認ポイントです（品番一致だけでは証明になりません）', 'ウィメンズ・REBUILD・コラボ・旧作で同一体系かは未検証です'];
return finishPrice(r, currentPrice);
}

/* Engineered Garments: フルコード冒頭 YY+S/F が明示的。
* 短縮コード（NQ247等）はNeedles表とずれるため断定しない。 */
export function parseEngineeredGarments(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
if (!code) return emptyResult('engineeredgarments', code, 'フルコードを入力してください（例: 23F1A001-NQ007-CB012）');
let r = baseResult('engineeredgarments', code, 'partial');
r.line = 'Engineered Garments';
let m = code.match(/^(\d{2})([SF])\d/);
if (m) {
let year = 2000 + parseInt(m[1], 10);
r.season = year + (m[2] === 'S'? 'SS': 'AW');
r.confidence = (year >= 2023 && year <= 2026)? 'high': 'medium';
if (year < 2023) r.alerts.push({ level: 'warn', text: '確認できたフルコード実例は2023AW〜2026AWです。それ以前は販売店表記の誤りか例外か未解決の例があります。'});
} else if (/^[A-Z]{2}\d{3}$/.test(code)) {
r.alerts.push({ level: 'warn', text: '短縮コードのみでは断定できません。中間2文字はシーズン進行しますがNeedles表とは2文字目がずれるため、そのまま解読しないでください。フルコード（23F…形式）があれば入力してください。'});
} else if (/^[A-Z]{2}-\d{3}$/.test(code) || /^\d{2}[A-Z]{2}-\d{3}$/.test(code) || /^\d{2}-\d{2}-\d{4}-\d{3}$/.test(code) || /^\d-\d{4}[A-Z]$/.test(code)) {
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: '実在する短縮／別注・小売側コード形式（例: LN-033 / 24FB-142 / 13-19-0520-334）として受け付けていますが、品番からシーズンが読める根拠は確認できていないため年代は出しません。フルコード（23F…形式）があれば入力してください。' });
} else {
r.ok = false;
r.error = '品番の形式が読み取れませんでした（例: 23F1A001-NQ007-CB012 / NQ247）。';
return r;
}
if (/\bGU\b|ジーユー/.test(String(extraRaw || '').toUpperCase())) r.alerts.push({ level: 'warn', text: 'GUコラボ（2025年12月発売）は本ラインとは別物です。本ラインとして出品されていないか確認してください。' });
  r.checkpoints = ['GUコラボ（2025AW〜）は本ラインとは別物です', 'デザイナー体制は2025AWから交代しています（鈴木大器→宮本健太・小田木邦匡）', 'フルコードがケアタグ・ハングタグ・販売店データのどこに載るかは未確認です', 'Workaday・コラボ・旧Made in USA期は別体系の可能性があります（Made in USA表記は年代根拠になりません）'];
return finishPrice(r, currentPrice);
}

/* COMOLI: 先頭文字がシーズン進行するが、公表ルールと販売実例が
* 1シーズンずれる。近年の実例表を優先し衝突を明示する。 */
const COMOLI_LETTERS: Record<string, string> = {
P: '2019SS', Q: '2019AW', R: '2020SS', S: '2020AW', T: '2021SS', U: '2021AW',
V: '2022SS', W: '2022AW', X: '2023SS', Y: '2023AW', Z: '2024SS',
A: '2024AW', B: '2025SS', C: '2025AW', D: '2026SS', E: '2026AW'
};
export function parseComoli(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
if (!code) return emptyResult('comoli', code, '品番を入力してください（例: V01-01020 / A03-05001）');
let r = baseResult('comoli', code, 'partial');
r.line = 'COMOLI';
let m = code.match(/^([A-Z])(01|03)-(\d{2})\d{3}$/);
if (m && COMOLI_LETTERS[m[1]]) {
const baseSeason = COMOLI_LETTERS[m[1]];
const baseYear = parseInt(baseSeason.slice(0, 4), 10);
const COMOLI_CATEGORIES: Record<string, string> = { '01': 'ジャケット／コート', '04': 'ジャケット／コート', '02': 'シャツ', '03': 'パンツ', '05': 'Tシャツ／スウェット', '06': 'ニット（推定）' };
r.item = COMOLI_CATEGORIES[m[3]] ? COMOLI_CATEGORIES[m[3]] + '（ハイフン後2桁から）' : null;
r.seasonCandidates = [(baseYear - 1) + baseSeason.slice(4), baseSeason, (baseYear + 1) + baseSeason.slice(4)];
r.season = baseSeason + '（販売実例からの推定・導入シーズン）';
r.confidence = 'medium';
const expectSeason = m[2] === '01' ? 'SS' : 'AW';
if (baseSeason.slice(4) !== expectSeason) {
r.confidence = 'low';
r.alerts.push({ level: 'alert', text: '不整合: 先頭文字「' + m[1] + '」は' + baseSeason + 'ですが、01=SS / 03=AWの区分では「' + m[2] + '」は' + expectSeason + 'を示します。品番の読み違いか例外形式の可能性があります。' });
}
r.alerts.push({ level: 'warn', text: '先頭文字=シーズン、01=SS / 03=AW、ハイフン後01・04=ジャケット/コート、02=シャツ、03=パンツ、05=Tシャツ/スウェットという読み方は買取店ガイドの明示と実例（V01-01020=2022SS、B01-01020=2025SS、B01-06013=ニット等）で一致します。ただし定番品は同品番のまま翌年以降も販売される実例（X01-03030が2022SS、X01-01001が2024SS、U03-02001が2022AWとして流通）があるため、候補は同季節±1年で提示しています。' + (m[1] === 'R' ? 'R=2020SSはQ=2019AWとS=2020AWの間の補間推定で、実測は未確認です。' : '')});
} else if (m) {
r.alerts.push({ level: 'warn', text: '先頭文字「' + m[1] + '」は実測表（Q=2019AW〜E=2026AW）の範囲外です。旧形式・初期シーズンは判定しません。'});
} else {
r.ok = false;
r.error = '品番の形式が読み取れませんでした（例: V01-01020 / A03-05001）。旧形式（13F-02001等）は対象外です。';
return r;
}
r.checkpoints = ['01=SS / 03=AWと先頭文字の季節が一致するか（不整合は読み違いのサイン）', 'ハイフン後カテゴリ（01・04ジャケット/コート、02シャツ、03パンツ、05Tシャツ/スウェット、06ニット推定）', 'タイロッケンコート黒は展開シーズンが限られるとされ、相場は通常品と分かれます'];
return finishPrice(r, currentPrice);
}

/* KAPITAL: K+年2桁+数字2桁+カテゴリ2文字+連番。年は高めの確度、
* 月/シーズン数字は未確定。EK-形式は年代を読まない。 */
export function parseKapital(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
if (!code) return emptyResult('kapital', code, '品番を入力してください（例: K2411LJ130）');
let r = baseResult('kapital', code, 'partial');
r.line = 'KAPITAL';
let m = code.match(/^K(\d{2})(\d{2})([A-Z]{2})\d{3}$/);
if (m) {
let year = 2000 + parseInt(m[1], 10);
const KAPITAL_CATEGORIES: Record<string, string> = { LJ: 'ジャケット（推定）', LP: 'パンツ（推定）', SC: 'シャツ系（推定）', LS: 'シャツ系（推定）' };
r.item = KAPITAL_CATEGORIES[m[3]] || null;
r.season = year + '年（季節は品番から特定不可）';
r.seasonCandidates = [(year - 1) + '年', year + '年', (year + 1) + '年'];
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: '年2桁+次の2桁（月コード説）は季節判定に使えません（K2310LJ090は月10でも2023SS、K2411LJ130は2024AWの実例）。実例で前後1年ずれる場合もあり（K2509XH523は2024AW、K2210LP113は2023SSとして流通）、年は候補（' + r.seasonCandidates.join(' / ') + '）として扱ってください。カテゴリ文字（LJ=ジャケット/LP=パンツ/SC・LS=シャツ系と観察）も推定です。'});
} else if (/^KAP-\d{3}[A-Z]$/.test(code)) {
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: 'KAP-形式（KAP-304A等の実例）として受け付けていますが、この品番にシーズンは含まれていません。K2411LJ130等の通常品番や紙タグのシーズン表記を確認してください。'});
} else if (/^EK-/.test(code)) {
r.alerts.push({ level: 'warn', text: 'EK-形式の数字からは年・シーズンは読めません。品番完全一致の横断検索と織りネームで確認してください。'});
} else {
r.ok = false;
r.error = '品番の形式が読み取れませんでした（例: K2411LJ130 / EK-950）。';
return r;
}
r.checkpoints = ['同じ型の継続販売では品番年と購入年が一致しない場合があります', 'BORO・骨刺繍等の人気仕様は相場レンジを大きく超えることがあります', 'Century Denim等のシリーズ番号をシーズンコードと混同しないでください'];
return finishPrice(r, currentPrice);
}

/* Supreme: FWYY/SSYYコード自体は明示的だが、通常は衣類タグではなく
* 袋・バーコード・箱側。コード不在を減点しない。 */
const SUPREME_CATEGORIES: Record<string, string> = { SW: 'スウェット', T: 'Tシャツ', J: 'ジャケット', H: 'ヘッドウェア', B: 'バッグ', KN: 'ニット（推定）'};
export function parseSupreme(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
if (!code) return emptyResult('supreme', code, 'シーズンコードを入力してください（例: FW26SW67）');
let r = baseResult('supreme', code, 'partial');
r.line = 'Supreme';
let m = code.match(/^(FW|SS)(\d{2})([A-Z]{1,2})\d+/);
  const mgmt = code.match(/^SUP-(FW|SS)(\d{2})-/);
  if (mgmt) {
    r.season = (2000 + parseInt(mgmt[2], 10)) + (mgmt[1] === 'SS' ? 'SS' : 'AW') + '（管理番号のシーズン部分）';
    r.confidence = 'medium';
    r.alerts.push({ level: 'warn', text: 'これは公式品番ではなく販売店（SNKRDUNK等）の管理番号形式と推定されます。FW/SS+年部分がシーズンを示します。' });
  } else if (m) {
r.season = (2000 + parseInt(m[2], 10)) + (m[1] === 'SS'? 'SS': 'AW');
r.item = SUPREME_CATEGORIES[m[3]] || ('カテゴリコード「' + m[3] + '」（未特定）');
r.confidence = 'high';
r.alerts.push({ level: 'info', text: 'シーズンコードは通常、衣類タグではなく袋・バーコードステッカー・箱・ハングタグ側にあります。タグ写真にコードがないこと自体は異常ではありません。'});
} else {
r.alerts.push({ level: 'warn', text: 'FWYY/SSYY形式のコードが読み取れませんでした。ケアラベルのRN 101837は会社識別番号で、年代・真贋の証拠にはなりません。コラボ品は相手ブランドの品番体系で確認してください。'});
}
r.checkpoints = ['ボックスロゴ・コラボ品は相場が大きく分かれるため、単一レンジの価格判定は目安に留めてください', 'コード形式の開始年は未確定で、旧シーズン全カテゴリに同じ運用があったとは言えません', '日本販売品のハングタグ/バーコード運用が海外と同一かは未確認です'];
return finishPrice(r, currentPrice);
}

/* C.P. Company: Stone IslandとART体系を共有したのは2010年頃まで。
* 現行品番の解読ルールは未確認。Certilogoは2019SS〜。 */
export function parseCpCompany(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
let extra = String(extraRaw || '');
if (!code &&!extra) return emptyResult('cpcompany', code, '品番を入力してください（例: 13CMOW027A006369G861）');
let r = baseResult('cpcompany', code || extra, 'partial');
r.line = 'C.P. Company';
let m = code.match(/^(\d{2})(\d{2})([0-9A-Z])\d{3,}$/);
const CP_SEASONS: Record<string, string> = { '00': '2016SS', '01': '2016AW', '02': '2017SS', '03': '2017AW', '04': '2018SS', '05': '2018AW', '06': '2019SS', '07': '2019AW', '08': '2020SS', '09': '2020AW', '10': '2021SS', '11': '2021AW', '12': '2022SS', '13': '2022AW', '14': '2023SS', '15': '2023AW', '16': '2024SS', '17': '2024AW', '18': '2025SS', '19': '2025AW', '20': '2026SS', '21': '2026AW' };
const cpMatch = code.match(/^(\d{2})C[ML]([A-Z]{2})/);
const CP_CATEGORIES: Record<string, string> = { OW: 'アウター（推定）', TS: 'Tシャツ（推定）' };
if (cpMatch && CP_CATEGORIES[cpMatch[2]]) r.item = CP_CATEGORIES[cpMatch[2]];
if (cpMatch && CP_SEASONS[cpMatch[1]]) {
const cpBase = CP_SEASONS[cpMatch[1]];
const cpNext = cpBase.slice(4) === 'SS' ? cpBase.slice(0, 4) + 'AW' : (parseInt(cpBase.slice(0, 4), 10) + 1) + 'SS';
r.seasonCandidates = [cpBase, cpNext];
r.season = cpBase + '頃（先頭2桁の季節連番からの推定・繰越候補あり）';
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: '繰越・継続販売で翌シーズン表記になる実例があります（20CMSS027Aは2026AW表記）。候補: ' + r.seasonCandidates.join(' / ') + '。' });
r.alerts.push({ level: 'warn', text: (parseInt(cpMatch[1], 10) <= 8 || cpMatch[1] === '10' || cpMatch[1] === '14') ? cpMatch[1] + '=' + CP_SEASONS[cpMatch[1]] + 'は偶数=SS/奇数=AWの規則からの補間推定です（07=2019AW、09=2020AWの実例が根拠。00〜06は規則の外挿で確度low）。公式解読表ではなく、±1シーズンずれる可能性があります。' : '先頭2桁の季節連番は出品実測帯（09=2020AW〜21=2026AW）からの推定で、公式解読表ではありません。継続品・例外で±1シーズンずれる可能性があります。' });
} else if (/^\d{2}C[ML][A-Z]{2}/.test(code)) {
r.alerts.push({ level: 'warn', text: '現行品番（数字2桁+CM/CLxx…）で、先頭2桁が実測範囲（09〜21）の外のため年は出しません。解読ルールは未確認です。'});
} else if (m) {
let n = parseInt(m[1], 10);
if (n >= 12 && n <= 52) {
let year = 1990 + Math.floor((n - 12) / 2);
r.season = year + (n % 2 === 0? 'SS': 'AW') + '（旧ART形式・Stone Island式の参考推定）';
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: '2010年頃までの共有期の旧ART形式として、Stone Island式シーズン連番を参考推定しています。ライン番号の対応は未検証です。'});
} else {
r.alerts.push({ level: 'warn', text: '旧ART形式のシーズン連番範囲（12〜52、2010年頃まで）に合いません。'});
}
} else {
if (/^RCCM/.test(code)) {
r.seasonCandidates = ['2025AW', '2026AW'];
r.season = '2025AW / 2026AW（RCCM接頭辞の実測5件からの候補・推定）';
r.confidence = 'low';
r.alerts.push({ level: 'warn', text: 'RCCM形式は2025AW・2026AWの両表記の実例があり（RCCMSS713Aは両表記）、年は特定できません。候補としてのみ扱い、紙タグのシーズン表記と照合してください。'});
} else {
r.alerts.push({ level: 'warn', text: /^(RC|RF)CM/.test(code) ? 'RC/RF接頭形式として受け付けていますが、この形式にシーズン連番は含まれていません。年・SS/AWは断定せず、紙タグのシーズン表記と照合してください。' : '品番の形式が読み取れませんでした。現行品番の解読ルールは未確認のため、横断検索での完全一致確認が実務的です。'});
}
}
if (/CLG|CERTILOGO|QR/i.test(extra) && !/なし/.test(extra)) {
  r.alerts.push({ level: 'info', text: 'Certilogo（12桁CLG+QR）は2019SS以降とされます。それ以前の個体にないのは正常です。' });
  if (cpMatch && CP_SEASONS[cpMatch[1]] && CP_SEASONS[cpMatch[1]] < '2019SS') r.alerts.push({ level: 'alert', text: '推定シーズン（' + CP_SEASONS[cpMatch[1]] + '）がCertilogo開始（2019SS）より前です。品番・タグの組み合わせを確認してください。' });
}
if (/CLGなし|CERTILOGOなし|Certilogoなし/i.test(extra) && cpMatch && CP_SEASONS[cpMatch[1]] && CP_SEASONS[cpMatch[1]] >= '2019SS') r.alerts.push({ level: 'warn', text: '2019SS以降の推定シーズンでCertilogoがない場合は要注意です（欠落・除去の可能性も含め確認してください）。' });
r.checkpoints = ['Stone Island式ART解読を現行C.P. Companyに無条件適用しないでください（2010年頃に分離）', 'CertilogoのQRが公式ドメインに飛ぶか確認してください'];
return finishPrice(r, currentPrice);
}

/* Stüssy: 消費者向け品番・日付コードなし。タグ系統の年代説は
* ガイド間で衝突するため、年代幅の参考チェックポイントのみ。 */
export function parseStussy(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
let input = (String(codeRaw || '') + ' ' + String(extraRaw || '')).trim();
if (!input) return emptyResult('stussy', '', 'タグの色・表記を入力してください（例: 黒タグ / 銀タグ / RN 94974）');
let r = baseResult('stussy', String(codeRaw || '').trim() || input, 'partial');
r.line = 'Stüssy';
r.alerts.push({ level: 'warn', text: 'Stüssyには消費者向けの品番・シリアル・日付コードがなく、コードから年・シーズンは解読できません。RN 94974 / CA 28629は会社番号で年代を示しません。'});
if (/原産国|USA製|シングルステッチ|ダブルステッチ/.test(input)) r.alerts.push({ level: 'info', text: 'タグ色+原産国+ステッチの複合入力でも、年代説は資料間で衝突するため候補幅のみの参考です。' });
if (/黒タグ|白タグ|紺タグ|銀タグ|赤青/.test(input)) {
r.season = 'タグ系統による年代幅は参考程度（ガイド間で衝突あり）';
r.confidence = 'low';
r.alerts.push({ level: 'info', text: '「黒タグ=80年代」「銀タグ=2000年代」等の年代説はコレクターインタビュー由来で、近年の正規品も黒タグを使い、旧デザインは復刻・コピーされます。タグ単独で年を断定しないでください。'});
}
r.checkpoints = ['原産国・サイズ表記・ケアラベル・グラフィック・縫製を組み合わせて年代幅を判断してください', '限定コラボのハングタグ番号も公開検証可能なシーズンコードではありません'];
return finishPrice(r, currentPrice);
}


/* ============ 2026-12-17 ブランド拡張（第4弾） ============
 * 出典・不確実性は SOURCES.md。公式解読表はいずれも未公開で、
 * 実例照合・鑑定二次資料に基づく。コード一致は真贋の証明ではない。 */

/* doublet: 先頭 YY+AW/SS が明示的。カテゴリ2文字は実例からの推定。 */
const DOUBLET_CATEGORIES: Record<string, string> = { PT: 'パンツ', JK: 'ジャケット', BL: 'ブルゾン', KN: 'ニット', CS: 'カットソー', BG: 'バッグ', AC: 'アクセサリー', FT: 'フットウェア（推定）' };
export function parseDoublet(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
  if (!code) return emptyResult('doublet', code, '品番を入力してください（例: 25AW16PT320）');
  let r = baseResult('doublet', code, 'full');
  r.line = 'doublet';
  let m = code.match(/^(\d{2})(AW|SS)\d{2}([A-Z]{2})\d+(?:-\d+)?$/);
  if (!m && /^\d{4}A\d{3}$/.test(code)) {
    r.line = 'doublet コラボ品番の可能性（推定）';
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: 'コラボ相手側の品番形式（1203A986=asics系の実例）として受け付けていますが、この品番にシーズンは含まれていません。doublet側の品番（25AW16PT320等）を確認してください。' });
    r.checkpoints = ['コラボタグ・相手ブランド側の表記と合わせて確認してください'];
    return finishPrice(r, currentPrice);
  }
  if (!m) {
    r.ok = false;
    r.error = '品番の形式が読み取れませんでした（例: 25AW16PT320）。2018年以前の形式は未確認です。';
    return r;
  }
  r.season = (2000 + parseInt(m[1], 10)) + m[2];
  r.item = DOUBLET_CATEGORIES[m[3]] ? DOUBLET_CATEGORIES[m[3]] + '（推定）' : null;
    r.confidence = 'high';
    if (/-\d+$/.test(code)) r.alerts.push({ level: 'info', text: '末尾の「-数字」は別注サフィックスの可能性があります（例: 21AW04BL123-1）。シーズンは先頭表記から読んでいます。' });
    r.checkpoints = ['中間の2桁の意味は未解明のため判定に使っていません', '定価10万円級の個体があり（25AW16PT320定価104,500円）、相場レンジ上限を超える場合があります', 'コラボ品では例外があり得ます'];
  return finishPrice(r, currentPrice);
}

/* SOPHNET. / uniform experiment / F.C.Real Bristol: [SOPH|SPNT|UE|FCRB]-YY[0=SS/2=AW]連番。
 * SOPH-000xxx等の継続・コラボ品は年が読めない。 */
export function parseSophnet(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
  if (!code) return emptyResult('sophnet', code, '品番を入力してください（例: SOPH-242120 / UE-260032）');
  let r = baseResult('sophnet', code, 'full');
  let m = code.match(/^(SOPH|SPNT|UE|FCRB)-(\d{2})([02])\d{3}$/);
    if (!m) {
      if (/^\d{12}$/.test(code)) {
        r.line = 'SOPHNET.系（ITEM CODEの可能性）';
        r.confidence = 'low';
        r.alerts.push({ level: 'warn', text: '12桁数字（例: 142520371104）はITEM CODEとみられ、品番（SOPH-252012等）ではありません。この数字からシーズンは読めません。下げ札の品番を確認してください。' });
        r.checkpoints = ['品番はSOPH-/UE-/FCRB-形式で確認してください'];
        return finishPrice(r, currentPrice);
      }
      if (/^(SOPH|SPNT|UE|FCRB)-\d{6}$/.test(code)) {
        r.line = code.indexOf('UE-') === 0 ? 'uniform experiment' : (code.indexOf('FCRB-') === 0 ? 'F.C.Real Bristol' : 'SOPHNET.');
        r.confidence = 'low';
        r.alerts.push({ level: 'warn', text: '旧形式（例: SOPH-189049）の可能性があります。数字と年の対応は実測1件のみで確認できていないため、年・シーズンは出しません。品番完全一致の横断検索で確認してください。' });
        r.checkpoints = ['2016年以前の形式・スポット品の例外範囲は未確認です', '接頭辞でライン判定（SOPH-/SPNT-=SOPHNET.、UE-=uniform experiment、FCRB-=F.C.Real Bristol）'];
        return finishPrice(r, currentPrice);
      }
      r.ok = false;
      r.error = '品番の形式が読み取れませんでした（例: SOPH-242120 / SPNT-252075 / UE-260032 / FCRB-252067）。';
      return r;
    }
  r.line = m[1] === 'UE' ? 'uniform experiment' : (m[1] === 'FCRB' ? 'F.C.Real Bristol' : 'SOPHNET.');
  if (m[2] === '00') {
    r.season = '継続・コラボ品（年は読めません）';
    r.confidence = 'medium';
  } else {
    r.season = (2000 + parseInt(m[2], 10)) + (m[3] === '0' ? 'SS' : 'AW');
    r.confidence = (m[1] === 'SOPH' || m[1] === 'UE') ? 'high' : 'medium';
    if (m[1] === 'SPNT') r.alerts.push({ level: 'info', text: 'SPNT-接頭辞は2025AWで確認（公式EC含む）。切替時期は未確認のため確度を下げています。' });
    if (m[1] === 'FCRB') r.alerts.push({ level: 'info', text: 'FCRB-（F.C.Real Bristol）は2025AWで確認。数字部分はSOPH/UEと同一規則と推定し、確度を下げています。' });
  }
  r.checkpoints = ['2016年以前の形式・スポット品の例外範囲は未確認です', '接頭辞でライン判定（SOPH-/SPNT-=SOPHNET.、UE-=uniform experiment、FCRB-=F.C.Real Bristol）'];
  return finishPrice(r, currentPrice);
}

/* White Mountaineering: [WM|BK|BC]YY7[1=SS/3=AW]カテゴリ連番（推論、
 * 実例多数で整合）。7の意味は不明。 */
const WM_LINES: Record<string, string> = { WM: 'White Mountaineering', BK: 'BLK White Mountaineering', BC: 'W.M.B.C', RW: 'White Mountaineering（RWライン）' };
export function parseWhiteMountaineering(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
  if (!code) return emptyResult('whitemountaineering', code, '品番を入力してください（例: WM2473511）');
  let r = baseResult('whitemountaineering', code, 'full');
  let m = code.match(/^(WM|BK|BC|RW)(\d{2})7([13])\d\d{2}$/);
  if (!m) {
    r.ok = false;
    r.error = '品番の形式が読み取れませんでした（例: WM2473511 / BK2573505）。コラボ品は相手側コードの場合があります。';
    return r;
  }
  r.line = WM_LINES[m[1]];
  const WM_CATEGORIES: Record<string, string> = { '2': 'ジャケット（推定）', '4': 'パンツ（推定）', '5': 'Tシャツ（推定）', '8': 'シューズ（推定）' };
  const wmCat = code.charAt(6);
  if (WM_CATEGORIES[wmCat]) r.item = WM_CATEGORIES[wmCat];
  r.season = (2000 + parseInt(m[2], 10)) + (m[3] === '1' ? 'SS' : 'AW') + '（品番からの推定）';
  r.confidence = 'medium';
  r.checkpoints = ['固定値「7」の意味は不明です。季節数字の次の桁がカテゴリ目安（2ジャケット/4パンツ/5Tシャツ/8シューズ、2025AW実例からの推定）です', '2015年以前・コラボ品は未確認です。BK/BCのシーズン読みは実例未検証のため推定表示です。新ライン（Repose Wear / Wair等）は品番体系未確認で未対応の可能性があります'];
  return finishPrice(r, currentPrice);
}

/* Moncler: スタイルコード先頭文字=シーズン年（A=2015〜K=2025、1文字/年で連続確認）、
 * 生産コード C-XXXX-YY-連番 のYY=生産年。生産年はシーズン年か前年が正常。 */
const MONCLER_SEASON_LETTERS: Record<string, number> = { A: 2015, B: 2016, C: 2017, D: 2018, E: 2019, F: 2020, G: 2021, H: 2022, I: 2023, J: 2024, K: 2025, L: 2026 }; // Lは2026SS/AW実測3件からの外挿・推定
export function parseMoncler(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
  let extra = String(extraRaw || '').toUpperCase().replace(/\s+/g, '');
  if (!code && !extra) return emptyResult('moncler', code, 'スタイルコード（例: G20931A00109）を入力してください');
  let r = baseResult('moncler', code || extra, 'full');
  r.line = 'MONCLER';
  let seasonYear: number | null = null;
  let m = code.match(/^([A-Z])\d{3}([0-9A-Z])/);
  const k2m = code.match(/^([A-Z])([12])-\d{3}-[0-9A-Z]{7}/);
  if (k2m && MONCLER_SEASON_LETTERS[k2m[1]]) {
    seasonYear = MONCLER_SEASON_LETTERS[k2m[1]];
    r.seasonCandidates = [seasonYear + (k2m[2] === '1' ? 'SS' : 'AW')];
    r.season = r.seasonCandidates[0] + '候補（' + k2m[1] + k2m[2] + '形式・推定）';
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: 'K2-093-9B00023形式は実測2件（いずれも2025年）のみのため、先頭文字=年・数字1=SS/2=AWは候補・推定に留めます。紙タグのシーズン表記と照合してください。' });
  } else if (m && MONCLER_SEASON_LETTERS[m[1]]) {
    seasonYear = MONCLER_SEASON_LETTERS[m[1]];
    const collabLetter = /[A-Z]/.test(m[2]);
    r.season = seasonYear + '年シーズン（先頭文字「' + m[1] + '」）';
    r.confidence = (m[1] === 'L' || collabLetter) ? 'low' : 'medium';
    r.seasonCandidates = collabLetter
      ? [(seasonYear - 1) + '年', seasonYear + '年', (seasonYear + 1) + '年', (seasonYear + 2) + '年']
      : [(seasonYear - 1) + '年', seasonYear + '年', (seasonYear + 1) + '年'];
    r.alerts.push({ level: 'warn', text: '先頭文字年と出品シーズン表記がずれる実例があります（J20911B56900は2023AW表記、コラボI209L8H00001は2025AW表記）。年候補: ' + r.seasonCandidates.join(' / ') + '。' + (m[1] === 'L' ? 'L=2026年は2026SS/AW実測3件からの外挿・推定です。' : '') });
    const monStructure = code.match(/^[A-Z]([12])09([13])([0-9A-Z])/);
    if (monStructure) {
      const ssaw = seasonYear + (monStructure[1] === '1' ? 'SS' : 'AW');
      r.seasonCandidates = [ssaw].concat(r.seasonCandidates);
      const MONCLER_CATEGORIES: Record<string, string> = { '1': 'アウター（目安）', '8': 'ジャージー（目安）', '9': 'ニット（目安）' };
      r.item = (monStructure[2] === '1' ? 'メンズ（ライン桁から・目安）' : 'ウィメンズ（ライン桁から・目安）') + (MONCLER_CATEGORIES[monStructure[3]] ? ' / ' + MONCLER_CATEGORIES[monStructure[3]] : '');
      r.alerts.push({ level: 'warn', text: '2桁目（1=SS/2=AW）からは' + ssaw + '候補が読めます（例: G20931A00109=2021AWウィメンズ・アウター）。ただし反例実測があるため候補表示に留め、繰越候補も含めて確認してください。' });
    }
    if (collabLetter) r.alerts.push({ level: 'warn', text: '4文字目が英字のコラボ変則コード（例: H209U1A00015M2368）のため、先頭文字からの年だけを推定表示しています。SS/AWは読めません。' });
  } else if (m) {
    r.alerts.push({ level: 'warn', text: '先頭文字「' + m[1] + '」は確認済み範囲（A=2015年〜L=2026年推定）の外です。外挿は推定になるため判定しません。2014年以前の形式も未確認です。' });
  } else if (/^\d[A-Z]\d{5}$/.test(code)) {
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: '短縮形（1A52400/1A00022/8I00009等）はスタイルコードのみで、この品番にシーズンは含まれていません（同じスタイルが複数年に使われます）。先頭文字付きフルコード（例: K20911A00022）や紙タグのシーズン表記を入力してください。' });
  } else if (/^\d[A-Z]\d{5}[0-9A-Z]{5}[0-9A-Z]{3}$/.test(code)) {
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: '連結形式（例: 1A00068 597YF 999）として受け付けていますが、先頭のシーズン文字が含まれていないため、この品番にシーズンは含まれていません。同じスタイルが複数年に使われます。先頭文字付きフルコード（例: K20911A00022）や紙タグのシーズン表記を入力してください。' });
  } else if (/^[12]09[0-9A-Z]{8,}$/.test(code)) {
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: '連結形式（例: 10918A0001984556001）として受け付けていますが、先頭のシーズン文字が欠けているため年は読めません。109/209部分だけでは年・SS/AWを断定しません。フルコード全体を入力してください。' });
  }
  let prod = (code + ' ' + extra).match(/C-[A-Z]{4}-(\d{2})-\d+/);
  if (prod) {
    let prodYear = 2000 + parseInt(prod[1], 10);
    r.alerts.push({ level: 'info', text: '生産コードの年: ' + prodYear + '年。' });
    if (seasonYear && (prodYear > seasonYear || prodYear < seasonYear - 1)) {
      r.alerts.push({ level: 'alert', text: '生産年（' + prodYear + '年）がシーズン年（' + seasonYear + '年）かその前年という正常範囲から外れています。ケアラベルのクローン等の不整合が疑われます。' });
      r.confidence = 'low';
    }
  }
  if (!m && !k2m && !prod && !/^\d[A-Z]\d{5}$/.test(code) && !/^[12]09[0-9A-Z]{8,}$/.test(code) && !/^\d[A-Z]\d{5}[0-9A-Z]{5}[0-9A-Z]{3}$/.test(code)) {
    r.ok = false;
    r.error = 'スタイルコードの形式が読み取れませんでした（例: G20931A00109）。生産コードは補助欄に（例: C-SCOM-18-2643）入れてください。';
    return r;
  }
  r.checkpoints = ['真正タグ世代（2009-2012 Certilogo織タグ／2013-2015頃 QR+ホログラム／2016〜 RFID+QR）と主張年代の整合', '2008年以降の個体に真正タグがないのは警告サイン（2008年以前は無くて正常）', 'コード照会が通ってもクローンがあるため、モデル名・カラー・シーズンまで一致するか確認してください', '出品表記の年がコードと1年ずれる例があります。SS商品で前年文字になる可能性は未検証です'];
  return finishPrice(r, currentPrice);
}

/* Burberry: 品番に日付なし。メインラベル表記で年代区分。
 * 日本ライセンス（BLUE/BLACK LABEL、三陽商会）は2015年6月終了。 */
export function parseBurberry(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let input = (String(codeRaw || '') + ' ' + String(extraRaw || '')).toUpperCase();
  if (!input.trim()) return emptyResult('burberry', '', 'メインラベルの表記を入力してください（例: BURBERRYS / BURBERRY PRORSUM / BLUE LABEL）');
  let r = baseResult('burberry', String(codeRaw || '').trim() || input.trim(), 'full');
    r.line = 'BURBERRY';
    const serialMatch = input.match(/\b(8[01]\d{5})(\d)?\b/);
    const serial = serialMatch ? parseInt(serialMatch[1], 10) : null;
    const serial8 = !!(serialMatch && serialMatch[2]);
    const serial40 = input.match(/\b40\d{6}\b/);
    const altSerial = /\b45\d{5}\b/.test(input);
    if (/BLUE LABEL/.test(input)) {
    r.line = 'BURBERRY BLUE LABEL（日本ライセンス・三陽商会）';
    r.season = '1996〜2015年春夏（日本限定ライセンス、2015年6月終了）';
    r.confidence = 'high';
    r.alerts.push({ level: 'warn', text: '日本ライセンス品は本国メインラインとは価格帯が異なります。2015年秋冬以降の後継「ブルーレーベル クレストブリッジ」はBurberryではありません。' });
  } else if (/BLACK LABEL/.test(input)) {
    r.line = 'BURBERRY BLACK LABEL（日本ライセンス・三陽商会）';
    r.season = '1998〜2015年春夏（日本限定ライセンス、2015年6月終了）';
    r.confidence = 'high';
    r.alerts.push({ level: 'warn', text: '日本ライセンス品は本国メインラインとは価格帯が異なります。後継「ブラックレーベル クレストブリッジ」はBurberryではありません。' });
  } else if (/PRORSUM/.test(input)) {
    r.line = 'BURBERRY PRORSUM（ランウェイ）';
    if (/BURBERRYS/.test(input)) {
      r.season = '1999年より前（S付き表記・PRORSUM併記）';
    } else {
      r.season = '1999〜2016年頃（ライン統合前）';
    }
    r.confidence = 'medium';
  } else if (/BURBERRYS/.test(input)) {
    r.season = '1999年より前（S付き表記）';
    r.confidence = 'medium';
    r.alerts.push({ level: 'info', text: '1999年の社名変更でSが取れました。それ以前の細分はラベルだけでは特定できません。' });
    } else if (serial40 && serial === null) {
      r.seasonCandidates = ['2026AW'];
      r.season = '2026AW候補（40始まり8桁・推定）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '40始まり8桁（40733751/40733761）は2026AW表記の実測2件のみです。年代下限や一般規則は未確認のため候補・推定に留め、メインラベル表記と合わせて確認してください。' });
    } else if (serial !== null) {
      if (serial >= 8016752 && serial <= 8033638) r.season = '2020〜2021年頃（連番レンジからの推定）';
      else if (serial > 8033638 && serial <= 8045532) r.season = '2021年頃（連番レンジからの推定）';
      else if (serial >= 8050927 && serial <= 8058584) r.season = '2022年頃（連番レンジからの推定）';
      else if (serial >= 8065126 && serial <= 8069999) r.season = '2023年頃（連番レンジからの推定）';
      else if (serial >= 8070000 && serial <= 8079999) r.season = '2023〜2024年頃（連番レンジからの推定）';
      else if (serial >= 8080000 && serial <= 8099999) r.season = '2024年頃（連番レンジからの推定）';
      else if (serial >= 8100000 && serial <= 8115999) r.season = '2025年頃（連番レンジからの推定）';
      else if (serial >= 8116000 && serial <= 8117999) { r.seasonCandidates = ['2025年', '2026年']; r.season = '2025〜2026年頃候補（連番境界・推定）'; }
      else if (serial >= 8118000 && serial <= 8139999) r.season = '2026年頃（連番レンジからの推定）';
      r.confidence = 'low';
      if (serial8 && r.season) {
        const y8 = r.season.match(/(20\d{2})/);
        if (y8) {
          const baseY = parseInt(y8[1], 10);
          r.seasonCandidates = [(baseY - 2) + '年', (baseY - 1) + '年', baseY + '年'];
          r.alerts.push({ level: 'warn', text: '8桁表記は先頭7桁の連番読みが外れる実例があります（80732111はFW21表記）。年候補を広げて表示しています: ' + r.seasonCandidates.join(' / ') + '。' });
        }
      }
      if (r.season) {
        const yrs = (r.season.match(/20\d{2}/g) || []).map(Number);
        if (yrs.length) r.seasonCandidates = (r.seasonCandidates || []).concat([(Math.max.apply(null, yrs) + 1) + '年', (Math.max.apply(null, yrs) + 2) + '年']);
      }
      r.alerts.push({ level: 'warn', text: r.season ? '80/81始まり連番は公式の日付コードではなく、出品実測のレンジからの推定です。8桁表記は先頭7桁で読んでいます。繰越・再販品では後年のシーズン表記になる実例があります（例: 8070279/8071854は2025AW表記のバッグ、8052537は2020AW表記）。繰越候補: ' + r.seasonCandidates.join(' / ') + '。境界付近・例外があり、SS/AWは読めません。メインラベル表記と合わせて確認してください。' : '80/81始まり連番ですが、実測レンジの外／境界の空白域のため年は出しません。メインラベル表記を入力してください。' });
    } else if (altSerial) {
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '45始まり7桁（4559xxx / 4563xxx / 4567xxx等）は2019〜2021年の出品例が混在する別系統のため、連番から年は出しません。メインラベル表記と合わせて確認してください。' });
    } else if (/THOMAS BURBERRY/.test(input)) {
    r.line = 'Thomas Burberry（旧ディフュージョン）';
    r.season = '年代は未検証（ライン名のみで判定しません）';
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: 'Thomas Burberryは旧ディフュージョンラインとして受け付けています。年代の裏付けが取れていないため、年は出しません。' });
  } else if (/\bBRIT\b/.test(input)) {
    r.line = 'BURBERRY BRIT（カジュアル）';
    r.season = '1999〜2016年頃（ライン統合前）';
    r.confidence = 'medium';
  } else if (/LONDON[,\s]+ENGLAND/.test(input)) {
    r.season = '2018〜2023年（サンセリフ大文字・TBモノグラム期）';
    r.confidence = 'medium';
  } else if (/騎士|ナイト|EQUESTRIAN/.test(input) && !/LONDON/.test(input)) {
    r.season = '2023年2月以降（新セリフ体＋騎士）の可能性';
    r.confidence = 'low';
  } else if (/LONDON/.test(input)) {
    r.season = '1999〜2018年（セリフ体BURBERRY＋LONDON）';
    r.confidence = 'medium';
  } else {
    r.alerts.push({ level: 'warn', text: 'ラベル表記が読み取れませんでした。品番だけでは年代を断定できません（80/81始まり連番は実測レンジ内のみ年頃の推定）。メインラベルの文字をそのまま入力してください。' });
  }
  r.alerts.push({ level: 'info', text: '境界前後は旧在庫販売のため±1年の許容が必要です。騎士ロゴ単体では年代は決まりません。' });
  r.checkpoints = ['日本ライセンス品（BLUE/BLACK LABEL）と本国メインラインの区別', 'シーズン（SS/AW）は品番・ラベルから読めません'];
  return finishPrice(r, currentPrice);
}

/* Loewe: バッグ6桁コードの中央2桁=推定製造年（公式未確認）。
 * アナグラム新旧境界は2013/14年頃。 */
export function parseLoewe(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').replace(/[\s-]/g, '');
  let extra = String(extraRaw || '');
  if (!code && !extra) return emptyResult('loewe', code, 'バッグ内側の6桁コードを入力してください（例: 262305）');
  let r = baseResult('loewe', code || extra, 'partial');
  r.line = 'LOEWE';
  let m = code.match(/^\d{2}(\d{2})\d{2}$/);
  if (m) {
    const yyLoewe = parseInt(m[1], 10);
    if (yyLoewe <= 27 || yyLoewe >= 90) {
      let year = yyLoewe <= 27 ? 2000 + yyLoewe : 1900 + yyLoewe;
      r.season = year + '年頃製造（中央2桁からの推定・公式未確認）';
      r.confidence = 'low';
      if (year < 2007) r.alerts.push({ level: 'warn', text: '2007年頃より前はこの読み方の裏付けが弱いとされます（270607=2006年の実例はあります）。1990年代以前は6桁コード自体がない個体も多いとされます。' });
    } else {
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '中央2桁「' + m[1] + '」は妥当な製造年の範囲に合わないため、年は出しません。6桁コードの読み違いか、中央2桁=年という読み方自体が当てはまらない個体の可能性があります（公式未確認の読み方です）。' });
    }
  } else if (/^[A-Z]\d{3}[A-Z]\d{2}[A-Z]\d{2}$/.test(code) || /^[HS]\d{7,}[A-Z]{2}\d{2}$/.test(code)) {
    r.alerts.push({ level: 'warn', text: 'この品番にシーズンは含まれていません（衣類・バッグの型番に年代コードはありません）。バッグは内側の6桁コード、衣類はケアタグの平文年を確認してください。' });
  } else {
    r.alerts.push({ level: 'warn', text: '6桁コードが読み取れませんでした。古い個体・限定品には6桁自体がない場合があり、欠如は偽物の証拠になりません。型番（A510S21X02等）はモデル名で個体コードではありません。' });
  }
  if (/旧ロゴ|MADRID 1846/.test(extra)) r.alerts.push({ level: 'info', text: '旧アナグラム（細い字形・W交差・MADRID 1846刻印）は2013/14年頃の描き直し以前の特徴とされます。Anderson期モデルに旧ロゴは矛盾サインです。' });
  r.checkpoints = ['同じ番号が複数の正規品に存在し、個体固有のシリアルではありません', 'シーズン（SS/AW）は読めません'];
  return finishPrice(r, currentPrice);
}

/* Givenchy: 旧衣類形式は先頭2桁=年、現行10文字はライン/カテゴリのみで
 * 年代なし。バッグ刻印の年読みは未確認のため使わない。 */
const GIVENCHY_LINES: Record<string, string> = { M: 'メンズRTW', W: 'ウィメンズRTW', B: 'バッグ／小物', H: 'シューズ' };
const GIVENCHY_CATEGORIES: Record<string, string> = { '71': 'Tシャツ', J0: 'スウェット／パーカー', '60': 'シャツ', '61': 'シャツ', '50': 'パンツ', '51': 'パンツ', '90': 'ニット', '00': 'ジャケット', '01': 'ジャケット', C0: 'コート' };
export function parseGivenchy(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
  let extra = String(extraRaw || '');
  if (!code && !extra) return emptyResult('givenchy', code, 'ケアラベル品番を入力してください（例: BM71333Y6B / 12S7242651）');
  let r = baseResult('givenchy', code || extra, 'partial');
  r.line = 'GIVENCHY';
  let m: RegExpMatchArray | null;
  if ((m = code.match(/^B([MWBH])([A-Z0-9]{2})[A-Z0-9]{6}(?:\d{3})?$/))) {
    r.line = 'GIVENCHY ' + (GIVENCHY_LINES[m[1]] || '');
    r.item = GIVENCHY_CATEGORIES[m[2]] ? GIVENCHY_CATEGORIES[m[2]] + '（推定）' : null;
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: 'この品番にシーズンは含まれていません（2018年頃以降の現行形式とされ、ライン／カテゴリのみ読めます）。ケアタグの年入り表記があれば入力してください。' });
  } else if ((m = code.match(/^(\d{2})([SFJ])\d{7}$/))) {
    const gYear = 2000 + parseInt(m[1], 10);
    r.seasonCandidates = [gYear + (m[2] === 'S' ? 'SS' : 'AW')];
    r.season = gYear + '年コレクション（旧形式・先頭2桁）';
    r.confidence = 'medium';
    r.alerts.push({ level: 'warn', text: '旧形式の3文字目（S=SS、F/J=AW）は実測12件と整合しますが公式規則ではないため、シーズンは候補・推定に留めます: ' + r.seasonCandidates[0] + '。' });
  } else if (/^[A-Z]{2}[A-Z]?\d{4}$/.test(code) || /^[A-Z]{2}[A-Z]\d{4}$/.test(code)) {
    r.item = 'バッグ内側刻印の可能性（例: EF0511 / XQB1117）';
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: 'バッグ内側刻印形式として受け付けています。一部ガイドの週/年交錯読みは公式未公開で、当てはまらない正規品があるため（EF0511等）、年代判定には使っていません。この品番にシーズンは含まれていません。' });
  } else if (/^[BGW][A-Z0-9]{7,}$/.test(code) || /^[A-Z]\d{4}$/.test(code) || /^GA[A-Z]?\d{4}$/.test(code)) {
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: 'この形式の品番にシーズンは含まれていません（現行形式・小物・バッグ刻印等。同じ接頭辞が複数シーズンに使われる実例があります）。ケアタグの年入り表記があれば入力してください。バッグ内側刻印の年読み（週/年）は公式未確認のため年代判定には使っていません。' });
  } else {
    r.alerts.push({ level: 'warn', text: '衣類品番の形式が読み取れませんでした。この品番にシーズンは含まれていない可能性があります。バッグ内側刻印の年読み（週/年）は公式未確認で全個体に当てはまらないため、年代判定には使っていません。ケアタグの年入り表記を入力してください。' });
  }
  if (/サードカルチャー/.test(extra)) r.alerts.push({ level: 'info', text: '輸入者「(株)サードカルチャー」は2014年頃までの表記とされます。現行コードとの組み合わせは矛盾サインです。' });
  if (/LVMH/.test(extra.toUpperCase())) r.alerts.push({ level: 'info', text: '輸入者LVMH系表記は2015年頃以降とされます。' });
  r.checkpoints = ['カテゴリ／ライン表は鑑定業者の観察ベースです', 'モデル番号はシーズンをまたいで継続するため、現行コードから年代は出ません'];
  return finishPrice(r, currentPrice);
}

/* Off-White: 近年コードの [FS]YY シーズン部分＋ネックラベル世代。
 * 継続品は例外。2013©表記は年代を示さない。 */
export function parseOffWhite(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
  let extra = String(extraRaw || '');
  if (!code && !extra) return emptyResult('offwhite', code, '品番を入力してください（例: 44MAA120F26J008001）');
  let r = baseResult('offwhite', code || extra, 'partial');
  r.line = 'Off-White';
  let m = code.match(/([FS])(\d{2})/);
  const tMatch = code.match(/T(\d{2})[A-Z]{3}\d{3}/);
  if (/C99[A-Z]{3}\d{3}/.test(code)) {
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: 'C99形式は継続品コードとみられ、シーズンは含まれていません（2022SS/2022AW/2025AW/2026AW表記の実例があります）。' });
  } else if (m && parseInt(m[2], 10) >= 13 && parseInt(m[2], 10) <= 30) {
    if (m[1] === 'S') {
      const y = 2000 + parseInt(m[2], 10);
      r.seasonCandidates = [y + 'SS', y + 'AW'];
      r.season = y + 'SS / ' + y + 'AW（コード内S表記・候補）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: 'S+年表記はSSとは限らず、FW掲載の実例があります（OMCA206S22…はFW22）。候補として扱ってください。継続販売品は別の文字が入る例外もあります。' });
    } else {
      const owYear = 2000 + parseInt(m[2], 10);
      r.seasonCandidates = [owYear + 'AW', (owYear + 1) + 'AW'];
      r.season = owYear + 'AW（コード内シーズン表記・繰越候補あり）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '継続販売（キャリーオーバー）で翌年表記になる実例があります（OMNB123F25…は2026AW表記）。候補: ' + r.seasonCandidates.join(' / ') + '。デザインのシーズンと合うかの矛盾検出に使ってください。' });
    }
  } else if (code.match(/^[A-Z]{4}\d{3}E(\d{2})/) && parseInt(code.match(/^[A-Z]{4}\d{3}E(\d{2})/)![1], 10) >= 13 && parseInt(code.match(/^[A-Z]{4}\d{3}E(\d{2})/)![1], 10) <= 30) {
    const eYear = 2000 + parseInt(code.match(/^[A-Z]{4}\d{3}E(\d{2})/)![1], 10);
    r.seasonCandidates = [eYear + '年'];
    r.season = eYear + '年候補（旧形式E+年・季節未確定、推定）';
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: '旧形式コード（例: OMBB034E18）のE+年は年候補として読んでいます。Eの意味（Fall系か）は未検証のため、SS/AWは出しません。' });
  } else if (tMatch && parseInt(tMatch[1], 10) >= 13 && parseInt(tMatch[1], 10) <= 30) {
    const ty = 2000 + parseInt(tMatch[1], 10);
    r.seasonCandidates = [ty + 'SS'];
    r.season = ty + 'SS候補（T形式・推定）';
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: 'T+年形式（例: OMAA027T23JER020=2023SS）は実例1件のみのため、候補として扱ってください。' });
  } else {
    r.alerts.push({ level: 'warn', text: 'この形式の品番にシーズンは含まれていません（F25/S26等のシーズン表記が読み取れませんでした。G21等の数字を年と読む規則は認められていません）。紙タグ・ケアタグのシーズン表記を入力してください。' });
  }
  if (/MAIN LABEL.*緑|緑.*MAIN LABEL/.test(extra)) r.alerts.push({ level: 'info', text: '緑のMAIN LABELタグはFW16以降の特徴とされます。' });
  if (/MAIN LABEL.*灰|灰.*MAIN LABEL|グレー/.test(extra)) {
    r.alerts.push({ level: 'info', text: '灰色のMAIN LABELタグはFW20以降の特徴とされます。' });
    const owY = r.season ? parseInt(r.season.slice(0, 4), 10) : null;
    if (owY && owY < 2020) r.alerts.push({ level: 'alert', text: '灰色MAIN LABEL（FW20以降）とコード年（' + owY + '年）が矛盾します。タグの組み合わせを確認してください。' });
  }
  r.checkpoints = ['ラベルの「2013©」は全シーズン共通で年代を示しません', 'Certilogo照会が通っても真正証明にはなりません（正規ラベル移植の報告あり）', '接頭辞のカテゴリ傾向（OMBB=パーカー等）はサンプル不足のため判定に使っていません'];
  return finishPrice(r, currentPrice);
}

/* nonnative: NN-カテゴリ+コレクション番号2桁+連番。48th=SS2026起点。
 * 奇数=Autumn、偶数=Winter&Spring。古い番号は推定。 */
export function parseNonnative(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
  if (!code) return emptyResult('nonnative', code, '品番を入力してください（例: NN-JU4752）');
  let r = baseResult('nonnative', code, 'partial');
  r.line = 'nonnative';
  let m = code.match(/^NN-?([A-Z]{1,2})(\d{2})\d{2}$/);
  if (!m) {
    if (/^UN-[A-Z]\d{4}$/.test(code) || /^UN-[A-Z]\d{2}\d{2}$/.test(code)) {
      r.line = 'nonnative × UNDERCOVER（UN形式・推定）';
      r.alerts.push({ level: 'warn', text: 'UN形式（例: UN-J0202 / UN-F4851）はUNDERCOVERコラボ品の品番と推定されます。数字部分からシーズンは読めないため、年代は断定しません。' });
      r.checkpoints = ['コラボタグ・相手ブランド表記の有無', '通常ラインとして出品されていないか'];
      return finishPrice(r, currentPrice);
    }
    if (/^[0-9A-Z]{6,7}$/.test(code)) {
      r.line = 'nonnative コラボ品番の可能性（推定）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: 'コラボ相手側の品番形式（0A6BK8=Timberland系、F910920=asics系等の実例）として受け付けていますが、この品番にシーズンは含まれていません。nonnative側の品番（NN-JU4752等）や紙タグのシーズン表記を確認してください。' });
      r.checkpoints = ['コラボタグ・相手ブランド側の表記と合わせて確認してください'];
      return finishPrice(r, currentPrice);
    }
    r.ok = false;
    r.error = '品番の形式が読み取れませんでした（例: NN-JU4752 / NN-P4625）。';
    return r;
  }
  const coll = parseInt(m[2], 10);
    // 実測: 38th=2020AW / 40th=2021AW / 41th=2022SS / 42th=2022AW / 43th=2023AW / 46th=2025SS / 47th=2025AW
    // 42th以前は従来の48th=2026SS起点換算より1シーズン前、43th以降は48th起点のまま。
    let idx = 2026 * 2 + (coll - 48);
    if (coll <= 42) idx -= 1;
    const year = Math.floor(idx / 2);
    const season = idx % 2 === 0 ? 'SS' : 'AW';
    const observed = [38, 40, 41, 42, 43, 46, 47, 48, 49].indexOf(coll) >= 0;
    if (coll <= 42) {
      r.season = coll + 'th Collection（' + year + season + '以降・導入シーズンの推定）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '40th前後の品番は導入後も継続販売される実例が多く（NN-F4053 / NN-JU4051 / NN-JU4052 / NN-F4055は公式2023AWページ掲載、NN-F4251も2023AW掲載）、表示シーズンは導入シーズンの下限推定です。購入・販売シーズンとは限りません。' });
    } else {
      r.season = coll + 'th Collection（' + year + season + '・推定）';
      r.confidence = observed ? 'medium' : 'low';
      r.alerts.push({ level: 'warn', text: 'コレクション番号とシーズンの対応は出品実測（43th=2023AW / 46th=2025SS / 47th=2025AW）と、デザイナー本人の「2026SSが48回目、次AWが49回目」という明言で裏付けられています。継続販売で±1シーズン以上ずれる可能性があります。' + (observed ? '' : 'この番号自体は実測がなく補間・外挿です。') });
    }
    r.alerts.push({ level: 'info', text: 'nonnativeのシーズン運用はAutumn／Winter&Springで、通常のSS/AWと半季ずれる場合があります。' });
    r.checkpoints = ['カテゴリ文字（JU=ジャケット系/P=パンツ等）は推定のため判定に使っていません', 'コレクション番号対応は実測表からの推定で、例外品番があり得ます'];
  return finishPrice(r, currentPrice);
}

/* Fear of God / ESSENTIALS: ESSENTIALSは英字直後の2桁=年のみ。
 * シーズンはコードから確定できない。 */
export function parseFearOfGod(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
  if (!code) return emptyResult('fearofgod', code, '品番を入力してください（例: 192SP252052F）');
  let r = baseResult('fearofgod', code, 'partial');
  let m: RegExpMatchArray | null;
  if ((m = code.match(/^(\d{3})[A-Z]{2}(\d{2})\d{4}([A-Z])/))) {
    const FOG_CATEGORIES: Record<string, string> = { '192': '大人フリーストップス', '125': 'Tシャツ', '130': 'スウェットパンツ', '160': 'ショーツ', '785': 'キッズ' };
    r.line = m[1] === '785' ? 'Fear of God ESSENTIALS キッズ（推定）' : 'Fear of God ESSENTIALS';
    r.item = FOG_CATEGORIES[m[1]] ? FOG_CATEGORIES[m[1]] + '（先頭3桁から・推定）' : null;
    const fogYear = 2000 + parseInt(m[2], 10);
    r.seasonCandidates = [fogYear + '年', (fogYear + 1) + '年'];
    r.season = fogYear + '年導入推定（年のみ・シーズンは特定不可、繰越候補あり）';
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: '英字部分（SP/HO等）はシーズン記号ではなく、SS/FWはコードから確定できません。繰越・発売年ずれで翌年表記になる実例があります（192BT246260F=2025SS表記、192HO256861F=2026AW表記、192BT224020F=2023年発売）。年候補: ' + r.seasonCandidates.join(' / ') + '。' });
  } else if ((m = code.match(/^FG(\d{2})(FW|SS)/))) {
    r.line = 'Fear of God（メインライン）';
    r.season = (2000 + parseInt(m[1], 10)) + (m[2] === 'FW' ? 'AW' : 'SS') + '（要裏取り）';
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: 'メインラインのFG+年+FW/SS形式は実例が少なく要裏取りです。コレクション番号制との関係も未確認です。' });
  } else if (/^FGE\d+[A-Z]{3}$/.test(code)) {
    r.line = 'Fear of God（シューズ等の別体系・推定）';
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: 'FGE形式（FGE2808006EVA等の実例）として受け付けていますが、この品番にシーズンは含まれていません。紙タグ・箱のシーズン表記を確認してください。' });
  } else {
    r.ok = false;
    r.error = '品番の形式が読み取れませんでした（例: 192SP252052F）。初期ESSENTIALS（2018〜2020年）の形式は未確認です。';
    return r;
  }
  r.checkpoints = ['先頭3桁カテゴリ（192フリース/125Tシャツ/130スウェットパンツ/160ショーツ/785キッズ）は実例からの推定です', '末尾英字（F/K等）の意味は未確定のため判定に使っていません。真ん中の2文字（SP/SU/HO等）でもSS/AWは決まりません'];
  return finishPrice(r, currentPrice);
}

/* VETEMENTS: [性別][SS/AH/H]YYカテゴリ連番（デムナ期）。
 * タグにも仏語シーズン表記。現行期は未確認。 */
export function parseVetements(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
  let extra = String(extraRaw || '').toUpperCase();
  if (!code && !extra) return emptyResult('vetements', code, '品番を入力してください（例: MSS18TR54 / MH17JA11）');
  let r = baseResult('vetements', code || extra, 'partial');
  r.line = 'VETEMENTS';
  let m = code.match(/^[MWU](SS|AH|SW|H)(\d{2})([A-Z]{2})\d+$/);
  const VETEMENTS_CATEGORIES: Record<string, string> = { TR: 'パンツ（推定）', JA: 'ジャケット（推定）' };
  if (m && VETEMENTS_CATEGORIES[m[3]]) r.item = VETEMENTS_CATEGORIES[m[3]];
  let plain = (code + ' ' + extra).match(/(HIVER|ETE|ÉTÉ|AUTOMNE-HIVER)\s?(20\d{2})/);
  if (m) {
    let year = 2000 + parseInt(m[2], 10);
    if (m[1] === 'AH' || m[1] === 'SW') {
      r.seasonCandidates = [(year - 1) + 'AW', year + 'AW'];
      r.season = (year - 1) + 'AW / ' + year + 'AW（' + m[1] + year + '形式・候補）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: m[1] + '形式の年はコレクション年より1年大きくずれる実例があります（MAH18TR31=2017AW、UAH19TR321=2018AW、USW21LS018=2020AW）。候補として扱い、タグの仏語シーズン表記と照合してください。' });
    } else {
      r.season = year + (m[1] === 'SS' ? 'SS' : 'AW');
      r.confidence = year <= 2020 ? 'medium' : 'low';
      if (year > 2020) r.alerts.push({ level: 'warn', text: 'デムナ退任後（SS20以降）のコード形式が同ルールかは未確認のため推定表示です。' });
    }
  } else if (plain) {
    r.season = plain[2] + (/ETE|ÉTÉ/.test(plain[1]) ? 'SS' : 'AW') + '（タグ明記）';
    r.confidence = 'medium';
  } else if (/^26[12]669/.test(code)) {
    r.seasonCandidates = ['2026AW'];
    r.season = '2026AW（261669/262669接頭辞の実測5件からの候補・推定）';
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: '261669/262669で始まる数字主体コードは2026AW表記の実例が5件ありますが、数字の意味は未解明です。候補としてのみ扱い、ネックタグの仏語シーズン表記と照合してください。' });
  } else if (/^[A-Z]{2}\d{2}[A-Z]{2}\d{3}[A-Z0-9]*$/.test(code) || /^[A-Z]{3}\d{2}[A-Z]{2}\d{3}[A-Z0-9]*$/.test(code)) {
    r.confidence = 'low';
    r.alerts.push({ level: 'warn', text: 'この形式の品番にシーズンは含まれていません（UA52が2021AWと2022AW、65系が2024AWと2026AWに跨る等、数字から年は読めません）。ネックタグの仏語シーズン表記（HIVER/ETE等）を入力してください。' });
  } else {
    r.alerts.push({ level: 'warn', text: '品番形式もタグのシーズン表記（HIVER/ETE等）も読み取れませんでした。この品番にシーズンは含まれていない可能性があります。ネックタグの仏語シーズン表記を入力してください。' });
  }
  if (m && plain) {
    const plainSeason = plain[2] + (/ETE|ÉTÉ/.test(plain[1]) ? 'SS' : 'AW');
    if (r.season && !r.season.includes(plainSeason)) r.alerts.push({ level: 'alert', text: '品番コードのシーズン（' + r.season + '）とネックタグ仏語表記（' + plainSeason + '）が食い違います。タグの組み合わせを確認してください。' });
  }
  if (/DEMNA/.test(extra)) r.alerts.push({ level: 'info', text: 'タグ裏面のDEMNA GVASALIA表記はデムナ期の特徴とされます。' });
  r.checkpoints = ['ネックタグの仏語シーズン・ライン表記（POUR HOMME/OUTERWEAR/TRICOTS等）と品番の整合', 'コード一致は真贋の証明になりません（実在コードのコピー報告あり）'];
  return finishPrice(r, currentPrice);
}

/* FACETASM: 近年SKUの YYSS-/YYAW- 接頭辞のみ読む。旧コードは
 * カテゴリ判定のみで年代なし。 */
export function parseFacetasm(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').toUpperCase().trim().replace(/\s+/g, '-');
  if (!code) return emptyResult('facetasm', code, '品番を入力してください（例: 23SS-ABH-TEE-U08 / BQ-JK-M05）');
  let r = baseResult('facetasm', code, 'partial');
  r.line = 'FACETASM';
  let m = code.match(/^(\d{2})(SS|AW)-/);
  if (m) {
    r.season = (2000 + parseInt(m[1], 10)) + m[2] + '（SKU接頭辞）';
    r.confidence = 'medium';
    r.alerts.push({ level: 'info', text: 'シーズン接頭辞がタグ印字か小売側SKUかは未確認です。タグ写真で裏取りしてください。' });
  } else if (/^[A-Z0-9]{2,4}-(JK|CO|SH|SW|TEE|PT|KN)-/.test(code)) {
    const catM = code.match(/-(JK|CO|SH|SW|TEE|PT|KN)-/);
    const FACETASM_CATEGORIES: Record<string, string> = { JK: 'ジャケット', CO: 'コート', SH: 'シャツ', SW: 'スウェット', TEE: 'Tシャツ', PT: 'パンツ', KN: 'ニット' };
    if (catM) r.item = FACETASM_CATEGORIES[catM[1]] + '（推定）';
    const FACETASM_SERIES: Record<string, string> = { NAT: '2025SS', KR: '2024AW', SRO: '2024SS' };
    const series = code.split('-')[0];
    if (FACETASM_SERIES[series]) {
      r.seasonCandidates = [FACETASM_SERIES[series]];
      r.season = FACETASM_SERIES[series] + '候補（シリーズ記号「' + series + '」からの推定）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '先頭のシリーズ記号はシーズンごとの記号とみられ、「' + series + '」は' + FACETASM_SERIES[series] + 'の実例に集中しています（NAT-JK-M12、KR-PT-M01、SRO-PT-M09等）。ただし記号が再利用される場合もあるため候補・推定として扱い、タグと照合してください。' });
    } else {
      r.alerts.push({ level: 'warn', text: '旧来コードの先頭シリーズ記号からは年代を出しません。同じ記号が複数年に現れる実例があります（RBは2018SSと2020AWの両方）。カテゴリ判定のみ可能で、年代はモデル名検索とタグで補ってください。' });
    }
  } else {
    r.ok = false;
    r.error = '品番の形式が読み取れませんでした（例: 23SS-ABH-TEE-U08 / BQ-JK-M05）。';
    return r;
  }
  r.checkpoints = ['サイズ表記（00/3/4/5等）の変遷と主張年代の整合', '旧コードの先頭文字（素材・シリーズ記号と推定）は年代判定に使っていません'];
  return finishPrice(r, currentPrice);
}

/* チェックポイント型（第4弾）: 年デコーダーは作らない */
export function parseFendi(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let input = (String(codeRaw || '') + ' ' + String(extraRaw || '')).toUpperCase();
  if (!input.trim()) return emptyResult('fendi', '', 'タグ世代を入力してください（例: ホログラム / RFID / S.A.S.）');
  let r = baseResult('fendi', String(codeRaw || '').trim() || input.trim(), 'partial');
  r.line = 'FENDI';
  const serialF = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
  if (/^[A-Z0-9-]{15,17}$/.test(serialF) && /\d/.test(serialF) && /[A-Z]/.test(serialF)) {
    r.item = 'シリアル形式（15〜17文字）として整合';
    r.alerts.push({ level: 'warn', text: 'シリアル形式（例: 8BH185-68B-168-3355）として受け付けていますが、シリアルから年を読む公式表はなく、年読み説は資料間で割れるため年代は出しません。形式整合のみの確認です。' });
  }
  if (/PEEKABOO/.test(input) && /S\.A\.S|ホログラム/.test(input)) r.alerts.push({ level: 'alert', text: 'Peekabooは2009年発売のため、それ以前のタグ世代（S.A.S./ホログラム初期）とは矛盾する可能性があります。' });
  if (/BAGUETTE/.test(input) && /RFID/.test(input)) r.alerts.push({ level: 'info', text: 'Baguetteは1997年オリジナルと2019年再販があり、RFID付きは再販側の可能性を確認してください。' });
  if (/S\.A\.S/.test(input)) { r.season = '概ね2000年頃以前（FENDI S.A.S. ROMAプレート・出典未確認）'; r.confidence = 'low'; }
  else if (/RFID|チップ/.test(input)) { r.season = '2010年頃以降（RFIDチップ入り布タグ）'; r.confidence = 'low'; }
  else if (/ホログラム/.test(input)) { r.season = '2003年末〜2010年代初頭（ホログラムステッカー）'; r.confidence = 'low'; }
  else r.alerts.push({ level: 'warn', text: 'タグ世代が読み取れませんでした。シリアルから年を読む説は実証が割れるため、年代判定には使っていません。' });
  r.checkpoints = ['タグ世代とモデル発売年の整合（例: 1997年オリジナルBaguetteにRFIDは矛盾、2019年再販には付きます）', '移行期（2010〜2013/14年頃）はホログラムとRFIDが両方付く正規品もあります', 'Peekaboo（2009年〜）・Baguette再販（2019年〜）等、モデル発売年が下限情報になります'];
  return finishPrice(r, currentPrice);
}
export function parseValentino(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let input = (String(codeRaw || '') + ' ' + String(extraRaw || '')).toUpperCase();
  if (!input.trim()) return emptyResult('valentino', '', '内側タグ表記を入力してください（例: BL-L122NAP0）');
  let r = baseResult('valentino', String(codeRaw || '').trim() || input.trim(), 'partial');
  r.line = 'Valentino Garavani';
  if (/MARIO/.test(input)) r.alerts.push({ level: 'warn', text: 'Mario Valentinoは無関係の別会社です。Valentino Garavaniとして出品されていないか確認してください。' });
  if (/REDVALENTINO|RED VALENTINO/.test(input)) r.line = 'REDValentino（別ライン）';
  let m = input.match(/-([A-Z])(\d{3})([A-Z]{3})/);
  const hang = input.match(/\bL?([WY])\d?([A-Z])(\d{4})([A-Z]{3})\b/);
  if (hang) {
    r.item = '下げ札品番: ' + (hang[1] === 'W' ? 'ウィメンズ' : 'メンズ') + ' / ' + (hang[2] === 'B' ? 'バッグ' : hang[2] === 'P' ? '革小物' : 'カテゴリ「' + hang[2] + '」') + ' / モデル「' + hang[3] + '」/ 素材「' + hang[4] + '」';
    r.alerts.push({ level: 'info', text: '下げ札品番（例: LW0B0122NAP）を分解しています。シリアル・デートコードは存在せず、年代は読めません。' });
    if (m) {
      const innerModel = m[2];
      const hangModel = hang[3].slice(1);
      if (innerModel === hangModel && m[3] === hang[4]) r.alerts.push({ level: 'info', text: '内タグと下げ札でモデル/素材が一致しています（整合性チェックであり真贋保証ではありません）。' });
      else r.alerts.push({ level: 'alert', text: '内タグ（モデル' + innerModel + '/素材' + m[3] + '）と下げ札（モデル' + hangModel + '/素材' + hang[4] + '）が一致しません。組み合わせを確認してください。' });
    }
  } else if (m) r.alerts.push({ level: 'info', text: 'モデル番号「' + m[2] + '」・素材コード「' + m[3] + '」が読めます。下げ札のアーティクルコードとモデル/素材が一致するか確認してください。シリアル・デートコードは存在せず、年代は読めません。' });
  else r.alerts.push({ level: 'warn', text: '内側タグ形式が読み取れませんでした。タグ自体がない正規品も多く、欠如は偽物の証拠になりません。' });
  r.checkpoints = ['番号付き真正カードは原則付属しません（2022年Pink PP等の例外あり）', '現行品はNFCチップ内蔵とされますが開始年は特定できていません'];
  return finishPrice(r, currentPrice);
}
export function parseThomBrowne(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let input = (String(codeRaw || '') + ' ' + String(extraRaw || '')).trim();
  if (!input) return emptyResult('thombrowne', '', '品番を入力してください（例: MJC001A 00626 415）');
  let r = baseResult('thombrowne', String(codeRaw || '').trim() || input, 'partial');
  r.line = 'THOM BROWNE';
  const tbCat: Record<string, string> = { MJC: 'ジャケット／スポーツコート（推定）', FJC: 'ジャケット（推定）', MOC: 'コート（推定）', MSC: 'シャツ（推定）', MTT: 'Tシャツ（推定）', MKN: 'ニット（推定）', MTC: 'パンツ（推定）' };
  const tbM = input.toUpperCase().replace(/\s+/g, '').match(/^([A-Z]{3})\d{3}[A-Z]?(?:-(\d{5})-(\d{3})|(\d{5})?(\d{3})?)/);
  if (/^[A-Z]{3}\d{3}[A-Z]-/.test(input.toUpperCase().replace(/\s+/g, ''))) r.alerts.push({ level: 'info', text: '公式ハイフン形式（例: MJC001A-F0920-001）として受け付けています。空白区切り形式とは構造が異なるため、中間コードを素材と断定しません。' });
  if (tbM && tbCat[tbM[1]]) r.item = tbCat[tbM[1]];
  if (tbM && (tbM[2] || tbM[4])) r.alerts.push({ level: 'info', text: '中間の数字列は素材コード、末尾3桁はカラーコードと推定されます（例: MJC001A 00626 415。MJC001Aは25SSも26SSも同じ品番の実例があります）。同一モデルでも素材・カラーで相場が分かれるため、品番全体で横断検索してください。' });
  r.alerts.push({ level: 'warn', text: '品番の公開解読表は見つからなかったため、年代・シーズンは判定しません。定番モデル（MJC001A等）は同品番で複数年にわたり販売されます。品番は同一品番の出品比較（横断検索）に使ってください。' });
  r.checkpoints = ['ケアラベルの形式（多言語レイアウト＋見慣れない品番形式は不整合サインとされます）', 'ジップ前立て内側パッチ（THOM BROWNE / NEW YORK / サイズ）の有無', 'サイズ表記は独自スケール（0〜7等）で年代とは無関係です'];
  return finishPrice(r, currentPrice);
}
export function parseHyke(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  let code = String(codeRaw || '').replace(/\s+/g, '');
  if (!code) return emptyResult('hyke', code, '品番を入力してください（例: 17461）');
  let r = baseResult('hyke', code, 'partial');
  r.line = 'HYKE';
  const hykeM = code.match(/^(\d{5})(?:-(\d{3,4}))?$/);
  if (hykeM) {
    r.item = hykeM[1] === '17461' ? '17461 = N/C TYPE M-65 FIELD COAT（代表モデル）' : 'モデル番号 ' + hykeM[1];
    if (hykeM[2]) r.alerts.push({ level: 'info', text: 'ハイフン後の「' + hykeM[2] + '」は色番付き表記（例: 17461-0101）として受け付けています。色番から年代は読めません。' });
  }
  r.alerts.push({ level: 'warn', text: 'HYKEの品番（5桁数字）には年・シーズンを表す桁が見当たらず、年代は解読できません。「24AW」等は出品者・小売のシーズン表記で品番の一部ではありません。品番完全一致の横断検索とモデル名で判定してください。' });
  r.checkpoints = ['同品番が複数シーズンで再販される実例があります（17461=N/C TYPE M-65 FIELD COATは2025SSと2026SSの両方で掲載）。出品者のシーズン表記は品番では裏付けできません', '別注品は小売側コード（UAの1555-599-xxxx等）が前面に出るためブランド品番と混同しないでください', '定番コートは中古でも相場レンジ上限を超える実例があります（17461中古46,970円例）。価格判定は横断検索を優先してください', '下げ札のシーズン印字有無は未確認です'];
  return finishPrice(r, currentPrice);
}


type BrandParser = (
  code: string,
  extra?: string,
  currentPrice?: number | null,
) => ParseResult;

  /* ============ 2026-12-17 ブランド拡張（第5弾・検証反映） ============
   * 調査部品 b1（欧州）/ b2（アウトドア）/ b3（国内・デニム）に基づく。
   * 公式デコード表は未公開で、シーズン明記実例の照合による推論を含む。
   * コード一致は真贋の証明ではなく、コードなしも減点材料にしない。 */
  function cpBrand(brand: BrandId, label: string, codeRaw: string, extraRaw: string | undefined, currentPrice: number | null | undefined, item: string | null, season: string | null, confidence: 'high' | 'medium' | 'low', alertText: string, checkpoints: string[]): ParseResult {
    let code = String(codeRaw || '').trim();
    let r = baseResult(brand, code || String(extraRaw || '').trim(), 'partial');
    r.line = label;
    r.item = item || null;
    r.season = season || null;
    r.confidence = confidence || 'low';
    if (alertText) r.alerts.push({ level: 'warn', text: alertText });
    r.alerts.push({ level: 'info', text: 'コードの一致は真贋の証明にはなりません（実在コードはコピー可能です）。コードがないこと自体も減点材料にはしません。' });
    r.checkpoints = (checkpoints || []).length >= 2 ? checkpoints : (checkpoints || []).concat(['タグ・素材表示・縫製など複数要素で総合判断してください（単一要素では真贋を断定できません）']);
    return finishPrice(r, currentPrice);
  }
  function errBrand(brand: BrandId, code: string, error: string): ParseResult {
    let r = baseResult(brand, code, 'partial');
    r.ok = false;
    r.error = error;
    return r;
  }

  /* Isabel Marant: 体系A（YY+P/E/A/H）/ 体系B（年文字A=2023〜+季節数字）。
   * 継続品は導入シーズンの品番のまま販売される。 */
  const ISABEL_CATEGORIES: Record<string, string> = { MA: 'コート', SW: 'スウェット', TS: 'Tシャツ', PU: 'ニット', PA: 'パンツ', VE: 'ジャケット', HT: 'トップス', BK: 'スニーカー', PP: 'バッグ', RO: 'ドレス（推定）', PL: 'ポロシャツ（推定）' };
  export function parseIsabelMarant(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/[\s\-_]/g, '');
    const rawCode = String(codeRaw || '').toUpperCase().trim();
    if (!code) return errBrand('isabelmarant', code, '品番を入力してください（例: VE1850-22A020I / MA0009FA-A1C18E）');
    let r = baseResult('isabelmarant', code, 'full');
    r.line = 'Isabel Marant';
    let prefix = code.match(/^(\d{2})([PEAH])([A-Z]{2})\d{4}/);
    let body = prefix ? code.slice(3) : code;
    let cat = body.slice(0, 2);
    r.item = ISABEL_CATEGORIES[cat] ? ISABEL_CATEGORIES[cat] + '（推定）' : null;
    let seasonOf = function (ch: string): string { return (ch === 'P' || ch === 'E') ? 'SS' : 'AW'; };
    let prefixSeason = prefix ? (2000 + parseInt(prefix[1], 10)) + seasonOf(prefix[2]) : null;
    let b = body.match(/^[A-Z]{2}\d{3,4}[A-Z]{2}([A-D])([1-4])[A-Z0-9]/);
    const ISABEL_LOWER: Record<string, string> = { A: '2022AW', B: '2024SS', C: '2025SS', D: '2026SS' };
    let bLower = b ? ISABEL_LOWER[b[1]] : null;
    if (prefixSeason && bLower) {
      r.season = prefixSeason + '（導入シーズンの推定）';
      r.confidence = 'medium';
      r.alerts.push({ level: 'warn', text: '年文字「' + b![1] + '」は' + bLower + '以降の導入を示す下限の目安（推定）です。後ろの数字（1〜4）はシーズン符号ではなく、同じ数字が複数シーズンに現れます。' });
    } else if (bLower) {
      r.season = bLower + '以降（年文字からの下限推定）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '年文字の後ろの数字はシーズン符号ではありません（A1は2023AW〜2024AW、A3は2022AW〜2023AW、A2は2024SS、A4は2023AWの実例があり、数字でSS/AWは決まりません）。表示は導入シーズンの下限推定で、継続販売により実際の販売シーズンはこれ以降の場合があります。' + (b![1] === 'D' ? 'D=2026SS以降は対応表からの外挿です。' : '') });
    } else if (prefixSeason) {
      r.season = prefixSeason + '（導入シーズンの推定）';
      r.confidence = 'medium';
    } else {
      const a = code.match(/(1[0-9]|2[0-9])([PEAH])\d{3}/);
      if (!a) {
        const domestic = /^\d{2}-\d{2}-\d{2}-\d{5}$/.test(rawCode) || /^\d{2}-\d{3}-\d{3}-\d{4}$/.test(rawCode) || /^78\d{9}$/.test(code);
        const variant = /^[A-Z]{2}\d{3,4}[A-Z]{2}[A-Z]\d[A-Z0-9]{3,}$/.test(code) || /^[A-Z]{2}\d{4}\d{2}[A-Z]\d{3}[A-Z]$/.test(code);
        if (domestic || variant) {
          r.confidence = 'low';
          r.alerts.push({ level: 'warn', text: (domestic ? '国内品番形式（例: 78-08-96-08009）として受け付けていますが、この形式からシーズンを断定する根拠は確認できていないため年代は出しません。' : '変則形式として受け付けていますが、既知のシーズン読み（体系A/B）を当てはめる根拠が不足するため年代は出しません。') + '品番完全一致の横断検索とタグ表記で確認してください。' });
          r.checkpoints = ['ネックラベル（ISABEL MARANT / ISABEL MARANT ÉTOILE）と出品説明のライン名が一致するか', '買取相場は定価比で低めの傾向があり、カテゴリで大きく振れます'];
          return finishPrice(r, currentPrice);
        }
        r.ok = false;
        r.error = '品番の形式が読み取れませんでした（例: VE1850-22A020I / MA0009FA-A1C18E）。ÉTOILEラインも同形式と推定されますが未検証です。';
        return r;
      }
      r.season = (2000 + parseInt(a[1], 10)) + seasonOf(a[2]) + '（導入シーズンの推定）';
      r.confidence = 'high';
    }
    r.alerts.push({ level: 'info', text: '品番から読めるのは導入シーズンの推定です。定番モデルは翌年以降も同じ品番で販売されるため、購入年とは限りません。年文字の下限（A=2022AW以降〜D=2026SS以降）は実例照合による推論で、2027年以降は未確認です。（旧表記: A=2023〜D=2026）は実例照合による推論で、2027年以降は未確認です。' });
    if (/ETOILE|ÉTOILE/.test(String(extraRaw || '').toUpperCase())) r.alerts.push({ level: 'warn', text: 'ÉTOILEでも同形式の実例がありますが（MA0009FA-A1C18E）、ライン全体への適用は未検証です。' });
    r.checkpoints = ['ネックラベル（ISABEL MARANT / ISABEL MARANT ÉTOILE）と出品説明のライン名が一致するか', '買取相場は定価比で低めの傾向があり、カテゴリで大きく振れます'];
    return finishPrice(r, currentPrice);
  }

  /* Patagonia: 公式ヘルプ明記のシーズンコード（SP/FA+年、旧S/F+年）。 */
  export function parsePatagonia(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/[\s\-]/g, '').replace(/^(STY|STYLE|ITEM)/, '');
    if (!code) return errBrand('patagonia', code, 'スタイル番号＋シーズンコードを入力してください（例: STY23056FA19）');
    let r = baseResult('patagonia', code, 'full');
    r.line = 'Patagonia';
    let m;
    if (code === 'RN51884') {
      r.alerts.push({ level: 'warn', text: 'RN51884は全品共通の登録番号で、年代・モデルは読めません。白タグのSTY番号とシーズンコードを確認してください。' });
    } else if ((m = code.match(/^(\d{5})(SP|FA)(\d{2})$/))) {
      const yy2 = parseInt(m[3], 10);
      r.season = (yy2 >= 88 ? 1900 + yy2 : 2000 + yy2) + (m[2] === 'SP' ? 'SS' : 'AW');
      r.confidence = yy2 >= 88 ? 'medium' : 'high';
      if (yy2 >= 88) r.alerts.push({ level: 'warn', text: '年2桁「' + m[3] + '」は1900年代として読んでいます（例: FA99=1999AW）。1988〜1999年と2000年代の境界はタグ形状と照合してください。' });
    } else if ((m = code.match(/^(\d{5})([SF])(\d{2})$/))) {
      let yy = parseInt(m[3], 10);
      r.season = (yy >= 88 ? 1900 + yy : 2000 + yy) + (m[2] === 'S' ? 'SS' : 'AW') + '（旧形式）';
      r.confidence = 'medium';
      r.alerts.push({ level: 'warn', text: 'S/F+年2桁の旧形式は、1988〜1999年と2000年代の境界の資料が揺れます。タグ形状と照合してください。' });
    } else if ((m = code.match(/^(\d{5})([SF])(\d)$/))) {
      let sfx = m[2] === 'S' ? 'SS' : 'AW';
      r.seasonCandidates = ['198' + m[3] + sfx, '199' + m[3] + sfx, '200' + m[3] + sfx, '201' + m[3] + sfx];
      const pExtra = String(extraRaw || '');
      if (/カラーコードあり/.test(pExtra)) { r.seasonCandidates = r.seasonCandidates.slice(1); r.alerts.push({ level: 'info', text: 'カラーコードは1995年頃以降とされるため、1980年代候補を外しています。' }); }
      if (/カラーコードなし/.test(pExtra)) { r.seasonCandidates = r.seasonCandidates.slice(0, 2); r.alerts.push({ level: 'info', text: 'カラーコードがないため、1990年代以前の候補に絞っています（目安）。' }); }
      if (/USA製|アメリカ製/.test(pExtra)) r.alerts.push({ level: 'warn', text: 'USA製ヴィンテージは相場レンジを大きく超えることがあります。価格判定は横断検索を優先してください。' });
      r.season = r.seasonCandidates.join(' / ') + '（年末尾1桁のみ・候補）';
      r.confidence = 'low';
    } else if (/^\d{5}$/.test(code)) {
      r.alerts.push({ level: 'warn', text: '5桁はスタイル番号（モデル）で、シーズンは含まれません。後ろのシーズンコード（FA19 / SP20等）も入力してください。同じスタイル番号が複数シーズン使われます。' });
    } else {
      r.ok = false;
      r.error = '形式が読み取れませんでした（例: STY23056FA19 / 23056SP20）。1988年頃以前はシーズンコード自体がない場合があります。';
      return r;
    }
    r.alerts.push({ level: 'info', text: 'シーズンコードは販売シーズンであり、製造時期とずれる場合があります。' });
    r.checkpoints = ['90年代の総柄Synchilla・USA製ヴィンテージは相場レンジを大きく超えることがあります', 'PO番号も全品共通で年代を示しません'];
    return finishPrice(r, currentPrice);
  }

  /* Snow Peak（アパレル）: カテゴリ-YY+SU/AU+連番。ギア品番は別体系。 */
  const SNOWPEAK_CATEGORIES: Record<string, string> = { JK: 'ジャケット類', SW: 'スウェット／中綿', PT: 'パンツ', PA: 'パンツ', AC: 'アクセサリー', SH: 'シャツ', TS: 'Tシャツ', SE: 'シューズ系（要確認）' };
  export function parseSnowPeak(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('snowpeak', code, 'アパレル品番を入力してください（例: JK-25AU001）');
    let r = baseResult('snowpeak', code, 'full');
    r.line = 'Snow Peak';
    let m = code.match(/^(?:([A-Z][A-Z0-9]{1,4})-)?([A-Z]{2})-(\d{2})(SU|AU)(\d{3})/);
    if (!m) {
      const newForm = code.match(/^\d{6}([A-Z]{2})\d{2}$/);
      if (newForm) {
        r.item = SNOWPEAK_CATEGORIES[newForm[1]] ? SNOWPEAK_CATEGORIES[newForm[1]] + '（推定）' : null;
        r.confidence = 'low';
        r.alerts.push({ level: 'warn', text: '新形式（例: 100261JK11、26AW掲載の実例）として受け付けていますが、シーズンは未解読です。数字中の「26」が年かどうかは未検証のため年代は出しません。紙タグのシーズン表記と照合してください。' });
        r.checkpoints = ['紙タグのシーズン表記と照合してください', '旧形式（JK-25AU001等）とは体系が異なります'];
        return finishPrice(r, currentPrice);
      }
      r.ok = false;
      r.error = 'アパレル品番の形式ではありません（例: JK-25AU001 / SW-22AU001）。テント等のギア品番は別体系で対象外です。小売側コードと混同しないでください。';
      return r;
    }
    r.item = SNOWPEAK_CATEGORIES[m[2]] ? SNOWPEAK_CATEGORIES[m[2]] + '（推定）' : ('カテゴリコード「' + m[2] + '」（未特定）');
    r.season = (2000 + parseInt(m[3], 10)) + (m[4] === 'SU' ? 'SS' : 'AW') + '（品番からの推定）';
    r.confidence = 'high';
    if (m[1] === 'SPF') { r.line = 'Snow Peak Fly Fishingライン'; r.alerts.push({ level: 'info', text: '接頭辞「SPF」は別注ではなく公式のFly Fishingラインです（例: SPF-JK-25AU903）。' }); }
    else if (m[1]) r.alerts.push({ level: 'info', text: '接頭辞「' + m[1] + '」付きは別注品の可能性があります（例: UA-JK-25SU001）。相場は通常品と分かれます。' });
    r.alerts.push({ level: 'info', text: 'SU=春夏 / AU=秋冬の読みはシーズン明記実例からの推定で、公式仕様ではありません。' });
    r.checkpoints = ['末尾の色・サイズ接尾辞は検索キーから外して照合してください', '定番（Flexible Insulated等）はシーズンごとに新品番が振られる例があります'];
    return finishPrice(r, currentPrice);
  }

  /* Graphpaper: G+区分+年2桁+季節数字（1/2=SS、3/4=AW）。 */
  const GRAPHPAPER_LINES: Record<string, string> = { M: 'Graphpaper メンズ（推定）', U: 'Graphpaper ユニセックス（推定）', L: 'Graphpaper レディース（推定）', W: 'Graphpaper レディース（推定・要確認）' };
  const GRAPHPAPER_CATEGORIES: Record<string, string> = { '1': 'コート', '2': 'ジャケット', '3': 'ブルゾン／ジャケット', '4': 'パンツ', '5': 'シャツ', '7': 'スウェット／カットソー', '8': 'ニット' };
  export function parseGraphpaper(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('graphpaper', code, '品番を入力してください（例: GM241-50030B）');
    let r = baseResult('graphpaper', code, 'full');
    let m = code.match(/^G([MULW])(\d{2})([1-4])-(\d)\d{4}[A-Z]*$/);
    if (!m) {
      r.ok = false;
      r.error = '品番の形式が読み取れませんでした（例: GM241-50030B / GM243-20169B）。コラボ・別注品番は解析対象外の場合があります。';
      return r;
    }
    r.line = GRAPHPAPER_LINES[m[1]];
    r.item = GRAPHPAPER_CATEGORIES[m[4]] ? GRAPHPAPER_CATEGORIES[m[4]] + '（目安）' : null;
    r.season = (2000 + parseInt(m[2], 10)) + (m[3] === '1' || m[3] === '2' ? 'SS' : 'AW') + '（品番からの推定）';
    r.confidence = 'medium';
    r.alerts.push({ level: 'info', text: '定番シャツ等は翌シーズンも継続販売されるため、購入時期とはずれる場合があります。出品表記が品番の季節数字と食い違う例も確認されています。' });
    if (m[1] === 'U' && m[4] === '7') r.alerts.push({ level: 'info', text: 'GU+カテゴリ7はLOOPWHEELER系スウェットの実例があります（GU241-70268C等・推定）。' });
    r.checkpoints = ['末尾B等の接尾辞の意味は未確定のため判定に使っていません', 'ライン文字・カテゴリ数字は実例からの推定です'];
    return finishPrice(r, currentPrice);
  }

  /* Hysteric Glamour: 区分2桁+年2桁+季節数字（1=SS/3=AW）。 */
  export function parseHystericGlamour(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/[\s\-]/g, '');
    if (!code) return errBrand('hystericglamour', code, '品番を入力してください（例: 01241QG019）');
    let r = baseResult('hystericglamour', code, 'full');
    let m = code.match(/^(01|02)(\d{2})(\d)([A-Z]{2})\d+$/);
    if (!m) {
      if (/^\d[A-Z]{2}\d{4}$/.test(code) || /^\d{4}[A-Z]{2}\d{2}$/.test(code)) {
        r.line = 'HYSTERIC GLAMOUR（旧形式／桁落ち表記の可能性）';
        r.confidence = 'low';
        r.alerts.push({ level: 'warn', text: '旧形式（例: 4AP-1251）または年1桁落ち表記（例: 0153AC09）の可能性があります。現行形式（02251CT21等）の読み方は適用せず、年代は出しません。タグ表記と照合してください。' });
        r.checkpoints = ['タグ表記・下げ札のシーズン表記と照合してください'];
        return finishPrice(r, currentPrice);
      }
      r.ok = false;
      r.error = '品番の形式が読み取れませんでした（例: 01241QG019 / 02243AB10）。コラボ・別ラインは別形式の場合があります。';
      return r;
    }
    const HYSTERIC_CATEGORIES: Record<string, string> = { CT: 'Tシャツ', CH: 'シャツ', CP: 'ショーツ／パンツ', AP: 'パンツ', AB: 'ジャケット', CF: 'スウェット／パーカー', NS: 'ニット', ND: 'ニット', QH: 'キャップ', QB: 'バッグ' };
    if (HYSTERIC_CATEGORIES[m[4]]) r.item = HYSTERIC_CATEGORIES[m[4]] + '（カテゴリ英字から・推定）';
    r.line = 'HYSTERIC GLAMOUR ' + (m[1] === '01' ? 'ウィメンズ（推定）' : 'メンズ（推定）');
    let year = 2000 + parseInt(m[2], 10);
    if (m[3] === '1' || m[3] === '3') {
      r.season = year + (m[3] === '1' ? 'SS' : 'AW') + '（品番からの推定）';
      r.confidence = 'medium';
    } else {
      r.season = year + '年（季節数字「' + m[3] + '」の意味は未確認）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '季節数字は1=SS / 3=AWのみ確認できています。2/4の意味は未確認のため季節は断定しません。' });
    }
    r.alerts.push({ level: 'info', text: '定番デニム等は継続販売されるため、購入時期とはずれる場合があります。' });
    r.checkpoints = ['カテゴリ英字（CT=Tシャツ/CH=シャツ/AP=パンツ等）は実例からの推定です', '区分（01/02）の性別対応は実例からの推定です'];
    return finishPrice(r, currentPrice);
  }

  /* LEMAIRE: 旧形式（M193等）は年+季節、現行形式はカテゴリのみ。 */
  const LEMAIRE_CATEGORIES: Record<string, string> = { CO: 'コート', SH: 'シャツ', PA: 'パンツ', TO: 'トップス', JA: 'ジャケット', BG: 'バッグ', KN: 'ニット', OW: 'アウター', DR: 'ドレス', SK: 'スカート' };
  export function parseLemaire(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/[\s\-]/g, '');
    if (!code) return errBrand('lemaire', code, '品番を入力してください（例: M193 CO142 LF393 / SH1130 LF839）');
    let r = baseResult('lemaire', code, 'partial');
    r.line = 'LEMAIRE';
    let m;
    if ((m = code.match(/^([MWX])(\d{2})([13])([A-Z]{2})\d{3}/))) {
      r.item = LEMAIRE_CATEGORIES[m[4]] ? LEMAIRE_CATEGORIES[m[4]] + '（推定）' : null;
      r.season = (2000 + parseInt(m[2], 10)) + (m[3] === '1' ? 'SS' : 'AW') + '（旧形式・導入シーズンの推定）';
      r.confidence = 'medium';
    } else if ((m = code.match(/^([MWX])(\d{2})([24])([A-Z]{2})\d{3}/))) {
      r.season = (2000 + parseInt(m[2], 10)) + '年（旧形式・季節数字の意味は未確認）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '旧形式の末尾数字は1=SS / 3=AWのみ確認できています。2/4はデリバリー区分の可能性があり未確定です。' });
    } else if ((m = code.match(/^([A-Z]{2})\d{3,4}L[A-Z]\d{3,4}/))) {
      r.item = LEMAIRE_CATEGORIES[m[1]] ? LEMAIRE_CATEGORIES[m[1]] + '（推定）' : null;
      r.season = '2022AW以降の現行形式（年代下限の目安・推定）';
      r.confidence = 'medium';
      r.alerts.push({ level: 'warn', text: '現行形式の品番にはシーズン情報が含まれていません。同じ品番が複数シーズン販売されるため、品番だけでは年代を特定できません。' });
    } else if (/^L[A-Z]\d{3,4}([A-Z]\d{3})?$/.test(code)) {
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '旧形式・別体系の品番（LJ031=2019SS表記、LR4364S080=2024SS表記の実例）として受け付けていますが、この品番にシーズンは含まれていません。現行形式（SH1130 LF839等）や紙タグのシーズン表記を確認してください。' });
    } else if ((m = code.match(/^([A-Z]{2})\d{3,4}[A-Z]L[A-Z]\d{3,4}/)) || (m = code.match(/^([A-Z]{2})\d{4}$/))) {
      r.item = LEMAIRE_CATEGORIES[m[1]] ? LEMAIRE_CATEGORIES[m[1]] + '（推定）' : null;
      r.season = '2022AW以降の現行形式（年代下限の目安・推定）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '未対応だった形式（PA326D… / BG0003DLL… / PH2705等）として受け付けています。品番にシーズン情報はなく、年代下限は現行形式の目安（推定）です。同じ品番が複数シーズン販売される場合があります。' });
    } else {
      r.ok = false;
      r.error = '品番の形式が読み取れませんでした（例: M193 CO142 LF393 / SH1130 LF839）。';
      return r;
    }
    r.checkpoints = ['生地コード（LF839等）は複数シーズンにまたがる素材系コードで、シーズン判定には使っていません', '現行形式はFW2022時点で存在が確認できています（開始時期の断定はしません）', 'Croissantバッグ等は相場レンジを大きく超えることがあります'];
    return finishPrice(r, currentPrice);
  }

  /* Kenzo: F+年文字（A=2020〜G=2026）で導入年のみ。SS/AWは読めない。 */
  const KENZO_CATEGORIES: Record<string, string> = { TS: 'Tシャツ', SW: 'スウェット', PU: 'ニット', BL: 'ジャケット', PA: 'パンツ', SA: 'バッグ', AC: 'キャップ' };
  export function parseKenzo(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/[\s\-_]/g, '');
    let extra = String(extraRaw || '').toUpperCase();
    if (!code && !extra) return errBrand('kenzo', code, '品番を入力してください（例: FA65SF307F20）');
    let r = baseResult('kenzo', code || extra, 'partial');
    r.line = 'KENZO';
    const underKenzo = String(codeRaw || '').toUpperCase().trim().match(/^(\d)([A-Z]{2})\d{3}_[A-Z0-9]+_\d{2}_(\d{2})([SW])$/);
    if (underKenzo) {
      r.item = KENZO_CATEGORIES[underKenzo[2]] ? KENZO_CATEGORIES[underKenzo[2]] + '（推定）' : null;
      r.confidence = 'low';
      if (underKenzo[4] === 'S') {
        r.season = (2000 + parseInt(underKenzo[3], 10)) + 'SS（末尾「' + underKenzo[3] + 'S」からの推定）';
        r.alerts.push({ level: 'warn', text: 'アンダースコア形式の末尾21S=2021SSという実測（4件）からの推定です。末尾表記の一般規則は未確認のため、タグ・出品表記と照合してください。' });
      } else {
        r.alerts.push({ level: 'warn', text: 'アンダースコア形式として受け付けていますが、末尾Wのシーズン対応は実測がなく確認できていないため年代は出しません（S=SSのみ実測）。' });
      }
      r.checkpoints = ['青文字KENZO PARISは1980年代〜2000年代初頭、緑文字は2013SS頃〜、NIGO期は2022年〜が目安とされます', '2桁数字（65等）の区分対応は未確定のため判定に使っていません'];
      return finishPrice(r, currentPrice);
    }
    let m;
    if ((m = code.match(/^P?F([A-G])\d{2}([A-Z]{2})\d{3}/))) {
      r.item = KENZO_CATEGORIES[m[2]] ? KENZO_CATEGORIES[m[2]] + '（推定）' : null;
      r.season = (2020 + (m[1].charCodeAt(0) - 65)) + '年導入〜（推定・SS/AWは品番から不明）';
      r.confidence = 'medium';
      r.alerts.push({ level: 'warn', text: '年文字表（A=2020年〜）はシーズン明記実例による独立確認が取れていない未検証の推定で、表示年は下限です。定番モデルは翌年以降も同じ品番で継続販売される実例が多く、購入・販売年とは限りません。' + (m[1] === 'G' ? 'G=2026年は対応表（A=2020〜F=2025実測）からの外挿推定です。' : '') });
    } else if (/^P?F[H-Z]\d{2}/.test(code)) {
      r.alerts.push({ level: 'warn', text: '年文字が確認済み範囲（A=2020年〜G=2026年）の外です。2027年以降の可能性はありますが、自動延長はせず判定を保留します。' });
      r.confidence = 'low';
    } else if (/^P?F\d/.test(code) || /^\d[A-Z]{2}\d{3}/.test(code)) {
      r.alerts.push({ level: 'warn', text: '数字形式（例: 8PM902 F35 03 / 5SW440 4MF 99J、2020年以前と推定）の品番からは年・シーズンは読めません。ラベル表記で年代幅を確認してください。' });
    } else if (/KENZO JEANS|北斎/.test(code + extra)) {
      r.line = 'KENZO JEANS'; r.season = '1986年以降（北斎タグ・年代幅の目安）'; r.confidence = 'low';
    } else if (/JUNGLE/.test(code + extra)) {
      r.line = 'KENZO JUNGLE'; r.season = '1980年代後半〜1990年代頃（年代幅の目安）'; r.confidence = 'low';
    } else if (/GOLF/.test(code + extra)) {
      r.line = 'KENZO GOLF（日本ライセンス）'; r.season = '1990年代〜2000年代頃（年代幅の目安）'; r.confidence = 'low';
    } else {
      r.ok = false;
      r.error = '品番の形式が読み取れませんでした（例: FA65SF307F20）。ヴィンテージはラベル表記（KENZO JEANS / JUNGLE / GOLF等）を入力してください。';
      return r;
    }
    r.checkpoints = ['青文字KENZO PARISは1980年代〜2000年代初頭、緑文字は2013SS頃〜、NIGO期は2022年〜が目安とされます', '2桁数字（65等）の区分対応は未確定のため判定に使っていません'];
    return finishPrice(r, currentPrice);
  }

  /* THE NORTH FACE: 日本企画／海外企画／Purple Labelで体系が別。 */
  const TNF_CATEGORIES: Record<string, string> = { NP: 'シェル／レイン', ND: 'ダウン', NA: 'フリース', NT: 'スウェット／Tシャツ', NB: 'パンツ', NM: 'バッグ' };
  export function parseTheNorthFace(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    let extra = String(extraRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code && !extra) return errBrand('thenorthface', code, '品番を入力してください（例: ND92555 / NF0A3C8D / N25FA087）');
    let r = baseResult('thenorthface', code || extra, 'partial');
    let m;
    let plain = (extra || code).match(/^([FS])(\d{2})$/);
    if ((m = code.match(/^NN2P([QR])\d{2}[A-Z]?$/)) || (m = code.match(/^NT7A([QR])\d{2}[A-Z]?$/))) {
      const wlYear = m[1] === 'Q' ? 2024 : 2025;
      r.line = 'THE NORTH FACE WHITE LABEL（韓国企画・推定）';
      r.seasonCandidates = [wlYear + '年'];
      r.season = wlYear + '年候補（WHITE LABEL形式・推定、SS/AWは特定不可）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: 'NN2PR81A=2025SS、NN2PR24=2025AW、NN2PQ11A=2024SS、NT7AR70A=2025AW等の実測では英字Q=2024年・R=2025年と一致しますが、一般規則は未確認のため年候補・推定に留めます。同じRでもSS/AW両表記があるため季節は出しません。日本企画・海外企画とは別体系です。' });
    } else if ((m = code.match(/^N(\d{2})([FS])[A-Z0-9]\d{3}$/))) {
      r.line = 'THE NORTH FACE Purple Label（新品番）';
      r.season = (2000 + parseInt(m[1], 10)) + (m[2] === 'F' ? 'AW' : 'SS') + '（推定）';
      r.confidence = 'medium';
    } else if (/^NF0[0A][0-9A-Z]{4}/.test(code)) {
      r.line = 'THE NORTH FACE 海外企画（NF0A〜）';
      if (plain) {
        r.season = (2000 + parseInt(plain[2], 10)) + (plain[1] === 'F' ? 'AW' : 'SS') + '（ケアラベル平文）';
        r.confidence = 'medium';
      } else {
        r.alerts.push({ level: 'warn', text: '海外品のスタイル番号に日付はありません。ケアラベル端のシーズンコード平文（F21 / S22等）があれば補助欄に入れてください。' });
      }
    } else if (/^[A-Z]{2}\d{4}N$/.test(code)) {
      r.line = 'THE NORTH FACE Purple Label（旧品番・末尾N）';
      r.alerts.push({ level: 'warn', text: 'Purple Label旧品番には年代桁がありません。モデル名で横断検索してください。' });
    } else if ((m = code.match(/^(NP|ND|NA|NT|NB|NM|NY|NN)([A-Z])?(\d)(\d{2})\d{2}$/))) {
      r.line = 'THE NORTH FACE 日本企画（ゴールドウイン）';
      const TNF_DIVISIONS: Record<string, string> = { W: 'レディース', J: 'キッズ', T: 'キッズ系（推定）', B: 'キッズ系（推定）', G: 'キッズ系（推定）' };
      r.item = (TNF_CATEGORIES[m[1]] ? TNF_CATEGORIES[m[1]] + '（目安）' : '') + (m[2] && TNF_DIVISIONS[m[2]] ? ' / ' + TNF_DIVISIONS[m[2]] + '（区分文字「' + m[2] + '」から）' : '');
      let yy = parseInt(m[4], 10);
      if (yy >= 10 && yy <= 26) {
        r.season = (2000 + yy) + '年導入候補〜（推定・SS/AWは特定不可、継続販売あり）';
        r.confidence = 'low';
      }
      r.alerts.push({ level: 'warn', text: '日本企画品番の数字から読める年は実例照合による推定で公式仕様ではありません。定番モデル（NP61800等）は同じ品番で複数年販売されるため、製造年・購入年とは限りません。' });
    } else if (/^7W[A-Z]{2}$/.test(code)) {
      r.line = 'THE NORTH FACE 海外企画（推定）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '海外企画の短縮スタイル番号（7WHO / 7WHP等の実例）として受け付けていますが、この品番にシーズンは含まれていません。ケアラベル端のシーズンコード平文（F21 / S22等）があれば補助欄に入れてください。' });
    } else if (plain) {
      r.line = 'THE NORTH FACE（シーズンコード平文）';
      r.season = (2000 + parseInt(plain[2], 10)) + (plain[1] === 'F' ? 'AW' : 'SS') + '（平文表記）';
      r.confidence = 'medium';
    } else {
      r.ok = false;
      r.error = '品番の形式が読み取れませんでした（例: ND92555=日本企画 / NF0A3C8D=海外企画 / N25FA087=Purple Label）。';
      return r;
    }
    r.checkpoints = ['海外品（NF0A〜）と日本企画品は型もサイズ感も別物です。並行輸入品を日本正規品として出品していないか確認してください', '部門桁の意味は未確定のためSS/AWは判定していません'];
    return finishPrice(r, currentPrice);
  }

  /* Arc'teryx: モデル番号に年代なし。ケアタグ平文で読む。 */
  export function parseArcteryx(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    let extra = String(extraRaw || '').toUpperCase();
    if (!code && !extra) return errBrand('arcteryx', code, 'モデル番号を入力してください（例: X000007319）');
    let r = baseResult('arcteryx', code || extra.trim(), 'partial');
    r.line = "Arc'teryx";
    let plain = (extra + ' ' + code).match(/(FALL|AUTUMN|SPRING|SUMMER|FW|SS|AW)\s?(20\d{2}|\d{2})\b/);
    const mmyy = (String(codeRaw || '') + ' ' + extra).match(/\b(0[1-9]|1[0-2])\/(\d{2})\b/);
    if (/CA#?34438/.test(code)) {
      r.alerts.push({ level: 'warn', text: 'CA#34438はカナダ繊維登録番号で全品共通です。型番・年代は読めず、あること自体は真贋の証明になりません。' });
    } else if (/^X\d{9}/.test(code)) {
      r.alerts.push({ level: 'info', text: '現行モデル番号です。複数年使われるため、番号だけでは年式は分かりません。後続の色・サイズ部分は検索キーから外してください。' });
    } else if (/^\d{4,5}$/.test(code)) {
      r.alerts.push({ level: 'info', text: '旧モデル番号の可能性があります。検索キーとして使えますが、年代は含まれません。' });
    } else if (!plain && !mmyy) {
      r.alerts.push({ level: 'warn', text: 'モデル番号の形式が読み取れませんでした（例: X000007319 / 24108）。ケアタグの製造年月（MM/YY、例: 09/22）やシーズン・年表記があれば補助欄に入れてください。' });
    }
    if (mmyy) {
      const mYear = 2000 + parseInt(mmyy[2], 10);
      r.season = mYear + '年' + parseInt(mmyy[1], 10) + '月製造（ケアタグMM/YY）';
      r.seasonCandidates = [mYear + '年'];
      r.confidence = 'medium';
      r.alerts.push({ level: 'info', text: 'ケアタグの［モデル番号-数字-MM/YY］形式（例: X000005154 - 140341 - 09/22=2022年9月）の製造年月です。製造月からSS/AWへは変換しません。' });
      if (plain) {
        let py = plain[2].length === 4 ? parseInt(plain[2], 10) : 2000 + parseInt(plain[2], 10);
        if (Math.abs(py - mYear) > 1) r.alerts.push({ level: 'alert', text: '平文シーズン表記（' + py + '年）と製造年月（' + mYear + '年）が大きく食い違います。タグの組み合わせを確認してください。' });
      }
    } else if (plain) {
      let y = plain[2].length === 4 ? parseInt(plain[2], 10) : 2000 + parseInt(plain[2], 10);
      let isAw = /FALL|AUTUMN|FW|AW/.test(plain[1]);
      r.season = y + (isAw ? 'AW' : 'SS') + '（ケアタグ平文）';
      r.confidence = 'medium';
    }
    const seriesM = extra.match(/\b(SV|AR|LT|FL|SL|MX|SK)\b/);
    if (seriesM) r.item = 'シリーズ記号「' + seriesM[1] + '」（用途・格付けの目安）';
    if (/LEAF/.test(extra)) r.alerts.push({ level: 'info', text: 'LEAFは軍・法執行向けの別ラインで、相場は通常ラインと分かれます。' });
    r.checkpoints = ['ケアタグに製品名があれば2017年頃以降の目安とされます（断定はしません）', 'シリーズ記号（SV/AR/LT/SL/FL等）で用途・格付けが変わります'];
    return finishPrice(r, currentPrice);
  }

  /* nanamica: 新品番 S+YY+F/S… のみ読める。旧品番は年代なし。 */
  export function parseNanamica(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('nanamica', code, '品番を入力してください（例: S24FA036 / SUHS406）');
    let r = baseResult('nanamica', code, 'partial');
    r.line = 'nanamica';
    let m;
    if ((m = code.match(/^S(\d{2})([FS])([A-Z])\d{3}[A-Z]?$/))) {
      const ny = 2000 + parseInt(m[1], 10);
      if (m[2] === 'F' && m[3] === 'A') r.item = 'ジャケット系（FA・推定）';
      if (m[2] === 'S' && (m[3] === 'C' || m[3] === 'H' || m[3] === 'I')) {
        r.seasonCandidates = [ny + 'SS', ny + 'AW', (ny + 1) + 'SS', (ny + 1) + 'AW'];
        r.season = ny + 'SS / ' + ny + 'AW候補（季節文字の対応が実測で混在・推定、繰越候補あり）';
        r.confidence = 'low';
        r.alerts.push({ level: 'warn', text: 'S' + m[1] + 'S' + m[3] + '系は、公式2025AWリスト掲載の実例（S25SC083等）と2025SS表記の実例（S25SC085等）、さらに2026AW表記（S25SC084E）が混在します。通年・継続・繰越品の可能性があり、季節は断定しません。候補: ' + r.seasonCandidates.join(' / ') + '。' });
      } else if (m[2] === 'F') {
        r.seasonCandidates = [ny + 'AW', (ny + 1) + 'SS', (ny + 1) + 'AW'];
        r.season = ny + 'AW導入推定（新品番・繰越候補あり）';
        r.confidence = 'low';
        r.alerts.push({ level: 'warn', text: '繰越で翌年表記になる実例があります（S25FA012Eは2026SS表記、S25FA048Eは2026AW表記）。候補: ' + r.seasonCandidates.join(' / ') + '。' });
      } else {
        r.seasonCandidates = [ny + 'SS', ny + 'AW'];
        r.season = ny + 'SS導入推定（新品番・繰越候補あり）';
        r.confidence = 'low';
        r.alerts.push({ level: 'warn', text: '継続販売で同年AW表記になる可能性があります。候補: ' + r.seasonCandidates.join(' / ') + '。' });
      }
      if (/[A-Z]$/.test(code)) r.alerts.push({ level: 'info', text: '末尾英字接尾辞（例: S25SA070E）を除いて判定しています。接尾辞の意味は未確認です。' });
    } else if ((m = code.match(/^N(\d{2})([FS])[A-Z]\d{3}$/))) {
      r.season = (2000 + parseInt(m[1], 10)) + (m[2] === 'F' ? 'AW' : 'SS') + '（推定）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '先頭Nの同型品番はTHE NORTH FACE Purple Labelの新品番と推定されます。ブランド選択の取り違えを確認してください。' });
    } else if (/^[A-Z]{4}\d{3}[A-Z]{0,3}$/.test(code)) { // SUGF350E HN等の色接尾辞も受付
      r.alerts.push({ level: 'warn', text: '旧品番（SU系、例: SUPS400E / SUAF354U）のため年式・シーズンは品番からは分かりません。連番の大小は年式の目安程度で、換算はできません。' });
    } else {
      r.ok = false;
      r.error = '品番の形式が読み取れませんでした（例: S24FA036=新品番 / SUHS406=旧品番）。';
      return r;
    }
    r.checkpoints = ['新品番の年・季節の読みはシーズン明記実例からの推定で、公式仕様ではありません', 'カテゴリ文字（FA=ジャケット系等）は推定です。THE NORTH FACE Purple Labelとの取り違えに注意してください'];
    return finishPrice(r, currentPrice);
  }

  /* Canada Goose: スタイル番号=モデル、ホログラム世代で2017年秋の前後。 */
  const CG_MODELS: Record<string, string> = { '4660': 'Expedition', '7999': 'Chilliwack', '2050': 'Chilliwack（改番後）', '2051': 'Expedition（改番後）', '2062': 'Langford', '2052': 'Langford（改番後）', '2506': 'Kensington', '6660': 'Trillium', '3802': 'Shelburne' };
  export function parseCanadaGoose(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().trim();
    let extra = String(extraRaw || '').toUpperCase();
    if (!code && !extra) return errBrand('canadagoose', code, 'スタイル番号を入力してください（例: 4660M）');
    let r = baseResult('canadagoose', code || extra.trim(), 'partial');
    r.line = 'Canada Goose';
    let compact = code.replace(/\s+/g, '');
    let m;
    if ((m = compact.match(/^(\d{4})([MLWKYB])([A-Z]{0,3})$/))) {
      let target = ({  M: 'メンズ', L: 'レディース', W: 'レディース（新タグ）', K: 'キッズ', Y: 'キッズ', B: 'キッズ'  } as Record<string, string>)[m[2]];
      r.item = (CG_MODELS[m[1]] ? CG_MODELS[m[1]] + '（候補）' : 'モデル番号 ' + m[1]) + ' / ' + target;
      if (m[3] === 'B') r.alerts.push({ level: 'info', text: '末尾BはBlack Labelエディションと推定されます。' });
      else if (m[3] === 'PB') r.alerts.push({ level: 'info', text: '末尾PBはPBIエディションと推定されます。' });
      else if (m[3] === 'A') r.alerts.push({ level: 'info', text: '末尾AはFusion Fitと推定されます。' });
    }
    let holoOld = (code + ' ' + extra).match(/\b(CL|CG)\s(\d{7})\b/);
    let holoNew = (code + ' ' + extra).match(/\b(CG|CH)(\d{7})\b/);
    if (holoOld) {
      r.season = '2017年秋以前の世代（旧ホログラム・表面印字）';
      r.confidence = 'medium';
    } else if (holoNew) {
      r.season = '2017年秋以降の世代（現行ホログラム・裏面印字）';
      r.confidence = 'medium';
    } else if (/\bCL\d{7}\b/.test(code + ' ' + extra)) {
      r.season = '旧ホログラム世代の候補（CL印字・スペースなし入力）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: 'CL印字は旧世代（2017年秋以前・表面印字）とされますが、スペースを落として入力された可能性があるため、印字位置（表面/裏面）を確認してください。候補表示に留めます。' });
    } else if (/ホログラムなし|なし/.test(extra)) {
      r.alerts.push({ level: 'info', text: 'ホログラムがない個体は2011年頃以前の可能性もあります。ないこと自体は異常ではありません。' });
    } else if (!m) {
      r.alerts.push({ level: 'warn', text: 'スタイル番号（例: 4660M）もホログラム印字（例: CL 2558986 / CG5716602）も読み取れませんでした。RN 153934 / CA 01201は全品共通の登録番号です。' });
    }
    r.alerts.push({ level: 'info', text: 'ホログラムの有無・世代は年代の目安であり、真贋の証明にはなりません。7桁数字の大小で新旧は決まりません。' });
    r.checkpoints = ['スタイル番号は改番されるため、現行番号と違っても古い時期の品というだけの場合があります', 'CG印字は両世代に跨るため、印字位置（表面/裏面）の確認が必要です'];
    return finishPrice(r, currentPrice);
  }

  /* Goldwin: 接頭辞＋コラボ末尾のみ。年は読まない（反例あり）。 */
  export function parseGoldwin(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('goldwin', code, '品番を入力してください（例: GL23349）');
    let r = baseResult('goldwin', code, 'partial');
    r.line = 'Goldwin';
    let m = code.match(/^(GLW|GL|GM|GZ|GA|GC)\d{5}([A-Z]{1,3})?$/) || code.match(/^(G)\d{5}([A-Z]{1,3})?$/);
    if (!m) {
      if (/^(NP|ND|NA|NT)\d{5}$/.test(code)) {
        r.alerts.push({ level: 'warn', text: 'この形式はTHE NORTH FACE日本企画品番の可能性があります。ブランド選択を確認してください。' });
        r.checkpoints = ['Goldwin自社品番はGL/GM等で始まります'];
        return finishPrice(r, currentPrice);
      }
      r.ok = false;
      r.error = '品番の形式が読み取れませんでした（例: GL23349 / GM25303）。';
      return r;
    }
    let collab = ({  CDG: 'COMME des GARÇONS HOMMEコラボ', MC: 'OAMCコラボ', RH: 'Ron Herman別注', U: 'BEAUTY&YOUTH別注'  } as Record<string, string>)[m[2] || ''];
    if (m[2]) r.alerts.push({ level: 'info', text: '末尾「' + m[2] + '」は' + (collab || 'コラボ／別注の可能性') + 'です。通常品と相場を分けて確認してください。' });
    const gw = code.match(/^(?:GLW|GL|GM|GZ|GA|GC|G)(\d{2})\d{3}/);
    const gwYY = gw ? parseInt(gw[1], 10) : -1;
    if (gw && gwYY >= 20 && gwYY <= 27) {
      const candYear = 2000 + gwYY;
      r.seasonCandidates = [candYear + '年'];
      r.season = candYear + '年導入候補〜（推定・確度low）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '接頭辞直後の2桁を年2桁とする読みは実例と整合します（GL26338=2026AW、GL25337=2025AW掲載）が未検証です。出品側が同じ読み方でシーズン表記している可能性（循環論証）があり、継続販売の反例（GL24705AKは2025SSとして流通）もあります。候補としてのみ扱い、SS/AWは読めません。' });
    } else {
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: 'この品番の数字からは年を出しません。接頭辞直後の2桁が20〜27の範囲外の形式では年読みが成立しない実例があります（GM09300・GL09301は2019年掲載、GM79355P・GL00100Pは2020年掲載で、旧来の「4文字目=年末尾」読みでは2029年等の誤判定になります）。紙タグのシーズン表記と照合してください。' });
    }
    r.checkpoints = ['接頭辞（GL/GM/GZ等）の区分対応は推定のため断定しません', 'モデル名の素材名（GORE-TEX / PERTEX QUANTUM / 1000FP等）で格付けが変わります'];
    return finishPrice(r, currentPrice);
  }

  /* UNUSED: US/UW+連番。数字は年ではなく、実測アンカーのレンジ目安のみ。 */
  const UNUSED_ANCHORS: Record<string, [number, string][]> = {
    US: [[1558, '2019SS'], [1814, '2020AW'], [2009, '2021SS'], [2163, '2021AW'], [2283, '2022AW'], [2336, '2023SS'], [2359, '2023AW'], [2376, '2023AW'], [2402, '2024SS'], [2419, '2024SS'], [2474, '2024AW'], [2485, '2025SS'], [2501, '2025SS'], [2521, '2025AW'], [2527, '2025AW'], [2549, '2026SS']],
    UW: [[666, '2018SS'], [797, '2019AW'], [1042, '2022SS'], [1108, '2023年'], [1127, '2024SS'], [1173, '2025AW']]
  };
  function unusedRangeLabel(prefix: string, serial: number): string | null {
    const anchors = UNUSED_ANCHORS[prefix];
    if (!anchors || serial < anchors[0][0]) return null;
    let label: string | null = null;
    for (let i = 0; i < anchors.length; i++) {
      if (serial >= anchors[i][0]) label = anchors[i][1];
      if (i + 1 < anchors.length && serial > anchors[i][0] && serial < anchors[i + 1][0] && anchors[i][1] !== anchors[i + 1][1]) {
        label = anchors[i][1] + '〜' + anchors[i + 1][1];
      }
    }
    return label;
  }
  export function parseUnused(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('unused', code, '品番を入力してください（例: US2419）');
    let r = baseResult('unused', code, 'partial');
    r.line = 'UNUSED';
    let m;
    if ((m = code.match(/^(US|UW)(\d{3,4})$/))) {
      if (m[1] === 'UW') r.line = 'UNUSED ウィメンズ（推定）';
      const label = unusedRangeLabel(m[1], parseInt(m[2], 10));
      if (label) {
        r.season = label + '（連番レンジ目安・推定）';
        r.confidence = 'low';
      } else {
        r.confidence = 'low';
        r.alerts.push({ level: 'warn', text: '連番が実測アンカーの範囲外のため、シーズンの目安は出しません。' });
      }
    } else {
      r.ok = false;
      r.error = '品番の形式が読み取れませんでした（例: US2419 / US2462）。';
      return r;
    }
    r.alerts.push({ level: 'warn', text: 'UNUSEDの数字は年ではなく連番です（US25xxは2026AWにも存在）。表示は実測アンカー（US1558=2019SS〜US2549=2026SS、UW666=2018SS〜UW1173=2025AW）に基づくレンジ目安の推定で、境界は未確定です。定番・再販品は発売シーズンと購入時期がずれる場合があります。' });
    r.checkpoints = ['連番レンジは目安であり、境界付近は±1シーズン以上ずれる可能性があります', 'UW形式も連番として読んでいます（UW1134が2024SS出品の実例と整合）'];
    return finishPrice(r, currentPrice);
  }

  /* mastermind: MJ/MW+年+英字+エピソード。季節は偶奇候補のみ。 */
  const MASTERMIND_CATEGORIES: Record<string, string> = { TS: 'Tシャツ', SW: 'スウェット', PA: 'パンツ', CA: 'キャップ', SN: 'スニーカー', SH: 'シャツ', KN: 'ニット', BA: 'バッグ（推定）' };
  export function parseMastermind(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('mastermind', code, '品番を入力してください（例: MW25S14-TS055-021）');
    let r = baseResult('mastermind', code, 'partial');
    const explicitMm = code.match(/^(MJSW|SW)-(\d{2})(SS|AW)-\d+$/);
    if (explicitMm) {
      r.line = 'mastermind（SW形式）';
      r.season = (2000 + parseInt(explicitMm[2], 10)) + explicitMm[3] + '（品番内シーズン明示）';
      r.confidence = 'medium';
      r.alerts.push({ level: 'warn', text: '品番内にシーズンが明示された形式（例: MJSW-26SS-003 / SW-26SS-55）として読んでいます。SW部分のライン対応は未確認です。' });
      r.checkpoints = ['コラボ品は相場が別枠になります', '旧ライン（〜2013年）にはこの読み方は使えません'];
      return finishPrice(r, currentPrice);
    }
    const ee1 = code.match(/^MJ26EE1-([A-Z]{2})\d+/);
    if (ee1) {
      r.line = 'mastermind JAPAN';
      r.item = MASTERMIND_CATEGORIES[ee1[1]] ? MASTERMIND_CATEGORIES[ee1[1]] + '（推定）' : null;
      r.season = '2026SS（MJ26EE1形式の実測2件からの推定）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: 'MJ26EE1-…は2026SSの出品実測2件のみで、EE1部分の一般規則は未確認です。他の年・形式へは外挿しません。' });
      r.checkpoints = ['コラボ品は相場が別枠になります', '旧ライン（〜2013年）にはこの読み方は使えません'];
      return finishPrice(r, currentPrice);
    }
    let m = code.match(/^(MJ|MW|MU)(\d{2})([A-Z])(\d{2})-([A-Z]{2})\d+/);
    if (!m && (/^[A-Z]{2}\/\d{3}-\d{5}$/.test(code) || /^\d{3}-\d{7}$/.test(code))) {
      r.line = 'mastermind コラボ／別体系品番の可能性（推定）';
      r.confidence = 'low';
      r.alerts.push({ level: 'warn', text: '別体系の品番形式（AF/616-37445、797-5252031等の実例）として受け付けていますが、この品番にシーズンは含まれていません。MW25S14-TS055-021等の通常品番や紙タグのシーズン表記を確認してください。' });
      r.checkpoints = ['コラボ品は相場が別枠になります'];
      return finishPrice(r, currentPrice);
    }
    if (!m) {
      r.ok = false;
      r.error = '品番の形式が読み取れませんでした（例: MW25S14-TS055-021）。旧mastermind JAPAN（〜2013年）の品番体系は未調査です。';
      return r;
    }
    r.line = m[1] === 'MJ' ? 'mastermind JAPAN' : (m[1] === 'MU' ? 'mastermind（MU接頭辞・ライン未特定）' : 'MASTERMIND WORLD');
    r.item = MASTERMIND_CATEGORIES[m[5]] ? MASTERMIND_CATEGORIES[m[5]] + '（推定）' : null;
    let ep = parseInt(m[4], 10);
    r.season = (2000 + parseInt(m[2], 10)) + (ep % 2 === 0 ? 'SS' : 'AW') + '候補（エピソード' + ep + 'の偶奇からの推定）';
    r.confidence = m[1] === 'MU' ? 'low' : 'medium';
    if (m[1] === 'MU') r.alerts.push({ level: 'warn', text: 'MU接頭辞（例: MU23E11-BL027-502-1）は実測1件のため、年＋エピソード偶奇の候補として確度を下げています。末尾の追加セグメントの意味は未確認です。' });
    if (m[3] === 'C') r.alerts.push({ level: 'info', text: '英字Cはコラボ品の可能性（推定）です。' });
    r.alerts.push({ level: 'warn', text: '季節はエピソード偶奇からの候補です（S14=2025SSは複数実例で一致）。英字S/Eの使い分けは未確定です。定価20万円級の個体もあり、相場レンジを超える場合があります。' });
    r.checkpoints = ['コラボ品は相場が別枠になります', '旧ライン（〜2013年）にはこの読み方は使えません'];
    return finishPrice(r, currentPrice);
  }

  /* A-net系（ZUCCa / mercibeaucoup, / tsumori chisato）共通:
   * 接頭辞+年末尾1桁+季節数字（1=SS/3=AW）。10年周期で候補列挙。 */
  function parseAnet(brand: BrandId, label: string, prefix: string, codeRaw: string, extraRaw: string | undefined, currentPrice: number | null | undefined, fromYear: number, toYear: number, note: string): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand(brand, code, '品番を入力してください（例: ' + prefix + '41FF414）');
    let r = baseResult(brand, code, 'partial');
    r.line = label;
    const prefixPattern = brand === 'zucca' ? '(?:ZU|CZ)' : (brand === 'tsumorichisato' ? '(?:TC|TM)' : prefix); // TM23FA739実例1件・推定
    let m = code.match(new RegExp('^' + prefixPattern + '(\\d)([0-9])-?[A-Z]{2}\\d{3}'));
    if (!m) {
      if (brand === 'tsumorichisato' && /^\d{5,}[A-Z]?$/.test(code)) {
        if (/^2451/.test(code) || /^2452/.test(code)) {
          r.seasonCandidates = [/^2451/.test(code) ? '2025SS' : '2025AW'];
          r.season = r.seasonCandidates[0] + '（' + code.slice(0, 4) + '接頭辞の実測からの候補・推定）';
          r.confidence = 'low';
          r.alerts.push({ level: 'warn', text: '2451始まり=2025SS表記の実例4件、2452始まり=2025AW表記の実例9件からの候補です。別体系品番の接頭辞対応は未確認のため、紙タグのシーズン表記と照合してください。' });
        } else {
          r.alerts.push({ level: 'warn', text: '数字主体の品番（2452300007 W / 53571 01等）はtsumori chisato WALK・CARRY等の別体系とみられ、この品番にシーズンは含まれていません。年代は読めません。紙タグのシーズン表記と照合してください。' });
        }
        r.checkpoints = [note];
        return finishPrice(r, currentPrice);
      }
      r.ok = false;
      r.error = '品番の形式が読み取れませんでした（例: ' + prefix + '41FF414）。';
      return r;
    }
    let digit = parseInt(m[1], 10);
    let seasonLabel: string | null;
    if (brand === 'zucca') {
      seasonLabel = (m[2] === '1' || m[2] === '2') ? 'SS' : ((m[2] === '3' || m[2] === '4') ? 'AW' : null);
      if (m[2] === '5') r.alerts.push({ level: 'warn', text: '季節数字5は定番・継続品の可能性があり（ZU05AG448の実例）、シーズンは断定しません。年候補のみ提示します。' });
      if (/^CZ/.test(code)) r.alerts.push({ level: 'warn', text: 'CZ接頭辞の意味は未確認です。ZU形式と同じ読み方を推定として適用しています。' });
      r.alerts.push({ level: 'info', text: 'SS品は前年末に発売される場合があり、出品表記の年と1年ずれることがあります。' });
    } else {
      seasonLabel = m[2] === '1' ? 'SS' : (m[2] === '3' ? 'AW' : null);
    }
    const anetCat = code.match(/^[A-Z]{2}\d{2}-?([A-Z]{2})\d{3}/);
    if (brand === 'mercibeaucoup' && anetCat && anetCat[1] === 'FF') r.item = 'パンツ系（FF・推定）';
    if (brand === 'tsumorichisato' && anetCat && (anetCat[1] === 'JK' || anetCat[1] === 'JH')) r.item = anetCat[1] === 'JK' ? 'トップス系（JK・推定）' : 'ワンピース（JH・推定）';
    let cands = [];
    for (let y = fromYear; y <= toYear; y++) {
      if (y % 10 === digit) cands.push(y + (seasonLabel || '年'));
    }
    if (brand === 'zucca' && m[2] === '5') {
      r.seasonCandidates = [];
      r.season = null;
      r.confidence = 'low';
    } else {
      r.seasonCandidates = cands;
      r.season = cands.join(' / ') + '（年候補・10年周期）';
      r.confidence = 'medium';
    }
    if (!seasonLabel && !(brand === 'zucca' && m[2] === '5')) r.alerts.push({ level: 'warn', text: '季節数字「' + m[2] + '」は未確認（' + (brand === 'zucca' ? '1/2=SS、3/4=AW' : '1=SS / 3=AWのみ確認') + '）のため、季節は断定しません。' });
    r.alerts.push({ level: 'info', text: '年は末尾1桁のみのため、10年単位で候補が複数あります。タグ表記・洗濯表示世代と合わせて判断してください。' });
    r.checkpoints = [note, 'カテゴリ英字の対応は未確定のため判定に使っていません'];
    return finishPrice(r, currentPrice);
  }
  export function parseZucca(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    return parseAnet('zucca', 'ZUCCa', 'ZU', codeRaw, extraRaw, currentPrice, 1990, 2026, '候補の絞り込みには補助欄に洗濯表示の世代・会社表記を入れてください（例: ZU51FG103=25SSでも品番だけでは2015SSも候補に残ります）');
  }
  export function parseMercibeaucoup(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    return parseAnet('mercibeaucoup', 'mercibeaucoup,', 'MB', codeRaw, extraRaw, currentPrice, 2006, 2020, 'ブランドは2006AW開始〜2020AWで休止しています。2021年以降の候補は出しません');
  }
  export function parseTsumoriChisato(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    const r = parseAnet('tsumorichisato', 'tsumori chisato', 'TC', codeRaw, extraRaw, currentPrice, 1990, 2019, 'A-net期（国内〜2019SS）のアパレル品番として読んでいます。受注生産期・ライセンス品・CARRYには当てはまらない場合があります');
    if (/^TM/.test(String(codeRaw || '').toUpperCase().replace(/\s+/g, '')) && r.ok && r.season) {
      r.confidence = 'medium';
      r.alerts.push({ level: 'warn', text: 'TM接頭辞はTC形式と同型の実例が複数あります（TM23FA739、TM91-JK702=2019年4月発売のHELLY HANSENコラボ公式発表）。ただしコラボ品番の可能性は残るため候補として扱ってください。' });
    }
    return r;
  }

  /* LEVI'S: CWコード（製造週・年）/ PC9（型番+仕上げ）/ タブ年代幅。 */
  export function parseLevis(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let input = (String(codeRaw || '') + ' ' + String(extraRaw || '')).toUpperCase();
    if (!input.trim()) return errBrand('levis', '', 'CWコード（例: CW-4515）かPC9品番（例: PC9 00501-0193）を入力してください');
    let r = baseResult('levis', String(codeRaw || '').trim(), 'partial');
    r.line = "LEVI'S";
    let cw = input.match(/CW-?(\d{2})(\d{2})/);
    let pc9 = input.match(/(?:PC9[-\s]?)?(\d{5})-(\d{4})/);
    let pc9alt = !pc9 ? input.match(/\b([A-Z]\d{4})-(\d{4})\b/) : null;
    if (pc9) {
      let model = ({  '00501': '501', '00505': '505'  } as Record<string, string>)[pc9[1]];
      r.item = '型番 ' + pc9[1] + (model ? '（' + model + '）' : '') + ' / 仕上げ ' + pc9[2];
    } else if (pc9alt) {
      r.item = '型番 ' + pc9alt[1] + ' / 仕上げ ' + pc9alt[2];
    }
    if (cw) {
      let week = parseInt(cw[1], 10);
      if (week >= 1 && week <= 53) {
        r.season = (2000 + parseInt(cw[2], 10)) + '年 第' + week + '週製造（CWコード・製造時期）';
        r.confidence = 'medium';
        r.alerts.push({ level: 'warn', text: 'CWコードは製造週・年であり、コレクションのSS/AWへは変換しません。販売シーズンは製造時期とずれる場合があります。' });
      } else {
        r.alerts.push({ level: 'warn', text: 'CWコードの週番号「' + cw[1] + '」が範囲（01〜53）に合いません。読み違いの可能性があります。製造週・年としてのみ読めるコードで、SS/AWへは変換しません。' });
      }
    } else if (pc9 || pc9alt) {
      r.alerts.push({ level: 'warn', text: 'PC9（型番+仕上げ）だけでは年代は分かりません。この品番にシーズン・年代は含まれていません。内タグのCW-○○○○（製造週・年）を確認してください。' });
    }
    if (/大文字E|BIG E|ビッグE/.test(input)) {
      if (/ケアタグあり/.test(input)) {
        r.alerts.push({ level: 'warn', text: '大文字Eでもケアタグがある場合は、1971年以前のオリジナルではなく復刻・現行ラインの可能性が高いとされます。年代は断定しません。' });
      } else if (/ケアタグなし/.test(input)) {
        r.alerts.push({ level: 'info', text: '大文字E+ケアタグなしは1971年以前の目安とされます。' });
        if (!r.season) { r.season = '1971年以前の可能性（大文字Eタブ・ケアタグなし）'; r.confidence = 'low'; }
      } else {
        r.alerts.push({ level: 'info', text: '赤タブ大文字Eは1971年以前の目安とされますが、2018年以降の一部ライン・復刻にも使われています。補助欄に「ケアタグあり／なし」を入れると判定が分かれます。' });
        if (!r.season) { r.season = '1971年以前の可能性（大文字Eタブ・復刻の可能性あり）'; r.confidence = 'low'; }
      }
    }
    if (/501XX/.test(input)) r.alerts.push({ level: 'info', text: '501XX表記は1960年代後半までとされます（境界年は資料で揺れます）。' });
    if (!cw && !pc9 && !pc9alt && !r.season) {
      r.alerts.push({ level: 'warn', text: 'CWコードもPC9形式も読み取れませんでした。ボタン裏の数字は工場番号で年代ではありません。赤タブ（大文字E/小文字e）・501XX表記・ケアタグ有無を補助欄に入れると年代幅の目安が出ます。' });
    }
    r.checkpoints = ['ヴィンテージ（BIG E以前等）は相場レンジを大きく超えるため、古い年代幅では横断検索で確認してください', '旧ケアタグ日付の読み方は資料間で適用範囲が揺れるため判定に使っていません'];
    return finishPrice(r, currentPrice);
  }

  /* ---- チェックポイント型（年デコーダーなし・カテゴリ/シリーズ読みのみ） ---- */
  export function parseAcneStudios(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('acnestudios', code, '品番を入力してください（例: FN-WN-KNIT000297 / B00592-900）');
    let m = code.match(/^F[AN]-([A-Z]{2})-([A-Z0-9]{4})\d{6}/);
    const ACNE_CATEGORIES: Record<string, string> = { TSHI: 'Tシャツ', KNIT: 'ニット', OUTW: 'アウター', BAGS: 'バッグ', SWEA: 'スウェット', TROU: 'パンツ', SHOR: 'ショーツ', '5PKT': '5ポケットデニム', SHIR: 'シャツ' };
    let item = null;
    let line = 'Acne Studios';
    if (m) {
      item = ACNE_CATEGORIES[m[2]] ? ACNE_CATEGORIES[m[2]] + '（カテゴリコード「' + m[2] + '」から・推定）' : 'カテゴリコード「' + m[2] + '」';
      if (m[1] === 'WN') line = 'Acne Studios ウィメンズ（推定）';
      if (m[1] === 'MN') line = 'Acne Studios メンズ（推定）';
      if (m[1] === 'UX') line = 'Acne Studios ユニセックス（推定）';
    } else if (!(/^[A-Z]{1,2}\d{4,5}(-?[A-Z]{3}|-?\d{3})?$/.test(code) || /^[A-Z]{2}\d{7}$/.test(code) || /^[A-Z]\d{5}[A-Z]\d{2}$/.test(code) || /^[A-Z]{2}\d{4}-[A-Z0-9]{3}$/.test(code) || /^FNMNT[A-Z]{3}\d{6}$/.test(code) || /^[A-Z]\d{5}[A-Z0-9]{3}$/.test(code))) {
      return errBrand('acnestudios', code, '品番の形式が読み取れませんでした（例: FN-WN-KNIT000297 / B00592-900）。');
    }
    const extraUp = String(extraRaw || '').toUpperCase();
    const seasonM = extraUp.match(/\b(SS|AW|FW)(\d{2})\b/) || extraUp.match(/\b(\d{2})(SS|AW|FW)\b/);
    let season: string | null = null;
    if (seasonM) {
      const yy = seasonM[1].length === 2 && /^\d+$/.test(seasonM[1]) ? seasonM[1] : seasonM[2];
      const ss = /^\d+$/.test(seasonM[1]) ? seasonM[2] : seasonM[1];
      season = (2000 + parseInt(yy, 10)) + (ss === 'SS' ? 'SS' : 'AW') + '（補助欄のシーズン別記）';
    }
    return cpBrand('acnestudios', line, code, extraRaw, currentPrice, item, season, season ? 'medium' : 'low',
      '品番に年代情報は含まれていません。ジーンズの数字（1996 / 1981等）はフィット名で、製造年ではありません。同じスタイルが複数シーズンに現れる実例があり（FN-WN-TSHI000196はFW22/FW23両方）、連番の大小を年に変換できません。' + (season ? '表示シーズンは補助欄の別記によるものです。' : 'タグのシーズン別記（25AW等）があれば補助欄に入れてください。'),
      ['フェイスロゴ／1996スタンプロゴの有無、Blå Konst表記（デニムライン）', '連番の大小から年への換算表は作れません']);
  }
  export function parseABathingApe(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    let extra = String(extraRaw || '').toUpperCase();
    if (!code && !extra) return errBrand('abathingape', code, '品番を入力してください（例: 001PPJ201005M）');
    let season: string | null = null;
    let confidence: 'high' | 'medium' | 'low' = 'low';
    let plain = extra.match(/\b(FW|SS|AW)(\d{2})\b/);
    if (/^1J\d{2}-/.test(code)) { season = '2023年頃候補（1J接頭辞の実測6件からの推定・SS/AWは特定不可）'; }
    else if (/^1K\d{2}-/.test(code)) { season = '2024年頃候補（1K接頭辞の実測7件からの推定・SS/AWは特定不可）'; }
    else if (/NOWHERE/.test(extra)) { season = '2011年以前の目安（NOWHERE.CO.LTD表記・NIGO期）'; }
    else if (plain) { season = (2000 + parseInt(plain[2], 10)) + (plain[1] === 'SS' ? 'SS' : 'AW') + '（タグ別記）'; confidence = 'medium'; }
    let item = /^001[A-Z]{3}\d{6}[A-Z]?$/.test(code) ? '現行形式の品番' : (/^\d[A-Z]\d{2}-\d{3}-\d{3}$/.test(code) ? '旧形式の品番' : null);
    const bapeLine = /AAPE/.test(extra + code) ? 'AAPE（別ライン）' : (/BAPY/.test(extra + code) ? 'BAPY（別ライン）' : 'A BATHING APE');
    if (/NOWHERE/.test(extra) && /^001/.test(code)) season = null;
    return cpBrand('abathingape', bapeLine, code || extra, extraRaw, currentPrice, item, season, confidence,
      '品番から年代は読めません。NOWHERE.CO.LTD表記は2011年以前の目安ですが、現行形式品番との組み合わせは矛盾サインです。表記自体もコピー可能なため真贋の証明にはなりません。金タグ単独でも判定できません。AAPE/BAPYは別ラインで相場が分かれます。',
      ['タグ別記のシーズン（FW14 / 23SS等）があればそれが最良の年代情報です', '生産国だけで年代を断定しないでください']);
  }
  export function parseMaisonKitsune(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('maisonkitsune', code, '品番を入力してください（例: MM00313KM0321）');
    let m = code.match(/^[A-Z]([MW])[A-Z]?\d{5}[A-Z]{2}\d{4}/);
    if (!m && !/^[A-Z]{2,3}\d{5}[A-Z]{2}\d{4}/.test(code) && !/^(MTS\d{4}|MRUBT\d{2}[A-Z]{2}\d{4})$/.test(code)) {
      return errBrand('maisonkitsune', code, '品番の形式が読み取れませんでした（例: MM00313KM0321）。');
    }
    let line = 'Maison Kitsuné' + (m ? (m[1] === 'M' ? ' メンズ（推定）' : ' ウィメンズ（推定）') : '');
    const blocks = code.match(/^([A-Z]{2}\d{5})([A-Z]{2}\d{4})([PH]\d{3})?/);
    const item = blocks ? 'モデル「' + blocks[1] + '」/ 中間「' + blocks[2] + '」' + (blocks[3] ? ' / カラー「' + blocks[3] + '」' : '') + '（3ブロック分解）' : null;
    return cpBrand('maisonkitsune', line, code, extraRaw, currentPrice, item, null, 'low',
      '品番に年代情報は含まれていません。同じモデル（MM00313）でも中間ブロックが変わる実例があり（KM0307/KM0321）、中間ブロックは生地/シーズンバリアント系とみられますが正確な意味は未検証です。末尾はカラー側とみられます。',
      ['フォックスパッチの種類（Fox Head / Bold / Chillax等）はモデル名として検索キーになります', '生地コード（KM/KJ等）の意味は未確定のため判定に使っていません']);
  }
  const AMI_CATEGORIES: Record<string, string> = { KS: 'ニット', KC: 'ニット', SW: 'スウェット', LL: 'バッグ' };
  export function parseAmiParis(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('amiparis', code, '品番を入力してください（例: UKC368.018）');
    const seasonPrefix = code.match(/^([HE])(\d{2})(?=[A-Z])/);
    const bodyCode = seasonPrefix ? code.slice(3) : code;
    let m = bodyCode.match(/^(BF|AF|SP)?[A-Z]{1,3}([A-Z]{2})\d{3}/);
    if (!m) return errBrand('amiparis', code, '品番の形式が読み取れませんでした（例: UKC368.018 / BFUKS002.018）。');
    let item = AMI_CATEGORIES[m[2]] ? AMI_CATEGORIES[m[2]] + '（推定）' : null;
    const season = seasonPrefix ? (2000 + parseInt(seasonPrefix[2], 10)) + (seasonPrefix[1] === 'H' ? 'AW' : 'SS') + '候補（' + seasonPrefix[1] + seasonPrefix[2] + '接頭辞・未検証）' : null;
    return cpBrand('amiparis', 'AMI Paris', code, extraRaw, currentPrice, item, season, 'low',
      '本体品番に年代情報は含まれていません。生地コード中のAW（AW0001等）は秋冬シーズンの意味ではありません。' + (seasonPrefix ? '小売表記の「' + seasonPrefix[1] + seasonPrefix[2] + '」接頭辞（例: H25UKC367）はHiver/Été+年のシーズン符号の可能性がありますが、SS/AW対照実例による確認が取れていない未検証の候補です。' : '') + (m[1] ? 'BF接頭辞は旧形式の可能性がありますが、年代境界は未確定です。' : ''),
      ['区分文字（U/H/B等）の対応表は未確定のため判定に使っていません', '数字はモデル連番で年ではありません']);
  }
  const MARNI_CATEGORIES: Record<string, string> = { JU: 'ジャケット', PU: 'パンツ', CU: 'シャツ', GO: 'スカート', SC: 'バッグ／マフラー' };
  export function parseMarni(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('marni', code, '品番を入力してください（例: JUMU0189S1UTP771）');
    let m = code.match(/^([A-Z]{2})M([UA])\d{4}/);
    if (!m && !/^M\d{2}[A-Z]{2}\d{4}/.test(code) && !/^[A-Z]{4}\d{4}[A-Z0-9]{2,}$/.test(code) && !/^[A-Z]{5}\d{2}[A-Z]{3}/.test(code)) { // THJE0400GPUSCZ30 / THJET49EPH等
      return errBrand('marni', code, '品番の形式が読み取れませんでした（例: JUMU0189S1UTP771）。');
    }
    let item = m && MARNI_CATEGORIES[m[1]] ? MARNI_CATEGORIES[m[1]] + '（推定）' : (MARNI_CATEGORIES[code.slice(0, 2)] ? MARNI_CATEGORIES[code.slice(0, 2)] + '（推定）' : null);
    let line = 'Marni' + (m ? (m[2] === 'U' ? ' メンズ（推定）' : ' ウィメンズ（推定）') : (/^[A-Z]{4}\d{4}[A-Z]\d/.test(code) ? '' : '（旧形式の可能性）'));
    return cpBrand('marni', line, code, extraRaw, currentPrice, item, null, 'low',
      'この品番にシーズンは含まれていません。末尾の英数字はシーズンコードではありません（THJE0211X0が2023AWと2023SSの両表記）。末尾ブロック（00W25型）の意味は未検証で、W25=AW2025と断定しません。横断検索では末尾まで含めて照合してください。紙タグのシーズン表記と照合してください。',
      ['トランク／トロピカリア等の定番モデル名で横断検索してください', '形式世代の境界年は未確定のため年代は断定しません']);
  }
  export function parseMsgm(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('msgm', code, '品番を入力してください（例: 3541MDL08）');
    const kids = code.match(/^F([34])[A-Z0-9]{3,}/);
    if (kids) {
      return cpBrand('msgm', 'MSGM キッズ（推定）', code, extraRaw, currentPrice, null,
        (2020 + parseInt(kids[1], 10)) + '年頃（推定）', 'low',
        'キッズ形式（F4始まり=2024AWの実例4件、F3始まり=2023AWの実例1件）からの年代推定です。実例数が少なく、SS/AWは断定しません。',
        ['モデル名・ロゴ仕様で横断検索してください']);
    }
    if (!/^\d{4}M[A-Z][A-Z0-9]{2,4}/.test(code) && !/^\d{2}[A-Z]{3}-[A-Z]{3}\d{2}$/.test(code)) {
      return errBrand('msgm', code, '品番の形式が読み取れませんでした（例: 3541MDL08）。');
    }
    return cpBrand('msgm', 'MSGM', code, extraRaw, currentPrice, null, null, 'low',
      'この品番にシーズンは含まれていません（3541系が2023AW・2024AW・2026AWに跨る等、同じ数字が複数シーズンに使われます）。後段ブロック（例: 3541MDL08 237761 99の後段）は素材/カラー側とみられます。「品番タグにシーズンコードがある」という一般論を根拠に年代は出しません。紙タグのシーズン表記と照合してください。',
      ['モデル名・ロゴ仕様で横断検索してください']);
  }
  export function parseDsquared2(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('dsquared2', code, '品番を入力してください（例: S71LB1165）');
    let m = code.match(/^S\d{2}([A-Z]{2})(\d{4})/);
    if (!m) return errBrand('dsquared2', code, '品番の形式が読み取れませんでした（例: S71LB1165 / S74AM1463）。');
    let item = (m[1] === 'LB' || m[1] === 'LA') ? 'デニムパンツ（推定）' : (m[1] === 'AM' ? 'ジャケット／アウター（推定）' : null);
    return cpBrand('dsquared2', 'Dsquared2', code, extraRaw, currentPrice, item, null, 'low',
      'この品番にシーズンは含まれていません。LB連番の大小と年は実測で一致しません（S72LB0680が2023AW、S71LB1469が2026SS、S71LB1621が2025AW表記等）。末尾の生地/カラーブロック（D30011_470型）まで含めて横断検索してください。同じスタイルが複数シーズン販売されます。モデル名（SKATER / COOL GUY等）と紙タグのシーズン表記で確認してください。',
      ['RAGTAGのブランド表示名は「DSQUARED」（2なし）が確認されていますが、?br=の正確な値は未検証です', '区分数字（71/74等）の対応表は未確定です']);
  }
  const NEIL_CATEGORIES: Record<string, string> = { JT: 'Tシャツ', JS: 'スウェット', GI: 'ジャケット', PA: 'パンツ', CA: 'コート', DE: 'デニム', CM: 'シャツ' };
  export function parseNeilBarrett(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    let extra = String(extraRaw || '');
    if (!code) return errBrand('neilbarrett', code, '品番を入力してください（例: PBJT692S）');
    let m = code.match(/^P?B([A-Z]{2})\d{2,3}[A-Z]?/) || code.match(/^NBV7([A-Z]{2})\d{3}[A-Z0-9]*$/); // NBV7JT007S等
    if (!m) return errBrand('neilbarrett', code, '品番の形式が読み取れませんでした（例: PBJT692S / PBGI538 / NBV7JT007S）。');
    let item = NEIL_CATEGORIES[m[1]] ? NEIL_CATEGORIES[m[1]] + '（推定）' : null;
    let r = cpBrand('neilbarrett', 'Neil Barrett', code, extraRaw, currentPrice, item, null, 'low',
      'この品番にシーズンは含まれていません。数字の大小で新旧は判断できません。紙タグのシーズン表記と照合してください。',
      ['サンダーボルト等のアイコンモチーフでモデルを特定してください', '国内正規品は「ニールバレットジャパン」タグ付きが流通の目安になります（年代判定には使えません）']);
    if (/ニールバレットジャパン/.test(extra)) r.alerts.push({ level: 'info', text: '国内正規タグの表記が確認できました（年代の根拠にはなりません）。' });
    if (/BLACKBARRETT/i.test(extra + code)) r.alerts.push({ level: 'warn', text: 'Blackbarrettはセカンダリーのスポーツウェアラインです（年代は未検証）。メインラインとして出品されていないか確認してください。' });
    if (code.length > 8) r.alerts.push({ level: 'info', text: '後段ブロック（生地/カラー側とみられます）まで含めて横断検索してください。' });
    return r;
  }
  export function parseWoolrich(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    let extra = String(extraRaw || '');
    if (!code && !extra) return errBrand('woolrich', code, '品番を入力してください（例: CFWOOU0483MBUT0001）');
    let item = /^CFWO[A-Z]{2}\d{4}[A-Z]{4}\d{4}/.test(code) ? '現行企画の品番（モデル検索キー）' : null;
    const wInput = (code + ' ' + extra).toUpperCase();
    let wSeason: string | null = null;
    if (/WOOLEN MILLS/.test(wInput)) wSeason = '2006年以降（Woolrich Woolen Mills・ファッションライン）';
    else if (/JOHN RICH/.test(wInput)) wSeason = '欧州ライセンス名義（John Rich & Bros・年代幅はタグ実物で確認）';
    else if (/写実的羊|赤スクリプト/.test(extra)) wSeason = '1930〜1960年代頃（羊ロゴ世代・目安）';
    else if (/輪郭羊/.test(extra)) wSeason = '1960〜1980年代頃（羊ロゴ世代・目安）';
    else if (/羊なし/.test(extra)) wSeason = '2000〜2010年代頃（羊ロゴ世代・目安）';
    return cpBrand('woolrich', 'Woolrich', code || extra, extraRaw, currentPrice, item, wSeason, 'low',
      'Woolrichの品番から年・シーズンを読むルールは確認できていません。' + (/USA製|アメリカ製/.test(extra) ? 'USA製は工場閉鎖（2018年末説／2013年説で資料が揺れます）以前の目安です。' : '') + 'ヴィンテージのタグ世代説は目安で、断定できません。羊マークがないこと自体も異常の根拠にはなりません。Arctic Parka登場年も説が割れるため年代下限に使いません。',
      ['タグ色・生産国（USA製／カナダ製／欧州近隣国製）で大まかな年代幅が変わる旨は参考程度に留めてください', 'USA製ヴィンテージ・初期Arctic Parkaは相場レンジを大きく超えることがあります']);
  }
  const CIOTA_CATEGORIES: Record<string, string> = { PT: 'パンツ', JK: 'ジャケット', CS: 'カットソー', SH: 'シャツ', KN: 'ニット', CO: 'コート', BZ: 'ブルゾン' };
  export function parseCiota(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('ciota', code, '品番を入力してください（例: PTLM-30STB）');
    let m = code.match(/^([A-Z]{2})LM-/);
    if (!m && !/^[A-Z]{4}-/.test(code)) return errBrand('ciota', code, '品番の形式が読み取れませんでした（例: PTLM-30STB / CSLM-147）。');
    let item = m && CIOTA_CATEGORIES[m[1]] ? CIOTA_CATEGORIES[m[1]] + '（推定）' : null;
    return cpBrand('ciota', 'CIOTA', code, extraRaw, currentPrice, item, null, 'low',
      'CIOTAの品番に年代情報は含まれていません。連番順とシーズンが逆転する実例があり（PTLM-157=25SS、PTLM-160=24AW）、連番レンジ推定はできません。英字混じり型番（PTLM-25BG型）も同体系です。別注品でもメーカー品番はCIOTA側に残ります。',
      ['別注品は小売側品番が付く場合があります', '品番は横断検索キーとして使ってください']);
  }
  export function parseHenderScheme(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('henderscheme', code, 'モデル名・品番を入力してください（例: mip-28）');
    let m = code.match(/^MIP-?(\d{1,2})$/);
    let item = m ? 'mip-' + m[1] + '（オマージュライン連番）' : (/^[A-Z]{2}-[A-Z]{2}-[A-Z]{3}$/.test(code) ? '英字コード形式（例: wt-rc-fbf=財布系）' : null);
    let guide = m ? ({  '1': 'mip-01は2011SS発売', '8': 'mip-08は2013年頃', '17': 'mip-17は2017年', '28': 'mip-28は2023年Winter/Spring', '29': 'mip-29は2023AW商品'  } as Record<string, string>)[String(parseInt(m[1], 10))] : null;
    return cpBrand('henderscheme', 'Hender Scheme', code, extraRaw, currentPrice, item, null, 'low',
      '品番から製造年は分かりません。mip番号は発売順の連番であり年ではありません（番号が大きいほど後のモデル）。' + (guide ? guide + 'という目安がありますが、間隔は不均一で換算はできません。' : '同モデルが複数年にわたり再販される場合があります。'),
      ['ヌメ革の経年変化（アメ色化）は使用感の目安であり年代判定には使えません', 'コレクション表記はwinter/spring・summer/fall形式です']);
  }
  const PORTER_SERIES: Record<string, string> = { '622': 'TANKER', '592': 'SMOKY', '822': 'LIFT', '037': 'COUNTER（要再確認）', '703': 'HEAT', '689': 'FLASH', '650': 'DRAWING', '653': 'DILL', '737': 'HYBRID', '697': 'FUTURE', '886': 'GHILLIE', '882': 'CASPER系', '627': 'TENSION', '512': 'ANGLE', '504': 'EINS', '162': 'NEED', '231': 'HERITAGE', '376': 'PX TANKER', '802': 'LOVE&PORTER' };
  export function parsePorter(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').replace(/\s+/g, '');
    if (!code) return errBrand('porter', code, '品番を入力してください（例: 622-76963）');
    let m = code.match(/^(\d{3})-(\d{5})$/);
    if (!m) {
      if (/^\d{8}$/.test(code)) {
        return cpBrand('porter', 'HEAD PORTERの可能性（別ブランド）', code, extraRaw, currentPrice, '8桁数字形式（例: 47000487）', null, 'low',
          '8桁数字形式はHEAD PORTER（藤原ヒロシの別ブランド）の品番形式の可能性があります。PORTER（吉田カバン）のシリーズ番号形式（622-76963等）とは別体系で、この品番から年代は読めません。ブランド表記を確認してください。',
          ['HEAD PORTER / POTR / PORTER CLASSICはそれぞれ別ブランド・別ラインです']);
      }
      if (/^POTR/i.test(code)) {
        return cpBrand('porter', 'POTRの可能性（別ライン）', code, extraRaw, currentPrice, null, null, 'low',
          'POTRは吉田カバンの別ラインで、PORTERのシリーズ番号形式とは別体系です。この品番から年代は読めません。',
          ['ブランド表記を確認してください']);
      }
      return errBrand('porter', code, '品番の形式が読み取れませんでした（例: 622-76963）。本体に品番表記がない個体も多く、欠如は異常ではありません。');
    }
    let item = PORTER_SERIES[m[1]] ? PORTER_SERIES[m[1]] + 'シリーズ' : 'シリーズ番号 ' + m[1] + '（未収録）';
    return cpBrand('porter', 'PORTER（吉田カバン）', code, extraRaw, currentPrice, item, null, 'low',
      'PORTERの品番に製造年は含まれていません。同じ型でも品番が改番されている場合があります（例: TANKER 622-66963→622-76963）。PORTER CLASSICとは別ブランドです。',
      ['YKKファスナー、スナップ刻印、内側タグの日本製表記は整合性チェックであり真贋保証ではありません', 'QR管理タグの導入年は未確定のため判定に使っていません']);
  }
  export function parseDiesel(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('diesel', code, '品番を入力してください（例: A03594 09C51）');
    let item = null;
    const dieselSplit = code.match(/^(A\d{5})-?([A-Z0-9]{5})$/);
    if (dieselSplit) item = 'スタイル「' + dieselSplit[1] + '」/ ウォッシュ・カラー「' + dieselSplit[2] + '」' + (dieselSplit[1] === 'A03594' ? '（1979 SLEENKERの実例）' : '');
    else if (/^A\d{5}[A-Z0-9]{5}/.test(code) || /^A\d{5}-\d{2}[A-Z]\d{2}-\d{2}$/.test(code) || /^[AX]\d{5}(-?[A-Z0-9]{5})?$/.test(code)) item = '現行形式（型+ウォッシュコード）';
    else if (/^[JY]\d{5}[A-Z0-9]{5}/.test(code) || /^[JY]\d{5}[A-Z]\d{4}[A-Z]\d{4}$/.test(code)) item = 'J/Y始まり形式（年代情報なし）';
    else if (/^00[A-Z]{4}/.test(code)) item = '旧形式の可能性（切替時期は未確認）';
    else return errBrand('diesel', code, '品番の形式が読み取れませんでした（例: A0359409C51 / 00SXJN）。');
    return cpBrand('diesel', 'DIESEL', code, extraRaw, currentPrice, item, null, 'low',
      'DIESELの品番に年代情報は含まれていません。「1979」等はモデル名の一部で、製造年ではありません。同型同ウォッシュが複数年販売されます。',
      ['モデル名（SLEENKER / LARKEE / WAYKEE等）とウォッシュコードで横断検索してください']);
  }
  const LIMI_CATEGORIES: Record<string, string> = { S: 'スカート', P: 'パンツ', J: 'ジャケット', K: 'ニット' };
  export function parseLimiFeu(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('limifeu', code, '品番を入力してください（例: LR-P16-900）');
    let m = code.match(/^L[A-Z]-([A-Z])\d{2}-\d{3}(?:-\d+)?$/);
    if (!m) return errBrand('limifeu', code, '品番の形式が読み取れませんでした（例: LR-P16-900 / LA-S93-110）。');
    let item = LIMI_CATEGORIES[m[1]] ? LIMI_CATEGORIES[m[1]] + '（推定）' : null;
    return cpBrand('limifeu', 'LIMI feu', code, extraRaw, currentPrice, item, null, 'low',
      'LIMI feuの品番からシーズンは判別できません。2文字目はシーズン文字ではなく、ヨウジヤマモト本体のシーズン文字表は使えません。定番品は同品番で継続販売されます。',
      ['サイズ表記（S/2等の混在）・洗濯表示世代は年代の目安程度に留めてください（境界年の適用は未検証）', '他接頭辞（LA-等）の意味は未検証です']);
  }
  const SYTE_CATEGORIES: Record<string, string> = { J: 'ジャケット', P: 'パンツ', B: 'シャツ／ブラウス', T: 'Tシャツ', K: 'ニット', C: 'コート', V: 'ベスト' };
  export function parseSyte(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('syte', code, '品番を入力してください（例: US-T12-018）');
    let m = code.match(/^U[A-Z]-([A-Z])\d{2}-\d{3}(?:-\d+)*$/);
    if (!m) return errBrand('syte', code, '品番の形式が読み取れませんでした（例: US-T12-018 / UB-K08-611）。');
    let item = SYTE_CATEGORIES[m[1]] ? SYTE_CATEGORIES[m[1]] + '（推定）' : null;
    return cpBrand('syte', "S'YTE", code, extraRaw, currentPrice, item, null, 'low',
      "S'YTEの品番2文字目はシーズン文字ではありません。ヨウジヤマモト本体の表で読むと誤判定になります（偶然一致する例があります。US-T12-018は24SSでも品番から年は読めません）。開始年（2014年説）は未検証です。",
      ['洗濯表示世代は年代の目安程度に留めてください']);
  }
  export function parseEdwin(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('edwin', code, '品番を入力してください（例: E403-86）');
    let item = null;
    let m = code.match(/^E?(403|503|502|504|505)\b/);
    if (/^E503\d{2}$/.test(code)) item = '503シリーズ Lot形式（例: E50343・年代情報なし）';
    else if (m) item = m[1] + 'シリーズ' + (m[1] === '403' ? '（開始年1981年説は未検証）' : m[1] === '503' ? '（1997年発売のシリーズ）' : '');
    else if (/^JM[HW]\d+/.test(code)) item = 'ジャージーズ系（推定）';
    else if (/^TA\d{4}-\d{3,4}-\d{2}$/.test(code) || /^EDW-\d{4}$/.test(code)) item = '国内品番形式（年代情報なし）';
    else if (/^E(505|555)\d{2}$/.test(code)) item = '505系（E50540/E55550等・2023年再デビュー実例あり、年代断定不可）';
    else if (/^ED[GB]\d{5}\d{0,2}$/.test(code)) item = '国内品番形式（EDG/EDB系・年代情報なし）';
    else if (/^(CW|SN|SW)\d{5,6}(_[A-Z])?$/.test(code) || /^E\d{6}$/.test(code) || /^\d{11}$/.test(code) || /^(EDW|GMT|GM|SLW|EEW|EZD|JWE)[0-9A-Z-]{2,}$/.test(code)) item = '国内品番形式（年代情報なし）';
    else return errBrand('edwin', code, '品番の形式が読み取れませんでした（例: E403-86 / JMH03）。');
    return cpBrand('edwin', 'EDWIN', code, extraRaw, currentPrice, item, null, 'low',
      'この品番にシーズンは含まれていません。シリーズ開始年は下限情報にしかならず、個体の年代は品番では分かりません（同品番が現行販売される例があります）。',
      ['末尾数字は仕様・色の区別と推定されますが対応表は未確認です']);
  }
  export function parseNudieJeans(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let input = (String(codeRaw || '') + ' ' + String(extraRaw || '')).trim();
    if (!input) return errBrand('nudiejeans', '', 'スタイルコードかフィット名を入力してください（例: 112019 / Lean Dean）');
    const NUDIE_FITS: Record<string, string> = { 'LEAN DEAN': 'Lean Dean（スリムテーパード）', 'GRIM TIM': 'Grim Tim（スリムストレート）', 'THIN FINN': 'Thin Finn（スリム）', 'STEADY EDDIE': 'Steady Eddie / II（レギュラーテーパード）', 'GRITTY JACKSON': 'Gritty Jackson（レギュラーストレート）', 'TUFF TONY': 'Tuff Tony（ハイウエスト・ルーズ）' };
    const fitKey = Object.keys(NUDIE_FITS).find(k => input.toUpperCase().includes(k));
    let item = fitKey ? NUDIE_FITS[fitKey] : (/^\d{6}$/.test(input.replace(/\s+/g, '')) ? 'スタイルコード（検索キー）' : 'フィット名／ウォッシュ名（検索キー）');
    return cpBrand('nudiejeans', 'Nudie Jeans', input, extraRaw, currentPrice, item, null, 'low',
      'スタイルコードから年代は分かりません。同コードが複数年販売されます。フィット名（Lean Dean / Grim Tim等）とウォッシュ名で横断検索してください。',
      ['セルビッジ／ドライ等の仕様は相場に影響しますが年代判定には使えません']);
  }

  /* ============ 2026-12-21 ブランド拡張（93→101） ============
   * 根拠: シーズン明記のある出品・小売掲載との照合（VALIDATION.md参照）。
   * 公式デコード表は未公開。例外実例があるブランドは確度を下げて明記する。 */

  /* WACKO MARIA: YY+SS/FW-WM?-XX## 形式でシーズン明示（実例多数）。
   * WMGP等の小物・定番系はシーズンなし。 */
  export function parseWackoMaria(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('wackomaria', code, '品番を入力してください（例: 24FW-WMO-BL15）');
    let r = baseResult('wackomaria', code, 'full');
    r.line = 'WACKO MARIA';
    let m = code.match(/^(\d{2})(SS|FWE|FW|AW)-WM([A-Z])-([A-Z]{2})\d{2}/);
    if (m) {
      r.season = (2000 + parseInt(m[1], 10)) + (m[2] === 'SS' ? 'SS' : 'AW') + '（品番内シーズン明示）';
      r.confidence = 'high';
      const WACKO_TAIL: Record<string, string> = { ML: 'ミリタリー系（推定）', BL: 'ブルゾン系（推定）', DC: 'Dickiesコラボ', BC: 'BARACUTAコラボ', NA: 'NANGAコラボ', WT: 'WILD THINGSコラボ', SW: 'SPIEWAKコラボ', LE: 'Leeコラボ', WG: 'Wranglerコラボ' };
      const WACKO_LINE: Record<string, string> = { O: 'WMO', S: 'WMS（シャツ系・推定）', P: 'WMP（パンツ系・推定）', A: 'WMA（小物系・推定）', C: 'WMC（カットソー系・推定）' };
      r.item = WACKO_TAIL[m[4]] || null;
      if (WACKO_LINE[m[3]]) r.line = 'WACKO MARIA ' + WACKO_LINE[m[3]];
      if (m[2] === 'FWE') r.alerts.push({ level: 'info', text: '「25FWE-」型のE付き変則形式（例: 25FWE-WMC-SS03）として受け付け、FW（秋冬）として読んでいます。Eの意味は未確認です。' });
      if (['WG', 'LE', 'DC', 'BC', 'NA', 'WT', 'SW'].includes(m[4])) r.alerts.push({ level: 'info', text: '末尾コードはコラボ相手（DC=Dickies / BC=BARACUTA / NA=NANGA / WT=WILD THINGS / SW=SPIEWAK / LE=Lee / WG=Wrangler等の実例）を示す場合があります。コラボ品は相場が別枠になります。' });
      r.checkpoints = ['コラボ品（Wrangler / Lee / Dickies等）は相手側タグと合わせて確認してください', '定番再販品は同型でもシーズンが変わるため品番の年を優先してください'];
      return finishPrice(r, currentPrice);
    }
    if (/^WM[A-Z]{2}-/.test(code)) {
      return cpBrand('wackomaria', 'WACKO MARIA', code, extraRaw, currentPrice, '小物・定番系（推定）', null, 'low',
        'この形式（WMGP-RG19等）の品番にシーズンは含まれていません。モデル名で横断検索してください。',
        ['コラボ品は相手側タグと合わせて確認してください']);
    }
    return errBrand('wackomaria', code, '品番の形式が読み取れませんでした（例: 24FW-WMO-BL15 / 23SS-WMS-TE01）。');
  }

  /* HUMAN MADE: HM+シーズン番号（26=2023AW / 28=2024AW / 30=2025AW / 32=2026AW
   * 実例照合。偶数=AW、奇数=SSと推定）。HM03等の例外実例あり確度medium。 */
  const HUMANMADE_CATEGORIES: Record<string, string> = { TE: 'Tシャツ', JK: 'ジャケット', CS: 'スウェット／カットソー（推定）', PT: 'パンツ（推定）', KN: 'ニット（推定）', AC: 'アクセサリー（推定）', SH: 'シャツ（推定）' };
  export function parseHumanMade(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('humanmade', code, '品番を入力してください（例: HM30CS005）');
    let m = code.match(/^HM(\d{2})([A-Z]{2})\d{3}/);
    if (!m) return errBrand('humanmade', code, '品番の形式が読み取れませんでした（例: HM30CS005 / HM28JK043）。');
    let r = baseResult('humanmade', code, 'partial');
    r.line = 'HUMAN MADE';
    r.item = HUMANMADE_CATEGORIES[m[2]] ? HUMANMADE_CATEGORIES[m[2]] + '（推定）' : null;
    let n = parseInt(m[1], 10);
    if (n >= 10 && n <= 40) {
      let year = 2010 + Math.ceil(n / 2);
      r.season = year + (n % 2 === 0 ? 'AW' : 'SS') + '候補（シーズン番号' + n + 'からの推定）';
      r.seasonCandidates = [year + (n % 2 === 0 ? 'AW' : 'SS')];
      r.confidence = n % 2 === 0 ? 'medium' : 'low';
      r.alerts.push({ level: 'warn', text: 'シーズン番号の対応（26=2023AW、28=2024AW、30=2025AW、32=2026AW）は出品実例の照合による推定です。奇数番号は表記が割れる実例があります（HM29SH026/HM29CS029が2025AW表記）。HM03JK042が2025年発売とされる等の例外実例もあるため、紙タグのシーズン表記があればそちらを優先してください。' });
    } else {
      r.alerts.push({ level: 'warn', text: 'シーズン番号「' + m[1] + '」は照合範囲外のため年代は判定しません。紙タグのシーズン表記を確認してください。' });
    }
    r.checkpoints = ['コラボ品（adidas / KAWS等）は相場が別枠になります', 'ハートロゴの刺繍・プリント位置はモデルごとに異なるため単独では判定に使えません'];
    return finishPrice(r, currentPrice);
  }

  /* LAD MUSICIAN: 21YY=SS / 22YY=AW（2121=21SS、2221=21AW、2123=23SS、
   * 2219=19AW等の実例照合）。2323-103（23SS復刻）等の例外あり。 */
  const LAD_CATEGORIES: Record<string, string> = { '0': 'ニット（推定）', '1': 'シャツ（推定）', '3': 'ジャケット／コート（推定）', '5': 'パンツ（推定）', '6': 'パーカー／トラックジャケット（推定）', '7': 'Tシャツ（推定）', '9': 'バッグ・小物（推定）' };
  export function parseLadMusician(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('ladmusician', code, '品番を入力してください（例: 2221-031 / 2123-552）');
    let m = code.match(/^(21|22)(\d{2})-?(\d)(\d{2})$/);
    if (!m) return errBrand('ladmusician', code, '品番の形式が読み取れませんでした（例: 2221-031 / 2123-552）。旧形式の品番は未調査です。');
    let r = baseResult('ladmusician', code, 'full');
    r.line = 'LAD MUSICIAN';
    r.item = LAD_CATEGORIES[m[3]] || null;
    r.season = (2000 + parseInt(m[2], 10)) + (m[1] === '21' ? 'SS' : 'AW') + '候補（品番形式からの推定）';
    r.seasonCandidates = [(2000 + parseInt(m[2], 10)) + (m[1] === '21' ? 'SS' : 'AW')];
    r.confidence = 'medium';
    r.alerts.push({ level: 'warn', text: '21YY=SS / 22YY=AWは出品実例の照合による推定です。2323-103（23SS復刻シャツ）のような例外実例があるため、復刻・別注品は紙タグのシーズン表記を優先してください。' });
    r.checkpoints = ['花柄プリント等の人気柄は復刻されることがあり、シーズンで相場が分かれます', 'サイズ表記は42/44/46等の独自スケールです'];
    return finishPrice(r, currentPrice);
  }

  /* TheSoloist.: 接頭英字.連番+SS/AW+YY でシーズン明示（sj.0013AW22等）。
   * 接頭辞のカテゴリ対応は sj=ジャケット等の実例範囲のみ。 */
  const SOLOIST_CATEGORIES: Record<string, string> = { SJ: 'ジャケット（推定）', SS: 'シャツ（推定）', SK: 'ニット（推定）', SBC: 'カットソー／パーカー（推定）', SC: 'Tシャツ（推定）', SP: 'ショーツ／パンツ（推定）', SA: '小物（推定）', SF: 'シューズ（推定）', SG: 'カテゴリ未特定（sg.形式）' };
  export function parseTheSoloist(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('thesoloist', code, '品番を入力してください（例: sj.0013AW22）');
    let m = code.match(/^([A-Z]{2,3})\.?(\d{4})([A-Z])?(SS|AW)(\d{2})$/);
    if (!m) {
      const noSeason = code.match(/^([A-Z]{2,3})\.?(\d{4})[A-Z]?$/);
      if (noSeason) {
        return cpBrand('thesoloist', 'TAKAHIROMIYASHITA TheSoloist.', code, extraRaw, currentPrice, SOLOIST_CATEGORIES[noSeason[1]] || null, null, 'low',
          'シーズン表記なし形式（例: sg.0264）として受け付けていますが、この品番から年代は読めません。シーズン付き形式（sj.0036AW25等）や紙タグのシーズン表記を確認してください。',
          ['NUMBER (N)INE期（〜2009年）の品番体系とは別物です']);
      }
      const dropped = code.match(/^\d{4,5}(SS|AW)(\d{2})$/);
      if (dropped) {
        const dr = baseResult('thesoloist', code, 'partial');
        dr.line = 'TAKAHIROMIYASHITA TheSoloist.（接頭辞落ち形式・推定）';
        dr.season = (2000 + parseInt(dropped[2], 10)) + dropped[1] + '（品番内シーズン明示・接頭辞なし）';
        dr.confidence = 'medium';
        dr.alerts.push({ level: 'warn', text: '接頭辞が落ちた表記（例: 00010AW25型）として、末尾のシーズン部分のみ読んでいます。タグ実物で接頭辞を確認してください。' });
        dr.checkpoints = ['NUMBER (N)INE期（〜2009年）の品番体系とは別物です'];
        return finishPrice(dr, currentPrice);
      }
      return errBrand('thesoloist', code, '品番の形式が読み取れませんでした（例: sj.0013AW22 / ss.0027AW25 / sg.0264）。');
    }
    let r = baseResult('thesoloist', code, 'full');
    r.line = 'TAKAHIROMIYASHITA TheSoloist.';
    r.item = SOLOIST_CATEGORIES[m[1]] || null;
    r.season = (2000 + parseInt(m[5], 10)) + m[4] + '（品番内シーズン明示）';
    if (m[3]) r.alerts.push({ level: 'info', text: '連番末尾の英字「' + m[3] + '」（例: sp.0010cSS25 / ss.0004bAW24）の意味は未確認です。シーズンは末尾表記から読んでいます。' });
    r.confidence = 'high';
    r.checkpoints = ['NUMBER (N)INE期（〜2009年）の品番体系とは別物です。混同しないでください', 'コラボ品（Converse / New Era等）は相場が別枠になります'];
    return finishPrice(r, currentPrice);
  }

  /* AMBUSH: BMxx###[S/F]YY…（S23=2023SS、F21/F23=AWの実例照合）。
   * ジュエリー系は別体系のためcheckpoint扱い。 */
  export function parseAmbush(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('ambush', code, '品番を入力してください（例: BMAB023S23JER001）');
    let m = code.match(/^BM[A-Z]{2}\d{3}([SF])(\d{2})/);
    if (m) {
      let r = baseResult('ambush', code, 'partial');
      r.line = 'AMBUSH';
      r.season = (2000 + parseInt(m[2], 10)) + (m[1] === 'S' ? 'SS' : 'AW') + '候補（品番形式からの推定）';
      r.seasonCandidates = [(2000 + parseInt(m[2], 10)) + (m[1] === 'S' ? 'SS' : 'AW')];
      r.confidence = 'medium';
      r.alerts.push({ level: 'warn', text: 'S=SS / F=AW（Fall）は出品実例（BMAB023S23=2023SS、BMEH010F23等）の照合による推定です。Certilogoタグの照合結果があればそちらを優先してください。' });
      r.checkpoints = ['Certilogoタグの有無と公式照合結果', 'Nikeコラボ品は相手側品番でも検索してください'];
      return finishPrice(r, currentPrice);
    }
    if (/^\d{8}$/.test(code) && !/POW|TEDDY/.test(String(extraRaw || '').toUpperCase())) {
      return cpBrand('ambush', 'AMBUSH（数字形式・新形式の可能性）', code, extraRaw, currentPrice, 'アパレル（推定）', null, 'low',
        '8桁数字形式（例: 12115757=2025SS LOGO TEEの実例）として受け付けています。BM形式からの移行時期は未確認で、この品番から年代・シーズンは読めません。数字形式だから偽物というわけではありません。Certilogoタグの照合結果があればそちらを優先してください。',
        ['Certilogoタグの有無と公式照合結果', 'モデル名で横断検索してください']);
    }
    if (/^\d{8}/.test(code) || /POW|TEDDY/.test(String(extraRaw || '').toUpperCase())) {
      return cpBrand('ambush', 'AMBUSH（ジュエリー）', code, extraRaw, currentPrice, 'ジュエリー（推定）', null, 'low',
        'ジュエリー系の品番にシーズンは含まれていません。モデル名（POW! / TEDDY BEAR等）で横断検索してください。',
        ['シルバー925刻印・ロゴ刻印の位置はモデルごとに異なります']);
    }
    return errBrand('ambush', code, '品番の形式が読み取れませんでした（例: BMAB023S23JER001 / BMEN011F21FAB001）。');
  }

  /* Maison MIHARA YASUHIRO: 英字+シーズン番号+カテゴリ（11=2023AW、13=2024AW、
   * 15=2025AW、17=2026AW実例。偶数=SS推定）。FW系シューズは定番再販で年なし。 */
  const MIHARA_CATEGORIES: Record<string, string> = { BL: 'ブルゾン／ジャケット（推定）', JK: 'ジャケット（推定）', FW: 'シューズ', PT: 'パンツ（推定）', KN: 'ニット（推定）', TS: 'Tシャツ（推定）', SH: 'シャツ（推定）', PO: 'ポロシャツ（推定）', CD: 'カーディガン（推定）', BG: 'バッグ（推定）' };
  export function parseMiharaYasuhiro(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('miharayasuhiro', code, '品番を入力してください（例: A13BL054 / A01FW702）');
    let m = code.match(/^([A-Z])(\d{2})([A-Z]{2})\d{3}/);
    if (!m) return errBrand('miharayasuhiro', code, '品番の形式が読み取れませんでした（例: A13BL054 / J15BL142 / A01FW702）。');
    let r = baseResult('miharayasuhiro', code, 'partial');
    r.line = 'Maison MIHARA YASUHIRO';
    r.item = MIHARA_CATEGORIES[m[3]] || null;
    let n = parseInt(m[2], 10);
    if (n <= 2) {
      r.alerts.push({ level: 'warn', text: 'シューズ系（A01FW702=PETERSON等）は定番として複数年にわたり再販されるため、品番から年代は判定しません。モデル名とカラーで横断検索してください。' });
      r.confidence = 'low';
    } else if (n >= 3 && n <= 25) {
      let year = 2017 + Math.ceil((n + 1) / 2); // 11=2023AW / 14=2025SS / 15=2025AW
      r.season = year + (n % 2 === 1 ? 'AW' : 'SS') + '候補（シーズン番号' + n + 'からの推定）';
      r.seasonCandidates = [year + (n % 2 === 1 ? 'AW' : 'SS')];
      r.confidence = (m[3] === 'FW' || m[3] === 'BG') ? 'low' : 'medium';
      r.alerts.push({ level: 'warn', text: 'シーズン番号の対応（11=2023AW、13=2024AW、14=2025SS、15=2025AW、17=2026AW）は出品実例の照合による推定です。アパレルは偶数=SSが複数実例で一致します。' + ((m[3] === 'FW' || m[3] === 'BG') ? 'ただしシューズ・バッグ（FW/BG）は同じ番号でもAW表記になる実例があり（A14FW701/A14BG712が2025AW表記）、候補表示に留めます。' : '') + '先頭英字（A/B/J等）のライン対応は未特定です。' });
    }
    r.checkpoints = ['2016年にMIHARA YASUHIROからMaison MIHARA YASUHIROへ改名。旧名義品は年代の目安になります', 'オリジナルソール系シューズはモデル名（PETERSON / BLAKEY等）で相場が分かれます'];
    return finishPrice(r, currentPrice);
  }

  /* Y-3: adidasスタイルコード（英字2+数字4）。シーズンは含まれない。
   * モデル名での横断検索が前提のcheckpoint型。 */
  export function parseY3(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('y3', code, 'スタイルコードを入力してください（例: EH2272 / JM7847 / B35673）');
    const oldForm = /^[A-Z]\d{5}$/.test(code);
    if (!/^[A-Z]{2}\d{4}$/.test(code) && !/^[A-Z]{2}\d{4}[-/]/.test(code) && !oldForm) {
      return errBrand('y3', code, 'スタイルコードの形式が読み取れませんでした（例: EH2272 / JM7847 / B35673）。');
    }
    const mmyy = String(extraRaw || '').match(/\b(0[1-9]|1[0-2])\/(\d{2})\b/);
    const season = mmyy ? (2000 + parseInt(mmyy[2], 10)) + '年' + parseInt(mmyy[1], 10) + '月製造候補（補助欄MM/YY・推定）' : null;
    return cpBrand('y3', 'Y-3（adidas × Yohji Yamamoto）', code, extraRaw, currentPrice, oldForm ? '旧形式スタイルコード（英字1+数字5・検索キー）' : 'スタイルコード（検索キー）', season, 'low',
      'Y-3のスタイルコードにシーズンは含まれていません。' + (oldForm ? '英字1+数字5の旧形式（例: B35673=2022年再販Qasa High、S82123、S83174=2015年）として受け付けています。' : '') + '同じモデルが複数年にわたり再販され、コードが変わる／続く両方があります。モデル名（YOHJI PRO / QASA等）と合わせて横断検索してください。' + (season ? '製造年月の読みは出品者表記ベースで未検証のため候補・推定です。' : 'シューズの製造年月（MM/YY）があれば補助欄に入れてください。'),
      ['Yohji Yamamoto本体の型番体系（HR-C80-002等）とは別物です。混同しないでください', 'ケアタグの製造年月表記があれば年代の目安になります（未検証）']);
  }

  /* Carhartt WIP: I+数字6桁（+カラーサフィックス）。シーズンは含まれない。
   * 米国Carhartt（数字6桁・J001等）との混同注意のcheckpoint型。 */
  export function parseCarharttWip(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('carharttwip', code, '品番を入力してください（例: I032939-24S-D602）');
    if (/^I\d{6}/.test(code) || /DETROIT|CHASE/.test(String(extraRaw || '').toUpperCase())) {
      const cExtra = String(extraRaw || '').toUpperCase();
      const cItem = /OG DETROIT/.test(cExtra) ? 'OG DETROIT JACKET（ボクシー版・検索キー）' : (/DETROIT/.test(cExtra) ? 'DETROIT JACKET（1954年登場、名称は1998年から・検索キー）' : (/CHASE/.test(cExtra) ? 'CHASE系（検索キー）' : 'スタイルコード（検索キー）'));
      return cpBrand('carharttwip', 'Carhartt WIP', code, extraRaw, currentPrice, cItem, /WIP表記あり|WIPあり/.test(String(extraRaw || '')) ? '1994年以降（WIP表記あり・欧州ライセンス）' : null, 'low',
        'Carhartt WIPの品番にシーズンは含まれていません。WIPは1994年設立の欧州ライセンスで、ラベルにWIP表記があれば1994年以降です。定番モデル（DETROIT JACKET等）は通常版とOG版が併存し、同品番で複数年にわたり販売されます。モデル名とカラーで横断検索してください。',
        ['米国Carhartt（数字6桁品番・J001等の旧形式）とは別ラインです。ラベルと品番形式の組み合わせが一致するか確認してください', 'スクエアラベルの色・形状は年代判定の単独根拠にはなりません']);
    }
    if (/^\d{6}/.test(code) || /^J\d{3}/.test(code)) {
      return cpBrand('carharttwip', 'Carhartt（米国ラインの可能性）', code, extraRaw, currentPrice, '米国ライン品番形式（推定）', null, 'low',
        '数字6桁・J始まりは米国Carharttの品番形式とされます。Carhartt WIPとして出品されていないか確認してください。この品番にシーズンは含まれていません。',
        ['WIPと米国ラインでラベル・生地（Dearborn Canvas等）が異なります']);
    }
    return errBrand('carharttwip', code, '品番の形式が読み取れませんでした（例: I032939-24S-D602）。');
  }

  /* NIKE: スタイルコード（英字2+数字4 or 数字6桁）-カラー3桁。コード自体に
   * シーズンは含まれない。年代はシューズ=製造日範囲MM/DD/YY、アパレル=
   * シーズン記号SP/SU/FA/HO+年2桁（補助欄）で読む。 */
  export function parseNike(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
    let code = String(codeRaw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return errBrand('nike', code, 'スタイルコードを入力してください（例: DD1391-100 / CW2288-111）');
    const extra = String(extraRaw || '').toUpperCase();
    const style = code.match(/^([A-Z]{2}\d{4}|\d{6})-?(\d{3})?$/);
    if (!style) return errBrand('nike', code, 'スタイルコードの形式が読み取れませんでした（例: DD1391-100。英字2+数字4、旧形式は数字6桁、末尾3桁はカラーコード）。');
    const colorFirst = style[2] ? style[2][0] : null;
    const colorMap: Record<string, string> = { '0': '黒/ダークグレー系', '1': '白系', '2': '茶系', '3': '緑系', '4': '青系', '5': '紫系', '6': '赤/ピンク系', '7': '黄/ゴールド系', '8': 'オレンジ系' };
    let season: string | null = null;
    let note = '';
    const dates = extra.match(/(\d{2})\/(\d{2})\/(\d{2})\s*-\s*(\d{2})\/(\d{2})\/(\d{2})/);
    const apparel = extra.match(/\b(SP|SU|FA|HO)(\d{2})\b/);
    if (dates) {
      season = '製造 ' + (2000 + parseInt(dates[3], 10)) + '年' + parseInt(dates[1], 10) + '月〜' + (2000 + parseInt(dates[6], 10)) + '年' + parseInt(dates[4], 10) + '月（タグ製造日範囲）';
      note = 'シューズの年代はタグの製造日範囲（MM/DD/YY）で読みます。発売は製造終了の数週間〜数か月後が目安です。復刻品はデザインの初出年ではなく、その個体の製造年が出ます。';
    } else if (apparel) {
      const seasonMap: Record<string, string> = { SP: 'Spring', SU: 'Summer', FA: 'Fall', HO: 'Holiday' };
      season = seasonMap[apparel[1]] + ' ' + (2000 + parseInt(apparel[2], 10)) + '（アパレルシーズン表記・推定）';
      note = 'アパレルはケアタグ下の小ラベルのシーズン記号（SP/SU/FA/HO+年2桁）で読みます。販売シーズンの表記で、製造月はそれより前になることがあります。2000年代後半以降で比較的安定した読み方とされます。';
    }
    return cpBrand('nike', 'NIKE', code, extraRaw, currentPrice,
      'スタイルコード（検索キー）' + (colorFirst && colorMap[colorFirst] ? '／カラー先頭' + colorFirst + '=' + colorMap[colorFirst] + '（目安）' : ''),
      season, season ? 'medium' : 'low',
      'NIKEのスタイルコード自体にシーズンは含まれていません。前半6文字がモデル、末尾3桁がカラーコードです。' + (note || 'シューズはタグの製造日範囲（例: 05/12/21-07/08/21）、アパレルはシーズン記号（例: SP20）を補助欄に入れると年代が出ます。') + 'スタイルコード検索でモデル名・発売時期を確認してください。',
      ['タグのサイズ表記（US/UK/EUR/CM）が互いに換算一致し、箱ラベルと一致するか確認してください', 'RN 56323 / CA 05553は登録番号で、年代の根拠にはなりません', 'コードが実在しても真贋の証明にはなりません（偽物も実コードを転載します）']);
  }


/* POST ARCHIVE FACTION (PAF): コレクションはシーズン名ではなく
 * ソフトウェアのバージョンのような番号（1.0〜8.0+）で表される。
 * 番号→シーズン対応は公開コレクション情報で確認できた範囲のみ。
 * 1.0=2018AW / 2.0=2019AW / 3.0=2020SS / 3.1=2020AW / 4.0=2021SS /
 * 4.0+=2021AW / 5.0=2022AW / 5.0+=2023SS / 5.1=2023AW / 6.0=2024SS /
 * 7.0=2024AW / 8.0=2025SS / 8.0+=2025AW。その後は26SS形式へ移行。
 * ラインは LEFT（実験的）/ CENTER（中間）/ RIGHT（保守的）の3系統。
 * 品番例: 7.0OJL WG（7.0 Jacket Left）、60OJCB（6.0 Jacket Center Black）、
 * 5.1 OHC-B（5.1 Hoodie Center）。Onコラボ「Current Form」の番号は別体系。 */
const PAF_COLLECTIONS: Record<string, string> = {
  "1.0": "2018AW", "2.0": "2019AW", "3.0": "2020SS", "3.1": "2020AW",
  "4.0": "2021SS", "4.0+": "2021AW", "5.0": "2022AW", "5.0+": "2023SS",
  "5.1": "2023AW", "6.0": "2024SS", "7.0": "2024AW", "8.0": "2025SS",
  "8.0+": "2025AW",
};
const PAF_LINES: Record<string, string> = {
  LEFT: "LEFT（実験的・ラディカル）",
  CENTER: "CENTER（中間）",
  RIGHT: "RIGHT（保守的・デイリー）",
  L: "LEFT（実験的・ラディカル）",
  C: "CENTER（中間）",
  R: "RIGHT（保守的・デイリー）",
};

export function parsePostArchiveFaction(codeRaw: string, extraRaw?: string, currentPrice?: number | null): ParseResult {
  const raw = String(codeRaw || "").toUpperCase().trim();
  const extra = String(extraRaw || "").toUpperCase();
  const code = raw.replace(/POST\s*ARCHIVE\s*(FACTION|FICTION)|\bPAF\b/g, " ").replace(/\s+/g, " ").trim();
  if (!code) return emptyResult("postarchivefaction", raw, "コレクション番号を入力してください（例: 7.0 JACKET RIGHT / 7.0OJL WG）");
  const r = baseResult("postarchivefaction", raw, "full");
  r.checkpoints = [
    "織りネーム・下げ札のコレクション番号（7.0等）とモデル名の末尾（LEFT/CENTER/RIGHT）が一致するか確認してください",
    "Onコラボは「Current Form」の番号体系で、メインラインの1.0〜8.0+とは対応が異なります。コラボ表記の有無を確認してください",
    "韓国製・ベトナム製の両方が流通しており、原産国だけでは年代や真贋は決まりません",
    "番号が実在しても真贋の証明にはなりません（出品文の転載があり得ます）",
  ];
  // 26SS / 26FW 形式（番号制の後）
  const seasonForm = code.match(/\b(2[4-9])(SS|FW|AW)\b/);
  // 7.0 / 4.0+ 形式、または品番先頭の 70 / 60 / 51 形式
  const dotted = code.match(/^([1-8])\.([01])(\+)?(?=[\sA-Z]|$)/);
  const compact = !dotted ? code.match(/^([1-8])([01])(\+)?(?=[A-Z])/) : null;
  const m = dotted || compact;
  if (m) {
    const key = `${m[1]}.${m[2]}${m[3] || ""}`;
    const season = PAF_COLLECTIONS[key];
    if (!season) {
      r.ok = false;
      r.error = `コレクション「${key}」は未登録です（確認済みは1.0〜8.0+。例: 7.0 JACKET RIGHT）`;
      return r;
    }
    r.season = season;
    r.seasonCandidates = [season];
    r.confidence = "high";
    r.alerts.push({ level: "info", text: `PAFはシーズン名ではなくバージョン番号でコレクションを表します。「${key}」は${season}コレクションに対応します（番号自体は年ではありません）。` });
    if (key.endsWith("+") || key === "3.1" || key === "5.1") {
      r.alerts.push({ level: "warn", text: "「+」や「.1」のコレクションは過去コレクションの再解釈・発展型を含むため、シルエットが旧作に似ていても年代はこの番号側で読んでください。" });
    }
  } else if (seasonForm) {
    const season = `20${seasonForm[1]}${seasonForm[2] === "SS" ? "SS" : "AW"}`;
    r.season = season;
    r.seasonCandidates = [season];
    r.confidence = "medium";
    r.alerts.push({ level: "info", text: "8.0+以降は番号制からシーズン表記（26SS等）へ移行しています。表記そのままのシーズンとして読んでいます。" });
  } else {
    r.ok = false;
    r.error = "コレクション番号が読み取れませんでした（例: 7.0 JACKET RIGHT / 7.0OJL WG / 26SS）";
    return r;
  }
  const hay = `${code} ${extra}`;
  const lineWord = hay.match(/\b(LEFT|CENTER|RIGHT)\b/);
  if (lineWord) {
    r.line = PAF_LINES[lineWord[1]];
  } else {
    // 品番形式: 7.0OJL / 60OJCB / 5.1 OHC-B の3文字目がライン文字
    const codeLine = code.replace(/\s/g, "").match(/^(?:[1-8]\.[01]\+?|[1-8][01]\+?)[A-Z]{2}([LCR])(?:[- ]?[A-Z]{1,2})?$/);
    if (codeLine) r.line = PAF_LINES[codeLine[1]];
  }
  const itemWord = hay.match(/\b(JACKET|HOODIE|DOWN|COAT|SHIRT|PANTS|TROUSERS|TEE|T-SHIRT|SWEATER|CARDIGAN|BLAZER|VEST|CAP|BAG)\b/);
  if (itemWord) r.item = itemWord[1];
  if (/CURRENT\s*FORM|\bON\b|オン/.test(hay)) {
    r.alerts.push({ level: "warn", text: "Onコラボ「Current Form」の番号はメインラインのコレクション番号とは別体系です。上のシーズンはメインラインとして読んだ場合の目安で、コラボ品はモデル名で横断検索してください。" });
    r.confidence = "low";
  }
  return finishPrice(r, currentPrice);
}

export const BRAND_PARSERS: Partial<Record<BrandId, BrandParser>> = {
  yohji: parseYohji,
  undercover: parseUndercover,
  rick: parseRick,
  issey: parseIssey,
  dries: parseDries,
  numbernine: parseNumberNine,
  helmut: parseHelmut,
  sacai: parseSacai,
  wtaps: parseWtaps,
  neighborhood: parseNeighborhood,
  kolor: parseKolor,
  visvim: parseVisvim,
  stoneisland: parseStoneIsland,
  rafsimons: parseRafSimons,
  anndemeulemeester: parseAnnDemeulemeester,
  mcqueen: parseMcQueen,
  balenciaga: parseBalenciaga,
  saintlaurent: parseSaintLaurent,
  celine: parseCeline,
  prada: parsePrada,
  miumiu: parseMiuMiu,
  bottega: parseBottega,
  jilsander: parseJilSander,
  apc: parseApc,
  gaultier: parseGaultier,
  westwood: parseWestwood,
  chalayan: parseChalayan,
  louisvuitton: parseLouisVuitton,
  hermes: parseHermes,
  auralee: parseAuralee,
  chanel: parseChanel,
  diorhomme: parseDiorHomme,
  gucci: parseGucci,
  needles: parseNeedles,
  engineeredgarments: parseEngineeredGarments,
  comoli: parseComoli,
  kapital: parseKapital,
  supreme: parseSupreme,
  cpcompany: parseCpCompany,
  stussy: parseStussy,
  doublet: parseDoublet,
  sophnet: parseSophnet,
  whitemountaineering: parseWhiteMountaineering,
  moncler: parseMoncler,
  burberry: parseBurberry,
  loewe: parseLoewe,
  givenchy: parseGivenchy,
  offwhite: parseOffWhite,
  nonnative: parseNonnative,
  fearofgod: parseFearOfGod,
  vetements: parseVetements,
  facetasm: parseFacetasm,
  fendi: parseFendi,
  valentino: parseValentino,
  thombrowne: parseThomBrowne,
  hyke: parseHyke,
  isabelmarant: parseIsabelMarant,
  patagonia: parsePatagonia,
  snowpeak: parseSnowPeak,
  graphpaper: parseGraphpaper,
  hystericglamour: parseHystericGlamour,
  lemaire: parseLemaire,
  kenzo: parseKenzo,
  thenorthface: parseTheNorthFace,
  arcteryx: parseArcteryx,
  nanamica: parseNanamica,
  canadagoose: parseCanadaGoose,
  goldwin: parseGoldwin,
  unused: parseUnused,
  mastermind: parseMastermind,
  zucca: parseZucca,
  mercibeaucoup: parseMercibeaucoup,
  tsumorichisato: parseTsumoriChisato,
  levis: parseLevis,
  acnestudios: parseAcneStudios,
  abathingape: parseABathingApe,
  maisonkitsune: parseMaisonKitsune,
  amiparis: parseAmiParis,
  marni: parseMarni,
  msgm: parseMsgm,
  dsquared2: parseDsquared2,
  neilbarrett: parseNeilBarrett,
  woolrich: parseWoolrich,
  ciota: parseCiota,
  henderscheme: parseHenderScheme,
  porter: parsePorter,
  diesel: parseDiesel,
  limifeu: parseLimiFeu,
  syte: parseSyte,
  edwin: parseEdwin,
  nudiejeans: parseNudieJeans,
  wackomaria: parseWackoMaria,
  humanmade: parseHumanMade,
  ladmusician: parseLadMusician,
  thesoloist: parseTheSoloist,
  ambush: parseAmbush,
  miharayasuhiro: parseMiharaYasuhiro,
  y3: parseY3,
  carharttwip: parseCarharttWip,
  nike: parseNike,
  postarchivefaction: parsePostArchiveFaction,
  descendant: parseDescendant,
};

/* ---------------- 横断検索リンク ----------------
 * 2026-12-15 実ブラウザ検証（キーワード「COMME des GARCONS PG-J001」）反映:
 * - メルカリ: keyword検索は動作するが status=sold_out / on_sale 等は最終URLから
 *   削除され販売状態で絞り込めない（売り切れ・販売中が混在）→ 1本化し正直な表記に
 * - ヤフオク / 楽天市場: 動作
 * - セカンドストリート: bot壁（Access Denied）で未検証。現形式を維持
 * - RAGTAG: キーワード検索は ?fr=キーワード（2026-12-21実ブラウザ検証。
 *   ?br= は数値ブランドID専用で、ブランド名を渡すと効かない）
 * - Kindal: 旧形式 /products/list?name= は404。/search?q= が動作（実商品ヒット確認）
 */

// RAGTAG の ?br= 用ブランド名（英字表記）
export const BRAND_NAMES: Record<BrandId, string> = {
  cdg: "COMME des GARCONS",
  margiela: "Maison Margiela",
  yohji: "Yohji Yamamoto",
  undercover: "UNDERCOVER",
  rick: "Rick Owens",
  issey: "ISSEY MIYAKE",
  dries: "Dries Van Noten",
  numbernine: "NUMBER (N)INE",
  helmut: "HELMUT LANG",
  sacai: "sacai",
  wtaps: "WTAPS",
  neighborhood: "NEIGHBORHOOD",
  kolor: "kolor",
  visvim: "visvim",
  stoneisland: "STONE ISLAND",
  rafsimons: "RAF SIMONS",
  anndemeulemeester: "Ann Demeulemeester",
  mcqueen: "Alexander McQueen",
  balenciaga: "BALENCIAGA",
  saintlaurent: "SAINT LAURENT",
  celine: "CELINE",
  prada: "PRADA",
  miumiu: "miu miu",
  bottega: "BOTTEGA VENETA",
  jilsander: "JIL SANDER",
  apc: "A.P.C.",
  gaultier: "Jean Paul Gaultier",
  westwood: "Vivienne Westwood",
  chalayan: "Chalayan",
  louisvuitton: "LOUIS VUITTON",
  hermes: "HERMES",
  auralee: "AURALEE",
  chanel: "CHANEL",
  diorhomme: "Dior Homme",
  gucci: "GUCCI",
  needles: "Needles",
  engineeredgarments: "Engineered Garments",
  comoli: "COMOLI",
  kapital: "KAPITAL",
  supreme: "Supreme",
  cpcompany: "C.P. Company",
  stussy: "Stussy",
  doublet: "doublet",
  sophnet: "SOPHNET.",
  whitemountaineering: "White Mountaineering",
  moncler: "MONCLER",
  burberry: "BURBERRY",
  loewe: "LOEWE",
  givenchy: "GIVENCHY",
  offwhite: "Off-White",
  nonnative: "nonnative",
  fearofgod: "Fear of God",
  vetements: "VETEMENTS",
  facetasm: "FACETASM",
  fendi: "FENDI",
  valentino: "Valentino",
  thombrowne: "THOM BROWNE",
  hyke: "HYKE",
  isabelmarant: "Isabel Marant",
  patagonia: "10103",
  snowpeak: "Snow Peak",
  graphpaper: "Graphpaper",
  hystericglamour: "HYSTERIC GLAMOUR",
  lemaire: "LEMAIRE",
  kenzo: "KENZO",
  thenorthface: "THE NORTH FACE",
  arcteryx: "ARC'TERYX",
  nanamica: "nanamica",
  canadagoose: "Canada Goose",
  goldwin: "Goldwin",
  unused: "UNUSED",
  mastermind: "mastermind JAPAN",
  zucca: "ZUCCa",
  mercibeaucoup: "mercibeaucoup,",
  tsumorichisato: "tsumori chisato",
  levis: "LEVI'S",
  acnestudios: "Acne Studios",
  abathingape: "A BATHING APE",
  maisonkitsune: "Maison Kitsune",
  amiparis: "AMI Paris",
  marni: "MARNI",
  msgm: "MSGM",
  dsquared2: "DSQUARED",
  neilbarrett: "Neil Barrett",
  woolrich: "Woolrich",
  ciota: "CIOTA",
  henderscheme: "Hender Scheme",
  porter: "PORTER",
  diesel: "DIESEL",
  limifeu: "LIMI feu",
  syte: "S'YTE",
  edwin: "EDWIN",
  nudiejeans: "Nudie Jeans",
  wackomaria: "WACKO MARIA",
  humanmade: "HUMAN MADE",
  ladmusician: "LAD MUSICIAN",
  thesoloist: "TAKAHIROMIYASHITA TheSoloist",
  ambush: "AMBUSH",
  miharayasuhiro: "Maison MIHARA YASUHIRO",
  y3: "Y-3",
  carharttwip: "Carhartt WIP",
  nike: "NIKE",
  postarchivefaction: "POST ARCHIVE FACTION",
  descendant: "DESCENDANT",
};

export function buildSearchLinks(keyword: string, brandName: string): SearchLink[] {
  const q = encodeURIComponent(keyword);
  const br = encodeURIComponent(brandName || keyword);
  return [
    { label: "メルカリ（売り切れ含む検索）", url: `https://jp.mercari.com/search?keyword=${q}` },
    { label: "ヤフオク（落札相場・出品）", url: `https://auctions.yahoo.co.jp/search/search?p=${q}` },
    { label: "セカンドストリート オンライン", url: `https://www.2ndstreet.jp/search?keyword=${q}` },
    { label: "RAGTAG オンライン", url: `https://www.ragtag.jp/search?fr=${q}` },
    { label: "Kindal（カインドオル）オンライン", url: `https://shop.kind.co.jp/search?q=${q}` },
    { label: "楽天市場", url: `https://hb.afl.rakuten.co.jp/hgc/5b44be6f.68a3cb41.5b44be70.f4e016ac/?pc=${encodeURIComponent(`https://search.rakuten.co.jp/search/mall/${q}/`)}&m=${encodeURIComponent(`https://search.rakuten.co.jp/search/mall/${q}/`)}` },
  ];
}

export function analyze(
  brand: BrandId,
  codeRaw: string,
  extraRaw?: string,
  currentPrice?: number | null,
): ParseResult {
  // Full-width IME/OCR input (ＰＧ－Ｊ００１) must parse like half-width.
  const code = String(codeRaw ?? "").normalize("NFKC");
  const extra = extraRaw === undefined ? undefined : String(extraRaw).normalize("NFKC");
  let result: ParseResult;
  if (brand === "margiela") result = parseMargiela(code, extra, currentPrice);
  else if (BRAND_PARSERS[brand]) result = BRAND_PARSERS[brand]!(code, extra, currentPrice);
  else result = parseCDG(code, extra, currentPrice);
  if (result.ok && !result.season && !(result.seasonCandidates && result.seasonCandidates.length)) {
    const alertText = (result.alerts || []).map((a) => a.text).join(' ');
    if (!/シーズンは含まれていません|シーズン情報は含まれていません|年代情報は含まれていません/.test(alertText)) {
      result.alerts = result.alerts || [];
      result.alerts.push({ level: 'warn', text: 'この品番にシーズンは含まれていません。年代はタグ・下げ札・ケアタグのシーズン／年表記、またはモデル名の横断検索で確認してください。' });
    }
  }
  if (result.ok) {
    // Future-year guard: seasons beyond next year are almost always a
    // misread (Rick Z=2046, Supreme FW99=2099). Downgrade, never present high.
    const years = [result.season ?? "", ...(result.seasonCandidates ?? [])]
      .flatMap((t) => [...t.matchAll(/(20\d\d)/g)].map((m) => parseInt(m[1], 10)));
    const maxYear = years.length ? Math.max(...years) : 0;
    const limit = new Date().getFullYear() + 1;
    if (maxYear > limit) {
      result.confidence = "low";
      result.alerts = result.alerts || [];
      result.alerts.push({ level: "warn", text: `判定シーズン（${maxYear}年）が現在より先のため、品番の読み違いの可能性があります。タグ実物の表記を確認してください。` });
    }
    const brandName = BRAND_KEYWORDS[brand] || BRAND_KEYWORDS.cdg;
    // 検索キーワードはブランド名＋品番のみ。シーズン表記（例: 2018AW）は
    // 出品タイトルに書かれることが稀で、入れるとヒットが減るため含めない
    const kw = `${brandName} ${result.code}`.trim();
    result.searchKeyword = kw;
    result.links = buildSearchLinks(kw, BRAND_NAMES[brand] || BRAND_NAMES.cdg);
  }
  return result;
}
