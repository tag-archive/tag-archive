"use client";

import AdSlot from "@/components/AdSlot";
import ExternalLinksPanel from "@/components/ExternalLinksPanel";
import ResultCard from "@/components/ResultCard";
import ShareButton from "@/components/ShareButton";
import type { AnalyzeImageResponse } from "@/types/archive";

/*
 * 画像解析結果。うまみ（シーズン/相場/横断リンク）をカードで前面に。
 * 商品写真のブランド・年代はすべて「推定」明記、真贋断定なし。
 */

function yen(n: number): string {
  return `¥${Number(n).toLocaleString("ja-JP")}`;
}

const CONF_LABEL = { high: "確度：高", medium: "確度：中", low: "確度：低" } as const;
const CONF_CLASS = {
  high: "border border-ink text-ink",
  medium: "border border-[#b8a86a] text-[#7a6a2f]",
  low: "border border-[#a4261f] text-[#a4261f]",
} as const;
const VERDICT_CLASS = {
  bargain: "border border-ink text-ink",
  fair: "border border-line text-sub",
  high: "border border-[#a4261f] text-[#a4261f]",
} as const;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 border-b border-line py-2.5 text-sm last:border-b-0">
      <dt className="shrink-0 text-sub">{label}</dt>
      <dd className="m-0 text-right font-semibold">{children}</dd>
    </div>
  );
}

export default function ImageResultCard({
  result,
  onBack,
}: {
  result: AnalyzeImageResponse;
  onBack: () => void;
}) {
  if (result.kind === "tag" && result.analysis) {
    return (
      <div>
        <section className="mb-12 border-t border-ink pt-6">
          <h2 className="m-0 text-[15px] font-bold">タグ写真から読み取りました</h2>
          <p className="mb-0 mt-1 text-[13px] text-sub">
            品番「{result.ocr.productCode}」
            {result.ocr.adCode ? ` / ${result.ocr.adCode}` : ""}
            を抽出して解析しました。読み取り結果はタグ実物と照合してください。
            {result.ocr.confidenceNote ? `（${result.ocr.confidenceNote}）` : ""}
          </p>
        </section>
        <ResultCard result={result.analysis} onBack={onBack} />
      </div>
    );
  }

  if (result.kind === "tag") {
    const o = result.ocr;
    return (
      <section
        aria-live="polite"
        className="mb-12 border-t border-ink pt-6"
      >
        <button
          type="button"
          onClick={onBack}
          className="mb-8 text-[13px] tracking-[0.2em] text-sub"
        >
          ← 戻る
        </button>
        <h2 className="m-0 text-[15px] font-bold">タグ写真として読み取りました</h2>
        <p className="mt-1 text-[13px] text-sub">
          ただし品番解析まで接続できませんでした（ブランド特定または品番抽出が不足）。下の「品番で調べる」に読み取り結果を入れて照会してください。
        </p>
        <dl className="m-0">
          {o.brand && <Row label="ブランド表記">{o.brand}</Row>}
          {o.productCode && <Row label="品番（抽出）">{o.productCode}</Row>}
          {o.adCode && <Row label="AD表記（抽出）">{o.adCode}</Row>}
          {o.distributor && <Row label="代理店表記">{o.distributor}</Row>}
          {o.materialText && <Row label="素材表記">{o.materialText}</Row>}
        </dl>
        {o.confidenceNote && (
          <p className="mt-2 text-xs text-sub">※ {o.confidenceNote}</p>
        )}
      </section>
    );
  }

  if (result.kind === "unknown") {
    return (
      <section
        aria-live="polite"
        className="mb-12 border-t border-ink pt-6"
      >
        <button
          type="button"
          onClick={onBack}
          className="mb-8 text-[13px] tracking-[0.2em] text-sub"
        >
          ← 戻る
        </button>
        <h2 className="m-0 text-[15px] font-bold">判別できませんでした</h2>
        <p className="mb-0 mt-1 text-sm">{result.reason}</p>
        <p className="mt-2 text-[13px] text-sub">
          タグ全体が読めるアップ写真か、商品全体が写る写真だと判別しやすくなります。結果の捏造表示はしません。
        </p>
      </section>
    );
  }

  const e = result.estimate;
  const headline = [e.brandName, e.category].filter(Boolean).join(" / ") ||
    "ブランド未特定の商品写真";

  return (
    <section
      aria-live="polite"
      className="mb-12 border-t border-ink pt-6"
    >
      <button
        type="button"
        onClick={onBack}
        className="mb-8 text-[13px] tracking-[0.2em] text-sub"
      >
        ← 戻る
      </button>

      <p className="m-0 text-xs font-bold text-sub">商品写真からの推定</p>
      <h2 className="font-display mb-3 mt-2 text-[26px] font-medium tracking-[0.08em]">{headline}</h2>
      <span
        className={`inline-block rounded-none px-2.5 py-0.5 text-xs font-bold ${CONF_CLASS[e.confidence]}`}
      >
        {CONF_LABEL[e.confidence]}
      </span>
      <p className="mt-2 text-[13px] text-sub">
        ※ ブランド・年代は写真からの推定です。真贋の断定・保証ではありません。
      </p>

      <div className="mt-6 border border-ink px-4 py-4">
        <p className="m-0 text-[20px] font-bold leading-snug">
          タグ写真があれば、もっと正確に年代・シーズンが分かります。
        </p>
        <p className="mb-0 mt-2 text-sm leading-relaxed text-sub">
          商品写真だけでは推定どまりですが、タグの品番・AD表記が読めるとシーズンまで特定できます。タグのアップ写真でもう一度照会してみてください。
        </p>
      </div>

      <dl className="m-0 mt-2">
        {e.color && <Row label="色">{e.color}</Row>}
        {e.materialFeel && <Row label="素材感">{e.materialFeel}</Row>}
        {e.details.length > 0 && (
          <Row label="特徴">{e.details.join(" / ")}</Row>
        )}
        {e.eraHint && <Row label="年代感の手がかり">{e.eraHint}</Row>}
      </dl>
      {e.confidenceNote && (
        <p className="mt-2 text-xs text-sub">※ {e.confidenceNote}</p>
      )}

      <h2 className="font-display mb-3 mt-10 border-b hairline pb-2 text-[15px] font-medium tracking-[0.18em]">相場目安（カテゴリ推定）</h2>
      {e.priceRange ? (
        <>
          <Row label="二次流通相場目安">
            {yen(e.priceRange.min)} 〜 {yen(e.priceRange.max)}
          </Row>
          {e.priceVerdict && (
            <Row label={`入力価格 ${yen(e.priceVerdict.currentPrice)}`}>
              <span
                className={`inline-block rounded-none px-2.5 py-0.5 text-xs font-bold ${VERDICT_CLASS[e.priceVerdict.status]}`}
              >
                {e.priceVerdict.label}
              </span>
            </Row>
          )}
          <p className="mt-1 text-xs text-sub">
            カテゴリベースの粗い目安で、ブランド・状態・希少性で大きく振れます。実相場は下の横断検索で確認してください。
          </p>
        </>
      ) : (
        <p className="mt-1 text-xs text-sub">
          カテゴリが特定できなかったため相場レンジは出していません。下の横断検索で実相場を確認してください。
        </p>
      )}

      <h2 className="font-display mb-3 mt-10 border-b hairline pb-2 text-[15px] font-medium tracking-[0.18em]">
        二次流通の索引
      </h2>
      <p className="mt-0 text-xs text-sub">検索キーワード：{e.searchKeyword}</p>
      <ExternalLinksPanel links={e.links} />

      <ShareButton
        payload={{
          brand: e.brandName,
          line: headline,
          season: e.eraHint,
          item: e.category,
          price: e.priceRange
            ? `${yen(e.priceRange.min)}〜${yen(e.priceRange.max)}`
            : null,
        }}
      />

      <div className="mt-4">
        <AdSlot />
      </div>
    </section>
  );
}
