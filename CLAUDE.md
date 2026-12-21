# CLAUDE.md

## Project Overview
デザイナーズ古着（58ブランド）の「アーカイブ照会＆相場・真贋チェッカー」。
購入判断ツール: ブランド＋品番（またはタグ画像）＋現在の出品価格（任意）→
推定年代・シーズン・ライン、タグ整合性、相場レンジ＋価格判定、横断検索リンク。
モバイルファースト（スマホでフリマアプリを見ながら片手操作できるUI）。

## Core Architecture Rules
1. **Rule-based First**: 品番・AD表記の解析は `src/lib/parser.ts` のルールベースを優先し、LLM APIを浪費しない。テキスト入力はAPIコスト0。
2. **Cache First**: AI補足解説は brand + normalizedCode + adYear をキーにキャッシュする（`src/lib/cacheStore.ts`、Supabase対応・インメモリフォールバック）。
3. **No Scraping**: 相場はスクレイピングせず、検索クエリURLを動的生成して外部遷移させる。リンク形式は実ブラウザ検証済みのものを使う（メルカリは status 絞り込み不可のため1本、RAGTAGは ?br= ブランド一覧、Kindalは /search?q=）。
4. **Monetization Ready**: 広告枠（`AdSlot.tsx`）と横断リンク（`ExternalLinksPanel.tsx`）を配置する。実配線は公開準備時。
5. **No Authenticity Guarantee**: 真贋は「一次整合性チェック」止まり。確度（高/中/低）と不確実性警告を必ず併記する。
6. **Server-side Secrets Only**: GEMINI_API_KEY 等はサーバー側 env のみ。ブラウザにキーを置かない。OCR結果を捏造しない（未接続時は構造化エラー）。

## Commands
- `npm run dev`: 開発サーバー
- `npm run build`: 本番ビルド検証
- `npm test`: パーサーテスト（node:test + tsx）

## Implementation Guidelines
- TypeScript strict、`any` 乱用禁止。
- 日本語UI。警告・整合性チェックの根拠を明示する。
- 環境変数（`GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`）がなくても、ルールベース解説＋インメモリキャッシュでエラーなく動作する。
- 品番ルールは公式公開情報ではない二次情報。マスタ変更時は出典と不確実性を残す。
- デプロイ・アカウント作成・規約同意・課金はオーナーの明示承認後。
