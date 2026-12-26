import { NextResponse } from "next/server";
import { CHANNELS, EVENTS, hitCounter, jstDate } from "@/lib/analytics";

export async function POST(req: Request) {
  let path = "/";
  let channel = "other";
  let event: string | null = null;
  let campaign: string | null = null;
  let unique = false;
  try {
    const body = await req.json();
    if (typeof body?.path === "string" && /^\/[a-z0-9\-/]*$/i.test(body.path)) path = body.path;
    if (CHANNELS.includes(body?.channel)) channel = body.channel;
    if (EVENTS.includes(body?.event)) event = body.event;
    if (body?.unique === true) unique = true;
    if (typeof body?.campaign === "string" && /^[a-z0-9][a-z0-9-]{2,40}$/.test(body.campaign)) campaign = body.campaign;
  } catch { /* use defaults */ }
  const ua = req.headers.get("user-agent") ?? "";
  if (/bot|crawler|spider|headless|lighthouse/i.test(ua)) {
    return NextResponse.json({ ok: true, counted: false });
  }
  const today = jstDate();
  if (event) {
    await hitCounter(`ev-${today}-${event}`);
    return NextResponse.json({ ok: true, counted: true });
  }
  const slug = path === "/" ? "home" : path.replace(/^\//, "").replace(/\//g, "-");
  await Promise.all([
    hitCounter("pv-total"),
    hitCounter(`pv-${today}`),
    hitCounter(`ch-${today}-${channel}`),
    hitCounter(`path-${slug}-${today}`),
    ...(campaign ? [hitCounter(`camp-${campaign}`)] : []),
    ...(unique ? [hitCounter(`uv-${today}`)] : []),
  ]);
  return NextResponse.json({ ok: true, counted: true });
}
