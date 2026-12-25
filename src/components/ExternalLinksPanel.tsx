"use client";

import { trackEvent } from "@/components/Analytics";
import type { SearchLink } from "@/types/archive";

export default function ExternalLinksPanel({ links }: { links: SearchLink[] }) {
  return (
    <div>
      {links.map((l) => (
        <a
          key={l.label}
          href={l.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent("external-link")}
          className="block border-b hairline py-3.5 text-sm tracking-[0.06em] text-ink no-underline after:float-right after:text-sub after:content-['↗']"
        >
          {l.label}{" "}
        </a>
      ))}
      <p className="mt-2 text-xs text-sub">
        ※ スクレイピングはせず、各サイトの検索結果へ遷移します。メルカリは販売状態で絞り込めないため売り切れ・販売中が混在します。楽天市場へのリンクはアフィリエイトリンク（PR）です。
      </p>
    </div>
  );
}
