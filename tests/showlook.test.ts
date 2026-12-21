import assert from "node:assert";
import { test } from "node:test";
import { SHOW_LOOK_ENTRIES, lookupShowLook } from "../src/data/showLook";
import type { AnalyzeResponse } from "../src/types/archive";

function fakeResult(partial: Partial<AnalyzeResponse>): AnalyzeResponse {
  return {
    ok: true,
    brand: "cdg",
    code: "TEST",
    normalizedCode: "TEST",
    line: null,
    item: null,
    season: null,
    seasonCandidates: [],
    confidence: "medium",
    alerts: [],
    ...partial,
  } as AnalyzeResponse;
}

test("showlook data integrity: verified https collection urls only", () => {
  assert.ok(SHOW_LOOK_ENTRIES.length > 0);
  for (const e of SHOW_LOOK_ENTRIES) {
    assert.match(e.season, /^(19|20)\d{2}(SS|AW)$/);
    assert.ok(e.links.length > 0);
    for (const l of e.links) {
      assert.match(l.url, /^https:\/\/(www\.vogue\.com\/fashion-shows\/|nowfashion\.com\/)/);
      assert.match(l.verifiedAt, /^\d{4}-\d{2}-\d{2}$/);
    }
    // AI生成・転載禁止: 画像フィールドを持たない
    assert.ok(!("thumbnail" in e) && !("image" in e) && !("imageUrl" in e));
  }
  const keys = SHOW_LOOK_ENTRIES.map((e) => `${e.brandId}:${e.season}:${e.category}`);
  assert.strictEqual(new Set(keys).size, keys.length);
});

test("showlook lookup: registered season shows card", () => {
  const r = lookupShowLook(fakeResult({ season: "1997SS" }));
  assert.strictEqual(r.cards.length, 1);
  assert.strictEqual(r.isCandidate, false);
});

test("showlook lookup: unregistered / no season / other brand shows nothing", () => {
  assert.strictEqual(lookupShowLook(fakeResult({ season: "2001SS" })).cards.length, 0);
  assert.strictEqual(lookupShowLook(fakeResult({})).cards.length, 0);
  assert.strictEqual(
    lookupShowLook(fakeResult({ brand: "sacai", season: "1997SS" })).cards.length,
    0,
  );
});

test("showlook lookup: candidate seasons", () => {
  const r = lookupShowLook(fakeResult({ seasonCandidates: ["1997SS", "2007SS"] }));
  assert.strictEqual(r.cards.length, 1);
  assert.strictEqual(r.isCandidate, true);
});
