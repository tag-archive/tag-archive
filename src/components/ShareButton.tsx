"use client";

import { buildXShareUrl, type SharePayload } from "@/lib/share";
import { trackEvent } from "@/components/Analytics";

export default function ShareButton({ payload }: { payload: SharePayload }) {
  return (
    <div className="mt-8 border border-ink px-4 py-4">
      <p className="m-0 text-sm font-bold">この結果をシェアする</p>
      <p className="mb-3 mt-1 text-[13px] text-sub">
        結果カード付きでXに投稿できます。
      </p>
      <a
        href={buildXShareUrl(payload)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent("share")}
        className="inline-block bg-ink px-5 py-2.5 text-sm font-bold tracking-[0.08em] text-white"
      >
        Xでシェア
      </a>
    </div>
  );
}
