import { site } from "@/lib/site";

function hostOf(domain: string) {
  try {
    return new URL(`https://${domain}`).hostname;
  } catch {
    return domain;
  }
}

const aliasHosts = new Set(site.aliases.map(hostOf));

export function isAliasHost(hostname: string) {
  const host = hostname.trim().toLowerCase().replace(/:\d+$/, "");
  if (aliasHosts.has(host)) return true;
  try {
    return aliasHosts.has(new URL(`https://${host}`).hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function canonicalAuthOrigin(baseUrl: string) {
  const primary = new URL(site.url).origin;
  try {
    const base = new URL(baseUrl);
    if (isLoopbackHost(base.hostname)) return base.origin;
    if (isAliasHost(base.hostname)) return site.redirectToPrimary ? primary : base.origin;
    return base.origin;
  } catch {
    return primary;
  }
}

export function isLoopbackHost(value: string) {
  let host = value.trim().toLowerCase();
  if (host.startsWith("[")) host = host.slice(1, host.indexOf("]"));
  else host = host.replace(/:\d+$/, "");
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

export function publicAuthUrl() {
  const raw = process.env.AUTH_URL?.trim() || process.env.NEXTAUTH_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (isLoopbackHost(url.hostname) || isAliasHost(url.hostname)) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function useRequestHostForAuth() {
  if (process.env.NODE_ENV !== "production") return;
  for (const key of ["AUTH_URL", "NEXTAUTH_URL"] as const) {
    const value = process.env[key];
    if (!value) continue;
    try {
      const host = new URL(value).hostname;
      if (isLoopbackHost(host) || isAliasHost(host)) delete process.env[key];
    } catch {
      delete process.env[key];
    }
  }
}
