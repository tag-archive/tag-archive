import { NextResponse } from "next/server";
import { STATS_COOKIE, checkStatsPassword, statsCookieValue, statsPassword } from "@/lib/statsAuth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const candidate = String(form?.get("password") ?? "");
  const url = new URL(req.url);
  if (!(await checkStatsPassword(candidate))) {
    return NextResponse.redirect(new URL("/stats?error=1", url), 303);
  }
  const res = NextResponse.redirect(new URL("/stats", url), 303);
  res.cookies.set(STATS_COOKIE, await statsCookieValue(statsPassword()!), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
