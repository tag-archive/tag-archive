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
      assert.match(
        l.url,
        /^https:\/\/(www\.vogue\.com\/fashion-shows\/|nowfashion\.com\/|hypebeast\.com\/|www\.fashion-press\.net\/collections\/|www\.nssmag\.com\/|www\.malemodelscene\.net\/|theimpression\.com\/)/,
      );
      assert.match(l.verifiedAt, /^\d{4}-\d{2}-\d{2}$/);
    }
    // AI生成・転載禁止: 画像フィールドを持たない
    assert.ok(!("thumbnail" in e) && !("image" in e) && !("imageUrl" in e));
  }
  const keys = SHOW_LOOK_ENTRIES.map((e) => `${e.brandId}:${e.season}:${e.category}:${e.lineLabel}`);
  assert.strictEqual(new Set(keys).size, keys.length);
});

test("showlook lookup: registered season shows card", () => {
  const r = lookupShowLook(fakeResult({ season: "1997SS" }));
  assert.strictEqual(r.cards.length, 1);
  assert.strictEqual(r.isCandidate, false);
});

test("showlook lookup: unregistered / no season / other brand shows nothing", () => {
  assert.strictEqual(lookupShowLook(fakeResult({ season: "1985SS" })).cards.length, 0);
  assert.strictEqual(lookupShowLook(fakeResult({})).cards.length, 0);
  assert.strictEqual(
    lookupShowLook(fakeResult({ brand: "sacai", season: "1997SS" })).cards.length,
    0,
  );
});

test("showlook lookup: candidate seasons", () => {
  const r = lookupShowLook(fakeResult({ seasonCandidates: ["1997SS", "1985SS"] }));
  assert.strictEqual(r.cards.length, 1);
  assert.strictEqual(r.isCandidate, true);
});

test("showlook 2026-12-21 expansion: 64 entries / 19 brands added", () => {
  const added = SHOW_LOOK_ENTRIES.filter((e) =>
    e.links.every((l) => l.verifiedAt === "2026-12-21"),
  );
  assert.strictEqual(added.length, 64);
  assert.strictEqual(new Set(added.map((e) => e.brandId)).size, 19);
  // humanmade / carharttwip は確認済みコレクションページなしのため未登録
  assert.ok(!added.some((e) => e.brandId === "humanmade" || e.brandId === "carharttwip"));
});

test("showlook lookup: newly added brand season shows card", () => {
  const r = lookupShowLook(fakeResult({ brand: "miharayasuhiro", season: "2024SS" }));
  assert.strictEqual(r.cards.length, 1);
  assert.strictEqual(r.isCandidate, false);
  assert.strictEqual(r.cards[0].category, "menswear");
});

test("showlook co-ed entries: category judgment recorded in description", () => {
  const raf = SHOW_LOOK_ENTRIES.find((e) => e.brandId === "rafsimons" && e.season === "2021AW");
  assert.ok(raf);
  assert.strictEqual(raf.category, "menswear");
  assert.match(raf.description ?? "", /男女共用/);
  const jil = SHOW_LOOK_ENTRIES.find((e) => e.brandId === "jilsander" && e.season === "2026AW");
  assert.ok(jil);
  assert.strictEqual(jil.category, "ready-to-wear");
  assert.match(jil.description ?? "", /男女合同/);
});

test("showlook 2026-12-22 expansion: 3253 Vogue entries / 64 brands added", () => {
  const added = SHOW_LOOK_ENTRIES.filter((e) =>
    e.links.every((l) => l.verifiedAt === "2026-12-22"),
  );
  assert.strictEqual(added.length, 3262);
  assert.strictEqual(new Set(added.map((e) => e.brandId)).size, 64);
  assert.strictEqual(SHOW_LOOK_ENTRIES.length, 3405);
  assert.strictEqual(new Set(SHOW_LOOK_ENTRIES.map((e) => e.brandId)).size, 67);
  assert.ok(
    added.every((e) =>
      e.links.every((l) => l.url.startsWith("https://www.vogue.com/fashion-shows/")),
    ),
  );
});

test("showlook lookup: 2026-12-22 added brands/seasons show card", () => {
  const prada = lookupShowLook(fakeResult({ brand: "prada", season: "1995SS" }));
  assert.strictEqual(prada.cards.length, 1);
  assert.match(prada.cards[0].links[0].url, /spring-1995-ready-to-wear\/prada$/);
  const burberry = lookupShowLook(fakeResult({ brand: "burberry", season: "2026AW" }));
  assert.strictEqual(burberry.cards.length, 1);
  assert.strictEqual(burberry.cards[0].lineLabel, "Burberry Prorsum");
  const cdgMens = lookupShowLook(
    fakeResult({ brand: "cdg", season: "2026AW", line: "HOMME PLUS" }),
  );
  assert.strictEqual(cdgMens.cards.length, 1);
  assert.strictEqual(cdgMens.cards[0].category, "menswear");
});

test("showlook line guard: subline result does not show another line collection", () => {
  // HOMME DEUX (DC-B023 2019SS) に HOMME PLUS を出さない
  const deux = lookupShowLook(
    fakeResult({ brand: "cdg", season: "2019SS", line: "COMME des GARÇONS HOMME DEUX" }),
  );
  assert.strictEqual(deux.cards.length, 0);
  // HOMME PLUS 本人は出る
  const plus = lookupShowLook(
    fakeResult({ brand: "cdg", season: "2019SS", line: "COMME des GARÇONS HOMME PLUS" }),
  );
  assert.strictEqual(plus.cards.length, 1);
  assert.match(plus.cards[0].links[0].url, /comme-des-garcons-homme-plus$/);
  // メインライン結果に PLUS を出さず、本ラインを出す
  const main = lookupShowLook(
    fakeResult({ brand: "cdg", season: "2019SS", line: "COMME des GARÇONS（メインライン）" }),
  );
  assert.strictEqual(main.cards.length, 1);
  assert.match(main.cards[0].links[0].url, /ready-to-wear\/comme-des-garcons$/);
  // SHIRT は SHIRT のページ
  const shirt = lookupShowLook(
    fakeResult({ brand: "cdg", season: "2024SS", line: "COMME des GARÇONS SHIRT（2021AW〜）" }),
  );
  assert.strictEqual(shirt.cards.length, 1);
  assert.match(shirt.cards[0].links[0].url, /comme-des-garcons-shirt$/);
  // 他ブランドのサブライン取り違え防止
  assert.strictEqual(
    lookupShowLook(fakeResult({ brand: "margiela", season: "2018SS", line: "MM6 Maison Margiela" })).cards.length,
    0,
  );
  assert.strictEqual(
    lookupShowLook(fakeResult({ brand: "yohji", season: "2018SS", line: "Y's" })).cards.length,
    0,
  );
  assert.strictEqual(
    lookupShowLook(fakeResult({ brand: "rick", season: "2018SS", line: "DRKSHDW メンズ" })).cards.length,
    0,
  );
  assert.strictEqual(
    lookupShowLook(fakeResult({ brand: "moncler", season: "2017SS", line: "MONCLER" })).cards.length,
    0,
  );
  assert.strictEqual(
    lookupShowLook(fakeResult({ brand: "burberry", season: "2026AW", line: "BURBERRY BLUE LABEL（日本ライセンス・三陽商会）" })).cards.length,
    0,
  );
  // メインライン本人は従来どおり
  assert.strictEqual(
    lookupShowLook(fakeResult({ brand: "margiela", season: "2018SS", line: "Women's Collection（レディース メイン）" })).cards.length,
    1,
  );
});
