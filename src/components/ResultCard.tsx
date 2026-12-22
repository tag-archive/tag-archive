"use client";

import AdSlot from "@/components/AdSlot";
import ExternalLinksPanel from "@/components/ExternalLinksPanel";
import ShareButton from "@/components/ShareButton";
import ShowLookCard from "@/components/ShowLookCard";
import { BRANDS } from "@/data/brands";
import type { AnalyzeResponse } from "@/types/archive";

function yen(n: number): string {
  return `¥${Number(n).toLocaleString("ja-JP")}`;
}

const CONF_LABEL = { high: "確度：高", medium: "確度：中", low: "確度：低" } as const;
const CONF_CLASS = {
  high: "border border-ink text-ink",
  medium: "border border-[#b8a86a] text-[#7a6a2f]",
  low: "border border-[#a4261f] text-[#a4261f]",
} as const;
const ALERT_CLASS = {
  warn: "border-l-2 border-[#b8a86a] text-ink",
  alert: "border-l-2 border-[#a4261f] text-ink",
  info: "border-l-2 border-line text-ink",
} as const;
const VERDICT_CLASS = {
  bargain: "border border-ink text-ink",
  fair: "border border-line text-sub",
  high: "border border-[#a4261f] text-[#a4261f]",
} as const;
const VERDICT_TEXT = {
  bargain: "相場下限以下です",
  fair: "相場レンジ内です",
  high: "相場上限を超えています",
} as const;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 border-b border-line py-2.5 text-sm last:border-b-0">
      <dt className="shrink-0 text-sub">{label}</dt>
      <dd className="m-0 text-right font-semibold">{children}</dd>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-display mb-3 mt-10 border-b hairline pb-2 text-[15px] font-medium tracking-[0.18em] first:mt-0">
      {children}
    </h2>
  );
}

export default function ResultCard({
  result,
  onBack,
}: {
  result: AnalyzeResponse;
  onBack: () => void;
}) {
  if (!result.ok) {
    return (
      <section aria-live="polite" className="mb-12 border-t border-ink pt-6">
        <p className="text-sm font-semibold text-[#a4261f]">{result.error}</p>
      </section>
    );
  }

  return (
    <section aria-live="polite" className="mb-12 border-t border-ink pt-6">
      <button
        type="button"
        onClick={onBack}
        className="mb-8 text-[13px] tracking-[0.2em] text-sub"
      >
        ← 戻る
      </button>

      {(result.season || result.line) && (
        <div className="mb-10 py-2">
          <p className="m-0 text-xs font-bold text-sub">推定シーズン / ライン</p>
          <p className="font-display mb-0 mt-2 text-[40px] font-medium leading-none tracking-[0.1em]">
            {result.season ??
              (result.seasonCandidates.length
                ? result.seasonCandidates.join(" / ")
                : "")}
          </p>
          {result.line && (
            <p className="mb-0 mt-1 text-sm font-semibold">{result.line}</p>
          )}
          {result.priceRange && (
            <p className="mb-0 mt-2 text-sm">
              相場目安 {yen(result.priceRange.min)} 〜 {yen(result.priceRange.max)}
              {result.priceVerdict && (
                <span
                  className={`ml-2 inline-block rounded-none px-2.5 py-0.5 text-xs font-bold ${VERDICT_CLASS[result.priceVerdict.status]}`}
                >
                  {result.priceVerdict.label}
                </span>
              )}
            </p>
          )}
        </div>
      )}

      <SectionTitle>解析結果</SectionTitle>
      <dl className="m-0">
        <Row label="品番">
          {result.code}
          {result.ad ? `（AD${result.ad}）` : ""}
        </Row>
        {result.line && <Row label="ライン">{result.line}</Row>}
        {result.item && <Row label="アイテム種別">{result.item}</Row>}
        {result.season && <Row label="推定シーズン">{result.season}</Row>}
        {result.seasonCandidates.length > 0 && (
          <Row label="シーズン候補">{result.seasonCandidates.join(" / ")}</Row>
        )}
        {result.distributor && (
          <Row label="代理店表記">
            {result.distributor}（{result.distributorRange}）
          </Row>
        )}
        <Row label="対応レベル">
          {result.supportLevel === "full" ? "品番解析対応" : "部分対応（候補・目安）"}
        </Row>
        <Row label="判定の確度">
          <span
            className={`inline-block rounded-none px-2.5 py-0.5 text-xs font-bold ${CONF_CLASS[result.confidence]}`}
          >
            {CONF_LABEL[result.confidence]}
          </span>
        </Row>
      </dl>

      <ShareButton
        payload={{
          brand: BRANDS.find((b) => b.id === result.brand)?.label,
          line: result.line,
          season:
            result.season ??
            (result.seasonCandidates.length
              ? result.seasonCandidates.join(" / ")
              : null),
          code: result.code,
          item: result.item,
          price: result.priceRange
            ? `${yen(result.priceRange.min)}〜${yen(result.priceRange.max)}`
            : null,
        }}
      />

      <ShowLookCard result={result} />

      <SectionTitle>真贋・タグ整合性チェック（一次チェック）</SectionTitle>
      {result.alerts.length > 0 ? (
        result.alerts.map((a, i) => (
          <div key={i} className={`mt-2.5 rounded-none px-3 py-2.5 text-[13px] ${ALERT_CLASS[a.level]}`}>
            {a.text}
          </div>
        ))
      ) : (
        <div className={`mt-2.5 rounded-none px-3 py-2.5 text-[13px] ${ALERT_CLASS.info}`}>
          品番体系・表記の一次整合性に目立った矛盾は見つかりませんでした。ただし真贋の保証ではありません。
        </div>
      )}

      <SectionTitle>相場目安＆価格判定</SectionTitle>
      {result.priceRange ? (
        <>
          <Row label="二次流通相場目安">
            {yen(result.priceRange.min)} 〜 {yen(result.priceRange.max)}
          </Row>
          {result.priceVerdict ? (
            <>
              <Row label={`入力価格 ${yen(result.priceVerdict.currentPrice)}`}>
                <span
                  className={`inline-block rounded-none px-2.5 py-0.5 text-xs font-bold ${VERDICT_CLASS[result.priceVerdict.status]}`}
                >
                  {result.priceVerdict.label}
                </span>
              </Row>
              <p className="mt-1 text-xs text-sub">
                {VERDICT_TEXT[result.priceVerdict.status]}。カテゴリ別レンジによる目安のため、状態・サイズ・希少性で上下します。実相場は下の横断検索で確認してください（メルカリは売り切れ含む表示です）。
              </p>
            </>
          ) : (
            <p className="mt-1 text-xs text-sub">
              現在の出品価格を入れると割安／適正／高値を判定します。
            </p>
          )}
        </>
      ) : (
        <p className="mt-1 text-xs text-sub">
          このブランドの相場レンジマスタは未整備です。下の横断検索リンクで実相場を確認してください。
        </p>
      )}

      {result.aiSupplement && (
        <>
          <SectionTitle>
            AI補足解説{" "}
            {result.cached && (
              <span className="inline-block border border-line px-2.5 py-0.5 text-xs text-sub">
                キャッシュヒット
              </span>
            )}
          </SectionTitle>
          <p className="m-0 text-sm">{result.aiSupplement.summary}</p>
          <ul className="mb-0 mt-2 list-disc pl-5 text-[13px]">
            {result.aiSupplement.checkpoints.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-sub">
            実寸目安：{result.aiSupplement.measurementGuide}
          </p>
          <p className="mt-1 text-xs text-sub">
            ※{" "}
            {result.aiSupplement.modelUsed === "rule-fallback"
              ? "Gemini API未接続のためルールベース解説です。"
              : `モデル: ${result.aiSupplement.modelUsed}。`}
            同じ品番の2回目以降はキャッシュから返します。
          </p>
        </>
      )}

      {result.links && result.links.length > 0 && (
        <>
          <SectionTitle>二次流通サイトで実際の相場・在庫を見る</SectionTitle>
          <ExternalLinksPanel links={result.links} />
        </>
      )}

      <div className="mt-4">
        <AdSlot />
      </div>
    </section>
  );
}
