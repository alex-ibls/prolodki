import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { site } from "@/lib/site";

const primary = new URL(site.url);
const aliasHosts = new Set(site.aliases.map((domain) => new URL(`https://${domain}`).host));

function requestHost(request: NextRequest) {
  const raw = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  return raw.split(",")[0].trim().replace(/:\d+$/, "").toLowerCase();
}

export function proxy(request: NextRequest) {
  if (!site.redirectToPrimary) return NextResponse.next();
  const host = requestHost(request);
  if (!aliasHosts.has(host)) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.protocol = "https:";
  url.hostname = primary.hostname;
  url.port = "";
  return NextResponse.redirect(url, 308);
}
