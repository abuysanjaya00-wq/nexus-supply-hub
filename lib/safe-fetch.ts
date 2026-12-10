import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const BLOCKED_HOSTS = new Set([
  "localhost",
  "metadata.google.internal",
  "metadata",
]);

function hostLooksPrivate(hostname: string) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (BLOCKED_HOSTS.has(host) || host.endsWith(".local") || host.endsWith(".internal")) {
    return true;
  }
  if (host === "0.0.0.0" || host === "::1" || host === "::") return true;
  return /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(
    host,
  );
}

function ipIsPrivate(ip: string) {
  const v = ip.toLowerCase();
  if (v === "::1" || v === "0.0.0.0") return true;
  if (v.includes(":")) {
    // IPv6 ULA / link-local / loopback
    return (
      v.startsWith("fc") ||
      v.startsWith("fd") ||
      v.startsWith("fe80:") ||
      v === "::" ||
      v.startsWith("::ffff:127.") ||
      v.startsWith("::ffff:10.") ||
      v.startsWith("::ffff:192.168.") ||
      /^::ffff:172\.(1[6-9]|2\d|3[0-1])\./.test(v)
    );
  }
  return hostLooksPrivate(v);
}

/** Validate http(s) URL and resolve DNS — reject private / link-local targets. */
export async function assertSafePublicHttpUrl(raw: string): Promise<string> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new Error("请输入完整的 http(s) 链接");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("只支持 http 或 https 链接");
  }
  if (url.username || url.password) {
    throw new Error("链接不能包含用户名或密码");
  }
  if (hostLooksPrivate(url.hostname)) {
    throw new Error("不允许访问内网或本机地址");
  }

  const host = url.hostname;
  if (isIP(host)) {
    if (ipIsPrivate(host)) throw new Error("不允许访问内网 IP");
  } else {
    let records: string[] = [];
    try {
      const result = await lookup(host, { all: true, verbatim: true });
      records = result.map((r) => r.address);
    } catch {
      throw new Error("无法解析该域名");
    }
    if (!records.length || records.some(ipIsPrivate)) {
      throw new Error("域名解析到内网地址，已拒绝");
    }
  }

  return url.toString();
}

/**
 * Fetch a public URL without automatic redirect following.
 * Each redirect target is re-validated (hostname + DNS).
 */
export async function safeFetchPublicUrl(
  rawUrl: string,
  init?: RequestInit & { maxRedirects?: number },
): Promise<Response> {
  const maxRedirects = init?.maxRedirects ?? 3;
  let current = await assertSafePublicHttpUrl(rawUrl);

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const { maxRedirects: _m, ...rest } = init ?? {};
    const response = await fetch(current, {
      ...rest,
      redirect: "manual",
      signal: rest.signal ?? AbortSignal.timeout(12000),
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new Error("重定向缺少 Location");
      const next = new URL(location, current).toString();
      current = await assertSafePublicHttpUrl(next);
      continue;
    }

    return response;
  }

  throw new Error("重定向次数过多");
}
