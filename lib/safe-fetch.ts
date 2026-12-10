import http from "node:http";
import https from "node:https";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import type { IncomingMessage } from "node:http";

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

async function resolvePublicIps(hostname: string): Promise<string[]> {
  if (isIP(hostname)) {
    if (ipIsPrivate(hostname)) throw new Error("不允许访问内网 IP");
    return [hostname];
  }

  let records: string[] = [];
  try {
    const result = await lookup(hostname, { all: true, verbatim: true });
    records = result.map((r) => r.address);
  } catch {
    throw new Error("无法解析该域名");
  }

  if (!records.length || records.some(ipIsPrivate)) {
    throw new Error("域名解析到内网地址，已拒绝");
  }
  return records;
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

  await resolvePublicIps(url.hostname);
  return url.toString();
}

function incomingToWebResponse(res: IncomingMessage): Promise<Response> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    res.on("data", (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    res.on("error", reject);
    res.on("end", () => {
      const body = Buffer.concat(chunks);
      const headers = new Headers();
      for (const [key, value] of Object.entries(res.headers)) {
        if (value === undefined) continue;
        if (Array.isArray(value)) {
          for (const item of value) headers.append(key, item);
        } else {
          headers.set(key, value);
        }
      }
      resolve(
        new Response(body, {
          status: res.statusCode ?? 500,
          statusText: res.statusMessage,
          headers,
        }),
      );
    });
  });
}

/**
 * Fetch using a DNS answer pinned at connect time so a rebinding race cannot
 * redirect the TCP connection to a private address after validation.
 */
async function fetchPinned(
  rawUrl: string,
  init?: RequestInit,
): Promise<Response> {
  const url = new URL(rawUrl);
  const ips = await resolvePublicIps(url.hostname);
  const pinnedIp = ips[0];
  const family = pinnedIp.includes(":") ? 6 : 4;
  const lib = url.protocol === "https:" ? https : http;

  const headerBag: Record<string, string> = {
    Host: url.host,
  };
  const incoming = init?.headers;
  if (incoming) {
    const normalized =
      incoming instanceof Headers
        ? Object.fromEntries(incoming.entries())
        : Array.isArray(incoming)
          ? Object.fromEntries(incoming)
          : incoming;
    for (const [key, value] of Object.entries(normalized)) {
      if (typeof value === "string" && key.toLowerCase() !== "host") {
        headerBag[key] = value;
      }
    }
  }

  const timeoutMs = 12_000;
  const signal = init?.signal;

  return new Promise<Response>((resolve, reject) => {
    const req = lib.request(
      {
        protocol: url.protocol,
        hostname: pinnedIp,
        servername: url.hostname,
        port: url.port || (url.protocol === "https:" ? 443 : 80),
        path: `${url.pathname}${url.search}`,
        method: init?.method || "GET",
        headers: headerBag,
        lookup: (_hostname, _options, callback) => {
          callback(null, pinnedIp, family);
        },
      },
      (res) => {
        incomingToWebResponse(res).then(resolve, reject);
      },
    );

    const onAbort = () => {
      req.destroy(new Error("请求已取消"));
    };
    if (signal) {
      if (signal.aborted) {
        onAbort();
        reject(new Error("请求已取消"));
        return;
      }
      signal.addEventListener("abort", onAbort, { once: true });
    }

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error("请求超时"));
    });
    req.on("error", reject);

    if (init?.body) {
      if (typeof init.body === "string" || Buffer.isBuffer(init.body)) {
        req.write(init.body);
      } else {
        reject(new Error("不支持的请求体类型"));
        req.destroy();
        return;
      }
    }
    req.end();
  });
}

/**
 * Fetch a public URL without automatic redirect following.
 * Each redirect target is re-validated (hostname + DNS) and connected via a
 * pinned public IP to block DNS rebinding.
 */
export async function safeFetchPublicUrl(
  rawUrl: string,
  init?: RequestInit & { maxRedirects?: number },
): Promise<Response> {
  const maxRedirects = init?.maxRedirects ?? 3;
  let current = await assertSafePublicHttpUrl(rawUrl);

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const { maxRedirects: _m, ...rest } = init ?? {};
    const response = await fetchPinned(current, {
      ...rest,
      redirect: undefined,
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
