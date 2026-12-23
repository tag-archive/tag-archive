import { NextResponse } from "next/server";
import { getStats } from "@/lib/analytics";
import { isStatsAuthorized } from "@/lib/statsAuth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await isStatsAuthorized(req))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const days = Math.min(30, Math.max(1, Number(new URL(req.url).searchParams.get("days")) || 14));
  return NextResponse.json(await getStats(days));
}
