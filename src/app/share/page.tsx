import type { Metadata } from "next";
import Link from "next/link";
import {
  buildOgImageUrl,
  buildShareText,
  payloadFromSearchParams,
  SITE_URL,
} from "@/lib/share";

type SP = Record<string, string | string[] | undefined>;

function toParams(sp: SP): URLSearchParams {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (typeof v === "string") q.set(k, v);
  }
  return q;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SP>;
}): Promise<Metadata> {
  const payload = payloadFromSearchParams(toParams(await searchParams));
  const title = [payload.line ?? payload.brand, payload.season]
    .filter(Boolean)
    .join(" / ");
  const description = buildShareText(payload).replace(/\n/g, " ");
  const image = buildOgImageUrl(payload);
  return {
    metadataBase: new URL(SITE_URL),
    title: title ? `${title} | TAG ARCHIVE` : "TAG ARCHIVE",
    description,
    openGraph: {
      title: title ? `${title} | TAG ARCHIVE` : "TAG ARCHIVE",
      description,
      type: "website",
      images: [{ url: image, width: 1200, height: 630, alt: "TAG ARCHIVE 解析結果" }],
    },
    twitter: {
      card: "summary_large_image",
      title: title ? `${title} | TAG ARCHIVE` : "TAG ARCHIVE",
      description,
      images: [image],
    },
  };
}

export default async function SharePage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const payload = payloadFromSearchParams(toParams(await searchParams));
  const headline =
    [payload.line ?? payload.brand, payload.season].filter(Boolean).join(" / ") ||
    "解析結果";
  return (
    <main className="mx-auto max-w-[560px] px-4 pb-12 pt-5">
      <div className="flex items-baseline justify-between border-b border-ink pb-3">
        <span className="micro-label">Archive Index</span>
        <span className="micro-label font-mono-num">TAG ARCHIVE</span>
      </div>
      <h1 className="font-display mb-3 mt-10 text-[30px] font-medium leading-[1.4] tracking-[0.06em]">
        {headline}
      </h1>
      <dl className="m-0 mt-6">
        {payload.code && (
          <div className="flex justify-between gap-3 border-b border-line py-2.5 text-sm">
            <dt className="text-sub">品番</dt>
            <dd className="m-0 font-semibold">{payload.code}</dd>
          </div>
        )}
        {payload.item && (
          <div className="flex justify-between gap-3 border-b border-line py-2.5 text-sm">
            <dt className="text-sub">アイテム</dt>
            <dd className="m-0 font-semibold">{payload.item}</dd>
          </div>
        )}
        {payload.price && (
          <div className="flex justify-between gap-3 border-b border-line py-2.5 text-sm">
            <dt className="text-sub">相場目安</dt>
            <dd className="m-0 font-semibold">{payload.price}</dd>
          </div>
        )}
      </dl>
      <p className="mt-6 text-[13px] leading-[2] text-sub">
        タグ写真・商品写真から年代・シーズン・相場を推定する無料チェッカーです。
      </p>
      <Link
        href="/"
        className="mt-4 inline-block bg-ink px-6 py-3 text-sm font-bold tracking-[0.14em] text-white"
      >
        自分のタグも調べる
      </Link>
    </main>
  );
}
