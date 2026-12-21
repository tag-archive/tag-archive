"use client";

import { useRef, useState } from "react";
import { BRANDS } from "@/data/brands";
import type { AnalyzeResponse, BrandId } from "@/types/archive";

const SAMPLES: { label: string; brand: BrandId; code: string; extra: string; price: string }[] = [
  { label: "CDG 価格判定例", brand: "cdg", code: "PG-J001", extra: "AD2018", price: "24800" },
  { label: "CDG 正常例", brand: "cdg", code: "DM-P062", extra: "AD2013", price: "" },
  { label: "AD不一致例", brand: "cdg", code: "DM-P062", extra: "AD2020", price: "40000" },
  { label: "マルジェラ正常例", brand: "margiela", code: "10 / 0052", extra: "ここのえ株式会社", price: "" },
  { label: "代理店不一致例", brand: "margiela", code: "14 / 2018 01", extra: "ここのえ株式会社", price: "" },
  { label: "ヨウジ例", brand: "yohji", code: "HR-C80-002", extra: "プリント JIS1", price: "28000" },
  { label: "UNDERCOVER例", brand: "undercover", code: "UC2E4310", extra: "", price: "35000" },
  { label: "Rick Owens例", brand: "rick", code: "RU02B2395-CF", extra: "", price: "45000" },
  { label: "イッセイ例", brand: "issey", code: "PP51JG584", extra: "", price: "12000" },
  { label: "ナンバーナイン例", brand: "numbernine", code: "F04-NJ003", extra: "", price: "60000" },
];

/** ブランド選択は表示ラベルのアルファベット順（記号・アクセントは無視） */
function brandSortKey(label: string): string {
  return label
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9]/g, "")
    .toUpperCase();
}
const BRANDS_ALPHA = [...BRANDS].sort((a, b) =>
  brandSortKey(a.label).localeCompare(brandSortKey(b.label), "en"),
);

const inputClass =
  "w-full rounded-none border border-line bg-white p-3 text-base text-ink";
const labelClass = "mb-1.5 mt-3.5 block text-[13px] font-semibold first:mt-0";
const hintClass = "mt-1 text-xs text-sub";

export default function SearchForm({
  onResult,
}: {
  onResult: (r: AnalyzeResponse) => void;
}) {
  const [brand, setBrand] = useState<BrandId>("cdg");
  const [code, setCode] = useState("");
  const [extra, setExtra] = useState("");
  const [price, setPrice] = useState("");
  const [aiToggle, setAiToggle] = useState(true);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  const meta = BRANDS.find((b) => b.id === brand) ?? BRANDS[0];

  async function run(override?: {
    brand: BrandId;
    code: string;
    extra: string;
    price: string;
  }) {
    const req = override ?? { brand, code, extra, price };
    setBusy(true);
    setFormError(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand: req.brand,
          code: req.code,
          extra: req.extra,
          currentPrice: req.price ? Number(req.price) : null,
          enableAiSupplement: aiToggle,
        }),
      });
      const data = (await res.json()) as AnalyzeResponse;
      onResult(data);
    } catch {
      setFormError("解析リクエストに失敗しました。時間をおいて再試行してください。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <label htmlFor="brand" className={labelClass}>
        ブランドを選択
      </label>
      <select
        id="brand"
        className={inputClass}
        value={brand}
        onChange={(e) => setBrand(e.target.value as BrandId)}
      >
        {BRANDS_ALPHA.map((b) => (
          <option key={b.id} value={b.id}>
            {b.label}
          </option>
        ))}
      </select>

      <div className="mt-4">
        <p className="m-0 text-[13px] font-bold">
          品番・AD表記から検索
        </p>
        <label htmlFor="code" className={labelClass}>
          品番 / タグの数字
        </label>
        <input
          id="code"
          ref={codeRef}
          type="text"
          className={inputClass}
          placeholder={meta.codePlaceholder}
          autoComplete="off"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && run()}
        />
        <div className={hintClass}>{meta.codeHint}</div>

        <label htmlFor="extra" className={labelClass}>
          {meta.extraLabel}
        </label>
        <input
          id="extra"
          type="text"
          className={inputClass}
          placeholder={meta.extraPlaceholder}
          autoComplete="off"
          value={extra}
          onChange={(e) => setExtra(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && run()}
        />
        <div className={hintClass}>{meta.extraHint}</div>
      </div>


      <label htmlFor="price" className={labelClass}>
        現在の出品価格（任意・割安度判定用）
      </label>
      <input
        id="price"
        type="number"
        inputMode="numeric"
        min={0}
        className={inputClass}
        placeholder="例: 24800"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && run()}
      />
      <div className={hintClass}>
        円で入力。相場目安レンジと比べて 割安 / 適正 / 高値 を判定します
      </div>

      <div className="mt-4 flex items-center gap-2.5 text-sm font-semibold">
        <input
          id="aiToggle"
          type="checkbox"
          className="h-5 w-5"
          checked={aiToggle}
          onChange={(e) => setAiToggle(e.target.checked)}
        />
        <label htmlFor="aiToggle" className="m-0">
          AI詳細解説を表示（キャッシュ優先・API未接続時はルールベース解説）
        </label>
      </div>

      {formError && <p className="mt-3 text-sm font-semibold text-[#a4261f]">{formError}</p>}

      <button
        type="button"
        disabled={busy}
        onClick={() => run()}
        className="mt-8 w-full bg-ink p-4 text-sm tracking-[0.3em] text-white disabled:opacity-50"
      >
        {busy ? "照会中…" : "アーカイブを照会する"}
      </button>

      <div className="mt-3 flex flex-wrap gap-2">
        {SAMPLES.map((s) => (
          <button
            key={s.label}
            type="button"
            className="rounded-none border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink"
            onClick={() => {
              setBrand(s.brand);
              setCode(s.code);
              setExtra(s.extra);
              setPrice(s.price);
              void run(s);
            }}
          >
            {s.label}
          </button>
        ))}
      </div>
    </section>
  );
}
