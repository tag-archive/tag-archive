"use client";

import { lookupShowLook } from "@/data/showLook";
import type { AnalyzeResponse } from "@/types/archive";

/**
 * ショールック・リンクカード（Phase 1）
 * 画像は置かない。AI生成イメージ禁止、ショー写真の転載・ホットリンク禁止。
 * コレクションページへのリンク＋シーズン解説文のみ。
 * シーズン未特定・URL未登録時は表示しない。
 */
export default function ShowLookCard({ result }: { result: AnalyzeResponse }) {
  const { cards, isCandidate } = lookupShowLook(result);
  if (cards.length === 0) return null;

  return (
    <>
      <h2 className="mb-1.5 mt-5 text-[15px] font-bold">このシーズンのコレクション</h2>
      {isCandidate && (
        <p className="mt-1 text-xs text-sub">
          シーズン候補のうち、コレクションページが確認できているものです。AD表記があると絞り込めます。
        </p>
      )}
      {cards.map((c) => (
        <div
          key={`${c.brandId}-${c.season}-${c.category}`}
          className="mt-3 border-t border-ink py-5"
        >
          <div className="font-display text-[30px] font-medium leading-tight tracking-[0.12em]">{c.season}</div>
          <div className="mt-0.5 text-[13px] text-sub">{c.lineLabel}（推定シーズン）</div>
          {c.description && <p className="mb-0 mt-2.5 text-[13px]">{c.description}</p>}
          {c.links.map((l) => (
            <a
              key={l.url}
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 block border border-ink p-3 text-center text-[13px] tracking-[0.2em] text-ink no-underline"
            >
              {l.label}でショールックを見る ↗
            </a>
          ))}
          <p className="mb-0 mt-2 text-[11px] text-sub">
            ※ ショー写真はリンク先でご覧ください（当サイトに画像は掲載していません）。シーズンは品番からの推定です。
          </p>
        </div>
      ))}
    </>
  );
}
