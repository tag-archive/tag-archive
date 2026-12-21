-- TAG ARCHIVE キャッシュテーブル（全ブランド共通）
-- 一度解析した品番のAI補足解説・相場補正値を保存し、2回目以降は
-- LLM APIを呼ばずDBから即時返却する。蓄積は将来のSEO静的ページ素材にもなる。
create table if not exists archive_item_cache (
  id uuid primary key default gen_random_uuid(),
  cache_key text not null unique,
  brand text not null,
  normalized_code text not null,
  ad_year integer,
  line_code text,
  season_code text,
  category_code text,
  estimated_season text,
  -- LLMで生成した補足情報（アイテム特徴・タグ確認ポイント・実寸目安）
  ai_summary jsonb,
  -- ユーザー投稿や相場更新で補正した相場レンジ（円）
  market_price_min integer,
  market_price_max integer,
  hit_count integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand, normalized_code, ad_year)
);

create index if not exists idx_archive_cache_brand_code
  on archive_item_cache (brand, normalized_code);
