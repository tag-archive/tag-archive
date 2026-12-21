"use client";

import { useRef, useState } from "react";
import type {
  AnalyzeImageErrorResponse,
  AnalyzeImageResponse,
} from "@/types/archive";

/*
 * 画像メイン検索の入口。タグ写真でも商品写真でもOK（自動判別）。
 * 写真1枚で「年代・シーズン・相場・ショールック」へつなぐのがうまみ。
 */
export default function ImageSearchPanel({
  onResult,
}: {
  onResult: (r: AnalyzeImageResponse) => void;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function acceptFile(file: File | null) {
    if (!file) return;
    fileRef.current = file;
    setFileName(file.name);
    setPreviewUrl(URL.createObjectURL(file));
    setError(null);
  }

  async function run() {
    const file = fileRef.current;
    if (!file) {
      setError("まず写真を選んでください（タグ写真でも商品写真でもOK）。");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("image", file);
      if (price) form.append("currentPrice", price);
      const res = await fetch("/api/analyze-image", {
        method: "POST",
        body: form,
      });
      const data = (await res.json()) as
        | AnalyzeImageResponse
        | AnalyzeImageErrorResponse;
      if (data.ok) {
        onResult(data);
      } else {
        setError(data.error.message);
      }
    } catch {
      setError("画像解析リクエストに失敗しました。時間をおいて再試行してください。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mb-12">
      <p className="micro-label m-0">No. 01 — Photograph</p>
      <h2 className="font-display mb-2 mt-3 text-[22px] font-medium tracking-[0.1em]">写真を提出する</h2>
      <p className="mb-6 mt-0 text-[13px] leading-[2] text-sub">
        品質表示タグの写真、あるいは商品の写真。判別はこちらで行います。
        タグであれば品番から年代・シーズン・相場を、商品であれば推定と横断検索の索引を返します。
      </p>

      <div
        role="button"
        tabIndex={0}
        aria-label="写真を選択"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          acceptFile(e.dataTransfer.files?.[0] ?? null);
        }}
        className={`cursor-pointer rounded-none border-2 border-solid p-6 text-center ${
          dragOver ? "border-ink bg-[#f4f3ef]" : "border-line bg-white"
        }`}
      >
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt="アップロードした写真のプレビュー"
            className="mx-auto max-h-[320px] max-w-full rounded-none border border-line"
          />
        ) : (
          <>
            <p className="micro-label m-0">Submit Photograph</p>
            <p className="font-display mb-2 mt-4 text-base tracking-[0.14em]">
              写真を選ぶ
            </p>
            <p className="m-0 text-xs leading-[1.9] text-sub">
              タップ、またはここへドロップ
              <br />
              タグのアップ / 商品全体（8MB以下）
            </p>
          </>
        )}
        {fileName && (
          <p className="mb-0 mt-2 text-xs text-sub">
            {fileName}（タップで変更）
          </p>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => acceptFile(e.target.files?.[0] ?? null)}
      />

      <label
        htmlFor="imagePrice"
        className="mb-1.5 mt-4 block text-[13px] font-semibold"
      >
        現在の出品価格（任意・割安度判定用）
      </label>
      <input
        id="imagePrice"
        type="number"
        inputMode="numeric"
        min={0}
        className="font-mono-num w-full border-0 border-b hairline bg-transparent px-1 py-3 text-base text-ink outline-none focus:border-ink"
        placeholder="例: 24800"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && run()}
      />

      {error && (
        <p className="mt-3 text-sm font-semibold text-[#a4261f]">{error}</p>
      )}

      <button
        type="button"
        disabled={busy}
        onClick={run}
        className="mt-8 w-full bg-ink p-4 text-sm tracking-[0.3em] text-white disabled:opacity-50"
      >
        {busy ? "照 会 中" : "照 会 す る"}
      </button>
      <p className="mb-0 mt-2 text-xs text-sub">
        ※ 写真はAIサービス（Gemini
        API）に送信されます。本サーバーには保存しません。個人情報を含む写真は上げないでください。
      </p>
    </section>
  );
}
