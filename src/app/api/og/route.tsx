import { ImageResponse } from "next/og";
import { payloadFromSearchParams } from "@/lib/share";

async function loadFont(text: string, weight: 400 | 700): Promise<ArrayBuffer | null> {
  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@${weight}&text=${encodeURIComponent(text)}`;
    const css = await (await fetch(cssUrl)).text();
    const match = css.match(/src:\s*url\((https:[^)]+)\)/);
    if (!match) return null;
    const res = await fetch(match[1]);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const payload = payloadFromSearchParams(new URL(req.url).searchParams);
  const brand = payload.line ?? payload.brand ?? "TAG ARCHIVE";
  const season = payload.season ?? "年代・シーズン推定";
  const sub = [payload.code ? `品番 ${payload.code}` : null, payload.item]
    .filter(Boolean)
    .join("　");
  const price = payload.price ? `相場目安 ${payload.price}` : "";
  const hashtag = "#TAGARCHIVE使ってみた";
  const allText = `TAG ARCHIVE ${brand} ${season} ${sub} ${price} ${hashtag} 写真一枚から年代と相場を読む`;
  const [bold, regular] = await Promise.all([loadFont(allText, 700), loadFont(allText, 400)]);
  const fonts = [
    ...(bold ? [{ name: "Noto Sans JP", data: bold, weight: 700 as const, style: "normal" as const }] : []),
    ...(regular ? [{ name: "Noto Sans JP", data: regular, weight: 400 as const, style: "normal" as const }] : []),
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#111110",
          color: "#fcfcfa",
          padding: "64px 72px",
          fontFamily: fonts.length ? "Noto Sans JP" : "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, letterSpacing: 6 }}>
          <span>TAG ARCHIVE</span>
          <span>{hashtag}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.3 }}>{brand}</div>
          <div style={{ fontSize: 110, fontWeight: 700, lineHeight: 1.15, letterSpacing: 2 }}>{season}</div>
          {sub ? <div style={{ fontSize: 34, marginTop: 18, color: "#d9d6ce" }}>{sub}</div> : null}
          {price ? <div style={{ fontSize: 38, fontWeight: 700, marginTop: 14 }}>{price}</div> : null}
        </div>
        <div style={{ fontSize: 28, color: "#d9d6ce" }}>写真一枚から、年代と相場を読む。</div>
      </div>
    ),
    { width: 1200, height: 630, ...(fonts.length ? { fonts } : {}) },
  );
}
