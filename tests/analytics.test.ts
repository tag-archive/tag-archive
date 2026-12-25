import test from "node:test";
import assert from "node:assert";
import { channelFrom } from "../src/lib/analytics";

test("channelFrom: utm_source wins over missing/stripped referrer", () => {
  assert.strictEqual(channelFrom("?utm_source=youtube&utm_medium=shorts", "", "tag-archive.muse-tag-archive.workers.dev"), "youtube");
  assert.strictEqual(channelFrom("?utm_source=x", "https://www.google.com/", "h"), "x");
  assert.strictEqual(channelFrom("?utm_source=tiktok", "", "h"), "tiktok");
});
test("channelFrom: referrer fallback and direct/other", () => {
  assert.strictEqual(channelFrom("", "https://www.youtube.com/shorts/abc", "h"), "youtube");
  assert.strictEqual(channelFrom("", "https://x.com/tag_archive", "h"), "x");
  assert.strictEqual(channelFrom("", "", "h"), "direct");
  assert.strictEqual(channelFrom("?utm_source=evil-unknown", "", "h"), "direct");
  assert.strictEqual(channelFrom("", "https://example.com/", "h"), "other");
});
import { campaignKey } from "../src/lib/analytics";
test("campaignKey: only short slug campaigns counted", () => {
  assert.strictEqual(campaignKey("?utm_campaign=vid-20261226-wtaps"), "vid-20261226-wtaps");
  assert.strictEqual(campaignKey("?utm_campaign=<script>"), null);
  assert.strictEqual(campaignKey(""), null);
});
