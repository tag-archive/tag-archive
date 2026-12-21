# TAG ARCHIVE（Next.js版）

デザイナーズ古着（93ブランド）の品番・タグ表記からラインとシーズンを推定し、
タグ整合性チェック・相場目安・価格判定を行う購入判断ツール。
静的プロトタイプ v0.3（`~/workspace/archive-checker/`）の Next.js 移植版。

## セットアップ

```bash
npm install
cp .env.example .env.local   # 任意。未設定でもルールベースで動作
npm run dev                  # http://localhost:3000
npm test                     # パーサーテスト
npm run build                # 本番ビルド
```

## 環境変数

| 変数 | 用途 | 未設定時 |
|---|---|---|
| `GEMINI_API_KEY` | 画像解析・タグ画像OCR・AI補足解説（サーバー側のみ） | 画像解析/OCRは構造化エラー、AI解説はルールベース文言 |
| `SUPABASE_URL` | キャッシュDB（PostgREST） | インメモリキャッシュ |
| `SUPABASE_SERVICE_ROLE_KEY` | 同上 | 同上 |

キーは Google AI Studio で発行。`.env.local` に置き、コード・ブラウザ・ログに出さない。
無料枠では送信内容がサービス改善に利用される場合がある（フッターに明記済み）。

## アーキテクチャ

- Next.js (App Router) + TypeScript + Tailwind CSS、モバイルファースト
- `src/lib/parser.ts` — ルールベース解析（93ブランド、確度・警告併記、真贋保証なし）
- `src/data/brands.ts` — ブランドマスタ・相場レンジ・UI文言
- `src/app/api/analyze` — 解析＋キャッシュ優先AI補足（テキスト入力はAPIコスト0）
- `src/app/api/ocr-tag` — タグ画像OCR（multipart、8MB以下・画像のみ、Gemini `gemini-3.5-flash-lite`、未接続時は捏造せず構造化エラー）
- `src/app/api/analyze-image` — 画像メイン検索。タグ写真/商品写真を自動判別（tag: 品番抽出→パーサー解析、product: ブランド/カテゴリ/特徴の推定→検索キーワード・横断リンク6本・カテゴリ相場、unknown: 正直に返す）。キー未設定時は503構造化エラー
- `src/lib/imageAnalysis.ts` — 画像判別の純粋ロジック（ブランド照合・キーワード生成・カテゴリ相場、単体テスト付き）
- UIは画像主役（写真提出が入口、品番入力は折りたたみ）。デザインはモノクロ・サンセリフ統一・ヘアライン罫・アーカイブ資料的キャプション
- `src/lib/cacheStore.ts` — インメモリ既定、Supabase env 設定時は PostgREST 利用
- `supabase/schema.sql` — キャッシュテーブル（brand + normalized_code + ad_year）
- 横断検索リンク6本（2026-12-15 実ブラウザ検証反映）:
  メルカリ（売り切れ含む検索・status絞り込み不可のため1本）/ ヤフオク /
  セカンドストリート（bot壁で未検証）/ RAGTAG（?br= ブランド一覧）/
  Kindal（/search?q=）/ 楽天市場。検索キーワードはブランド名＋品番のみ

## 対応ブランド

| ブランド | 対応レベル |
|---|---|
| COMME des GARÇONS / Maison Margiela / UNDERCOVER / Rick Owens | 品番解析 |
| Yohji Yamamoto / ISSEY MIYAKE / Dries Van Noten / NUMBER (N)INE / HELMUT LANG / sacai | 部分対応（候補・目安） |

品番ルールは公式公開情報ではなく実物確認に基づく二次情報。例外品番では判定が外れる。
表示はタグ表記の整合性チェックであり、真贋の保証・鑑定ではない。

## 残ギャップ

- Supabase 実接続（スキーマと env ゲート実装済み、実プロジェクト未作成）
- AdSense / アフィリエイト実配線（現在は広告枠プレースホルダー）
- デプロイ（Vercel 等。アカウント作成・規約同意はオーナー承認後）
- 実物タグでの精度検証、ブランド別カテゴリ相場の精緻化
- 利用規約・プライバシーポリシー本文、名称・ドメインの商標確認
