import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildProductEstimate,
  buildProductKeyword,
  categoryPriceRange,
  matchBrandId,
  normalizeKind,
  normalizeTagOcr,
} from "../src/lib/imageAnalysis";

test("normalizeKind: tag/product以外はunknown", () => {
  assert.equal(normalizeKind("tag"), "tag");
  assert.equal(normalizeKind("product"), "product");
  assert.equal(normalizeKind("garment"), "unknown");
  assert.equal(normalizeKind(null), "unknown");
  assert.equal(normalizeKind(undefined), "unknown");
});

test("matchBrandId: 表記ゆれを吸収して照合", () => {
  assert.equal(matchBrandId("COMME des GARÇONS"), "cdg");
  assert.equal(matchBrandId("ギャルソン"), "cdg");
  assert.equal(matchBrandId("Maison Margiela"), "margiela");
  assert.equal(matchBrandId("MM6 Maison Margiela"), "margiela");
  assert.equal(matchBrandId("kolor"), "kolor");
  assert.equal(matchBrandId("THE NORTH FACE"), "thenorthface");
});

test("matchBrandId: 根拠なし・未対応ブランドはnull（無理に寄せない）", () => {
  assert.equal(matchBrandId(null), null);
  assert.equal(matchBrandId(""), null);
  assert.equal(matchBrandId("Unknown Brand XYZ"), null);
});

test("categoryPriceRange: カテゴリから目安レンジ", () => {
  assert.deepEqual(categoryPriceRange("ジャケット"), { min: 18000, max: 55000 });
  assert.deepEqual(categoryPriceRange("ダウンジャケット"), { min: 20000, max: 80000 });
  assert.deepEqual(categoryPriceRange("Tシャツ"), { min: 5000, max: 15000 });
  assert.equal(categoryPriceRange("小物"), null);
  assert.equal(categoryPriceRange(null), null);
});

test("buildProductKeyword: ブランド+カテゴリ+色+特徴2つまで", () => {
  const kw = buildProductKeyword({
    brandName: "kolor",
    category: "ジャケット",
    color: "ネイビー",
    details: ["異素材切替", "ドッキング", "余分な特徴"],
  });
  assert.equal(kw, "kolor ジャケット ネイビー 異素材切替 ドッキング");
});

test("buildProductEstimate: リンク6本・相場・価格判定が付く", () => {
  const e = buildProductEstimate(
    {
      brandName: "kolor",
      category: "ジャケット",
      color: "ネイビー",
      materialFeel: "ウール混",
      details: ["異素材切替"],
      eraHint: "2010年代後半のシルエット",
      confidence: "medium",
      confidenceNote: "胸ロゴから推定",
    },
    10000,
  );
  assert.equal(e.brandId, "kolor");
  assert.equal(e.links.length, 6);
  assert.ok(e.links[0].url.includes("jp.mercari.com"));
  assert.deepEqual(e.priceRange, { min: 18000, max: 55000 });
  assert.equal(e.priceVerdict?.status, "bargain");
  assert.equal(e.confidence, "medium");
});

test("buildProductEstimate: ブランド根拠なしは確度lowに落とす", () => {
  const e = buildProductEstimate(
    { brandName: null, category: "コート", confidence: "high" },
    null,
  );
  assert.equal(e.brandId, null);
  assert.equal(e.confidence, "low");
  assert.equal(e.priceVerdict, null);
  assert.equal(e.links.length, 6);
});

test("normalizeTagOcr: 空文字はnull化", () => {
  const o = normalizeTagOcr({ brand: " kolor ", productCode: "", adCode: null });
  assert.equal(o.brand, "kolor");
  assert.equal(o.productCode, null);
  assert.equal(o.adCode, null);
});

test("matchBrandId overnight: no substring false positives", () => {
  assert.equal(matchBrandId("AMI"), "amiparis");
  assert.equal(matchBrandId("adidas"), null);
  assert.equal(matchBrandId("Dior"), null);
  assert.equal(matchBrandId("A"), null);
  assert.equal(matchBrandId("HEAD PORTER"), null);
  assert.equal(matchBrandId("カラー"), null);
  assert.equal(matchBrandId("MM6 Maison Margiela"), "margiela");
});
