"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import AdSlot from "@/components/AdSlot";
import BookmarkNote from "@/components/BookmarkNote";
import ImageResultCard from "@/components/ImageResultCard";
import ImageSearchPanel from "@/components/ImageSearchPanel";
import ResultCard from "@/components/ResultCard";
import SearchForm from "@/components/SearchForm";
import { trackEvent } from "@/components/Analytics";
import type { AnalyzeImageResponse, AnalyzeResponse } from "@/types/archive";

export default function Home() {
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [imageResult, setImageResult] = useState<AnalyzeImageResponse | null>(
    null,
  );
  const topRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  function scrollToResult() {
    requestAnimationFrame(() => {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function handleResult(r: AnalyzeResponse) {
    trackEvent("analyze-code");
    setImageResult(null);
    setResult(r);
    scrollToResult();
  }

  function handleImageResult(r: AnalyzeImageResponse) {
    trackEvent("analyze-image");
    setResult(null);
    setImageResult(r);
    scrollToResult();
  }

  const backToTop = () =>
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <main className="mx-auto max-w-[560px] px-4 pb-12 pt-5">
      <div ref={topRef} className="mb-10 mt-4">
        <div className="flex items-baseline justify-between border-b border-ink pb-3">
          <span className="micro-label">Archive Index</span>
          <span className="micro-label font-mono-num">No. 001 — 104 Brands</span>
        </div>
        <h1 className="font-display mb-3 mt-8 text-[34px] font-medium leading-[1.35] tracking-[0.08em]">
          TAG ARCHIVE
        </h1>
        <p className="m-0 text-[13px] leading-[2] text-sub">
          写真一枚から、年代とシーズンを読む。
          <br />
          タグ写真・商品写真を提出すると、相場目安とコレクションへの索引を返します。
        </p>
        <div className="mt-8 border-t hairline" />
      </div>

      <ImageSearchPanel onResult={handleImageResult} />

      <details className="mb-10 border-t border-ink pt-5">
        <summary className="cursor-pointer text-sm tracking-[0.14em]">
          <span className="micro-label mr-3">No. 02</span>品番で調べる
        </summary>
        <div className="mt-4">
          <SearchForm onResult={handleResult} />
        </div>
      </details>

      <AdSlot />

      <div ref={resultRef}>
        {imageResult && (
          <ImageResultCard result={imageResult} onBack={backToTop} />
        )}
        {result && <ResultCard result={result} onBack={backToTop} />}
        {(imageResult || result) && <BookmarkNote />}
      </div>

      <footer className="mt-5 text-xs text-sub">
        <p>
          ※
          本ツールは各ブランド公式とは無関係の非公式プロトタイプです。品番ルールは公式公開情報ではなく実物確認に基づく二次情報のため、例外品番では判定が外れることがあります。
          表示されるのはタグ表記の「整合性チェック」であり、真贋の保証・鑑定ではありません。商品写真からのブランド・年代は推定です。相場レンジはカテゴリ別の目安で、サイズ・状態・色・シーズン需要で大きく振れます。
          購入判断は実物の素材・縫製・タグ印刷等も含めてご自身でご確認ください。
        </p>
        <p>
          ※
          画像解析・タグ画像OCR・AI解説では、アップロードされた画像と品番情報がAIサービス（Gemini
          API）に送信される場合があります。無料枠では送信内容がサービス改善に利用されることがあります。個人情報を含む画像はアップロードしないでください。画像自体は本サーバーに保存しません。
        </p>
        <p>
          <Link href="/terms" className="underline">
            利用規約
          </Link>
          {"　"}
          <Link href="/privacy" className="underline">
            プライバシーポリシー
          </Link>
        </p>
      </footer>
    </main>
  );
}
