"use client";

import { Analytics } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";

function isPublic(path) {
  return ["/", "/gallery", "/terms", "/privacy"].includes(path)
    || /^\/stories\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path);
}

function publicPageOnly(event) {
  const url = new URL(event.url, window.location.origin);
  if (event.type !== "pageview" || !isPublic(url.pathname)) return null;
  // Drop query strings and fragments, including sign-in return parameters.
  return { ...event, url: url.origin + url.pathname };
}

export default function PublicAnalytics() {
  const path = usePathname();
  return isPublic(path) ? <Analytics beforeSend={publicPageOnly} /> : null;
}
