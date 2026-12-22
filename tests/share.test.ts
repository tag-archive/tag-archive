import assert from "node:assert";
import { test } from "node:test";
import {
  buildOgImageUrl,
  buildSharePageUrl,
  buildShareText,
  buildXShareUrl,
  payloadFromSearchParams,
} from "../src/lib/share";

const payload = {
  brand: "COMME des GARÇONS",
  line: "COMME des GARÇONS HOMME DEUX",
  season: "2019SS",
  code: "DC-B023",
  item: "シャツ",
  price: "¥10,000〜¥26,000",
};

test("share text includes result and hashtag, no disclaimer sentence", () => {
  const text = buildShareText(payload);
  assert.ok(text.includes("DC-B023"));
  assert.ok(text.includes("HOMME DEUX / 2019SS"));
  assert.ok(text.includes("¥10,000〜¥26,000"));
  assert.ok(text.includes("#TAGARCHIVE使ってみた"));
  assert.ok(!text.includes("真偽保証"));
});

test("share page and og urls carry payload", () => {
  const page = new URL(buildSharePageUrl(payload));
  assert.strictEqual(page.pathname, "/share");
  assert.strictEqual(page.searchParams.get("season"), "2019SS");
  const og = new URL(buildOgImageUrl(payload));
  assert.strictEqual(og.pathname, "/api/og");
  assert.strictEqual(og.searchParams.get("code"), "DC-B023");
});

test("x share url is intent with text and url", () => {
  const u = new URL(buildXShareUrl(payload));
  assert.strictEqual(u.hostname, "twitter.com");
  assert.ok(u.searchParams.get("text")?.includes("#TAGARCHIVE使ってみた"));
  assert.ok(u.searchParams.get("url")?.includes("/share?"));
});

test("payload sanitizes control chars and length", () => {
  const p = payloadFromSearchParams(
    new URLSearchParams({ brand: "A\nB" + "x".repeat(200), season: "2019SS" }),
  );
  assert.ok(!p.brand?.includes("\n"));
  assert.ok((p.brand?.length ?? 0) <= 60);
});
