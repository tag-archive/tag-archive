import { NextResponse } from "next/server";
import { CHANNELS, hitCounter, jstDate } from "@/lib/analytics";

export async function POST(req: Request) {
  let path = "/";
  let channel = "other";
  try {
    const body = await req.json();
    if (typeof body?.path === "string" && /^\/[a-z0-9\-/]*$/i.test(body.path)) path = body.path;
    if (CHANNELS.includes(body?.channel)) channel = body.channel;
  } catch { /* use defaults */ }
  const ua = req.headers.get("user-agent") ?? "";
  if (/bot|crawler|spider|headless|lighthouse/i.test(ua)) {
    return NextResponse.json({ ok: true, counted: false });
  }
  const today = jstDate();
  const slug = path === "/" ? "home" : path.replace(/^\//, "").replace(/\//g, "-");
  await Promise.all([
    hitCounter("pv-total"),
    hitCounter(`pv-${today}`),
    hitCounter(`ch-${today}-${channel}`),
    hitCounter(`path-${slug}-${today}`),
  ]);
  return NextResponse.json({ ok: true, counted: true });
}
