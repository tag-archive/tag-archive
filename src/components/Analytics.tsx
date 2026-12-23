"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

function channel(): string {
  const ref = document.referrer;
  if (!ref) return "direct";
  try {
    const h = new URL(ref).hostname;
    if (h.includes("x.com") || h.includes("twitter")) return "x";
    if (h.includes("youtube")) return "youtube";
    if (h.includes("instagram")) return "instagram";
    if (h.includes("tiktok")) return "tiktok";
    if (h.includes("google") || h.includes("bing") || h.includes("yahoo")) return "search";
    if (h === location.hostname) return "direct";
    return "other";
  } catch { return "other"; }
}

export default function Analytics() {
  const pathname = usePathname();
  const cfToken = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN;
  useEffect(() => {
    if (!pathname || pathname.startsWith("/stats")) return;
    const key = `pv:${pathname}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch { /* ignore */ }
    fetch("/api/track", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ path: pathname, channel: channel() }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);
  if (!cfToken) return null;
  return (
    <script
      defer
      src="https://static.cloudflareinsights.com/beacon.min.js"
      data-cf-beacon={JSON.stringify({ token: cfToken })}
    />
  );
}
