"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { campaignKey, channelFrom, jstDate, type FunnelEvent } from "@/lib/analytics";

function channel(): string {
  return channelFrom(location.search, document.referrer, location.hostname);
}

/** Fire-and-forget aggregate funnel event. Never blocks the UI. */
export function trackEvent(event: FunnelEvent) {
  try {
    fetch("/api/track", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ event }),
      keepalive: true,
    }).catch(() => {});
  } catch { /* ignore */ }
}

export default function Analytics() {
  const pathname = usePathname();
  const cfToken = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN;
  useEffect(() => {
    if (!pathname || pathname.startsWith("/stats")) return;
    const key = `pv:${pathname}`;
    let unique = false;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch { /* ignore */ }
    try {
      // Daily-unique estimate: first visit of the JST day from this browser.
      // Only a boolean is sent; no identifier leaves the browser.
      const uvKey = `uv:${jstDate()}`;
      if (!localStorage.getItem(uvKey)) {
        localStorage.setItem(uvKey, "1");
        unique = true;
      }
    } catch { /* storage unavailable: undercount rather than guess */ }
    fetch("/api/track", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ path: pathname, channel: channel(), campaign: campaignKey(location.search), unique }),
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
