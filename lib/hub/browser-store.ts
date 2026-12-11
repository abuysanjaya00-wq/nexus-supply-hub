import { createSeedState } from "@/lib/hub/seed";
import { ensureProductPortfolioFields } from "@/lib/hub/portfolio";
import type { AuditLog, HubState } from "@/lib/hub/types";
import { newId } from "@/lib/hub/ids";

/** Formal Hub business store (browser). Unique source of truth for internal Hub UI. */
export const HUB_LOCAL_STORAGE_KEY = "chinasupply-hub-state-v1";

/** Preserved raw payload when primary key is corrupt — never auto-deleted by seed. */
export const HUB_CORRUPT_RAW_KEY = "chinasupply-hub-state-v1.__corrupt_raw";

/** Structured load error for UI recovery. */
export const HUB_LOAD_ERROR_KEY = "chinasupply-hub-state-v1.__load_error";

/** Stable SSR snapshot for useSyncExternalStore (must be referentially equal). */
export const HUB_SERVER_SNAPSHOT: HubState = createSeedState();

let memoryCache: HubState | null = null;
/** When true, memoryCache is ephemeral seed for rendering only — must not persist. */
let corruptRecoveryMode = false;

export type HubStorageHealth =
  | { status: "ok" }
  | { status: "empty_first_run" }
  | {
      status: "corrupt";
      reason: "parse_error" | "version_mismatch";
      rawPreserved: boolean;
      message: string;
    };

export type HubRecordCounts = {
  products: number;
  suppliers: number;
  inquiries: number;
  customers: number;
  audits: number;
};

export function countHubRecords(state: HubState): HubRecordCounts {
  return {
    products: state.products?.length ?? 0,
    suppliers: state.suppliers?.length ?? 0,
    inquiries: state.inquiries?.length ?? 0,
    customers: state.customers?.length ?? 0,
    audits: state.audit?.length ?? 0,
  };
}

/** Backfill fields added after v1 seeds so old localStorage still loads. */
export function normalizeHubState(state: HubState): HubState {
  const products = (state.products ?? []).map((p) => {
    const catalog_status =
      p.catalog_status ??
      (p.approved_for_partner_catalog
        ? p.status === "可上架" || p.status === "已核价" || p.status === "已自测"
          ? "已上架"
          : "已批准"
        : "未提交");
    return ensureProductPortfolioFields({
      ...p,
      image_ai_generated: Boolean(p.image_ai_generated),
      dev_type: p.dev_type ?? "ORIGINAL",
      catalog_status,
      subcategory: p.subcategory ?? "",
      specs: p.specs ?? "",
      weight_g: p.weight_g ?? null,
      packaging_dims: p.packaging_dims ?? "",
      moq: p.moq ?? null,
      lead_days: p.lead_days ?? null,
      shipping_methods: p.shipping_methods ?? "",
      highlights: p.highlights ?? "",
      description_en: p.description_en ?? "",
      etsy_use_cases: p.etsy_use_cases ?? "",
      etsy_listing_tips: p.etsy_listing_tips ?? "",
      gallery_urls: Array.isArray(p.gallery_urls) ? p.gallery_urls : [],
      video_url: p.video_url ?? "",
      image_source_note: p.image_source_note ?? "",
      public_teaser: Boolean(p.public_teaser),
      approved_for_partner_catalog:
        catalog_status === "已批准" ||
        catalog_status === "已上架" ||
        catalog_status === "已暂停",
    });
  });
  const customers = (state.customers ?? []).map((c) => ({
    ...c,
    country: c.country ?? "",
    catalog_link_viewed: c.catalog_link_viewed ?? "",
    survey_answers: c.survey_answers ?? "",
  }));

  return {
    ...state,
    evidences: Array.isArray(state.evidences) ? state.evidences : [],
    catalog_archives: Array.isArray(state.catalog_archives)
      ? state.catalog_archives
      : [],
    supply_products: Array.isArray(state.supply_products)
      ? state.supply_products
      : [],
    shop_templates: Array.isArray(state.shop_templates)
      ? state.shop_templates
      : [],
    portfolio_markets: Array.isArray(state.portfolio_markets)
      ? state.portfolio_markets
      : [],
    portfolio_stores: Array.isArray(state.portfolio_stores)
      ? state.portfolio_stores
      : [],
    portfolio_assignment_events: Array.isArray(
      state.portfolio_assignment_events,
    )
      ? state.portfolio_assignment_events
      : [],
    product_media_assets: Array.isArray(state.product_media_assets)
      ? state.product_media_assets
      : [],
    catalog_grants: Array.isArray(state.catalog_grants) ? state.catalog_grants : [],
    quote_requests: Array.isArray(state.quote_requests) ? state.quote_requests : [],
    asset_downloads: Array.isArray(state.asset_downloads)
      ? state.asset_downloads
      : [],
    customers,
    products,
    costs: (state.costs ?? []).map((c) => ({
      ...c,
      purchase_cost_history: c.purchase_cost_history ?? [],
    })),
  };
}

function writeLoadError(payload: {
  reason: "parse_error" | "version_mismatch";
  message: string;
  at: string;
}) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(HUB_LOAD_ERROR_KEY, JSON.stringify(payload));
}

function clearLoadError() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(HUB_LOAD_ERROR_KEY);
}

function preserveCorruptRaw(raw: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(HUB_CORRUPT_RAW_KEY, raw);
}

export function getHubStorageHealth(): HubStorageHealth {
  if (typeof window === "undefined") return { status: "ok" };
  const errRaw = window.localStorage.getItem(HUB_LOAD_ERROR_KEY);
  if (errRaw) {
    try {
      const err = JSON.parse(errRaw) as {
        reason: "parse_error" | "version_mismatch";
        message: string;
      };
      return {
        status: "corrupt",
        reason: err.reason,
        rawPreserved: Boolean(window.localStorage.getItem(HUB_CORRUPT_RAW_KEY)),
        message: err.message,
      };
    } catch {
      return {
        status: "corrupt",
        reason: "parse_error",
        rawPreserved: Boolean(window.localStorage.getItem(HUB_CORRUPT_RAW_KEY)),
        message: "localStorage 负载错误标记损坏",
      };
    }
  }
  if (corruptRecoveryMode) {
    return {
      status: "corrupt",
      reason: "parse_error",
      rawPreserved: Boolean(window.localStorage.getItem(HUB_CORRUPT_RAW_KEY)),
      message: "数据处于损坏恢复模式，禁止自动写入种子",
    };
  }
  const raw = window.localStorage.getItem(HUB_LOCAL_STORAGE_KEY);
  if (raw == null) return { status: "empty_first_run" };
  return { status: "ok" };
}

export function isHubStorageWritable(): boolean {
  if (typeof window === "undefined") return false;
  return getHubStorageHealth().status !== "corrupt";
}

/**
 * Load formal store. On corrupt/version mismatch: preserve raw, set error,
 * return null — NEVER overwrite primary key with seed.
 */
export function loadHubStateFromLocalStorage(): HubState | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(HUB_LOCAL_STORAGE_KEY);
  if (raw == null) {
    clearLoadError();
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as HubState;
    if (parsed?.version !== 1) {
      preserveCorruptRaw(raw);
      writeLoadError({
        reason: "version_mismatch",
        message: `版本不匹配（期望 version:1，实际 ${String((parsed as { version?: unknown })?.version)}）。已保留原始数据，未写入种子。`,
        at: new Date().toISOString(),
      });
      corruptRecoveryMode = true;
      return null;
    }
    clearLoadError();
    corruptRecoveryMode = false;
    return normalizeHubState(parsed);
  } catch {
    preserveCorruptRaw(raw);
    writeLoadError({
      reason: "parse_error",
      message:
        "JSON 解析失败。已将原始内容保存到损坏备份键，禁止自动写入种子。请导入有效 JSON 备份恢复。",
      at: new Date().toISOString(),
    });
    corruptRecoveryMode = true;
    return null;
  }
}

export function saveHubStateToLocalStorage(state: HubState) {
  if (typeof window === "undefined") return;
  if (corruptRecoveryMode || getHubStorageHealth().status === "corrupt") {
    throw new Error(
      "损坏恢复模式：禁止写入 localStorage。请先确认导入有效 JSON 备份。",
    );
  }
  memoryCache = state;
  window.localStorage.setItem(HUB_LOCAL_STORAGE_KEY, JSON.stringify(state));
  clearLoadError();
  window.localStorage.removeItem(HUB_CORRUPT_RAW_KEY);
  window.dispatchEvent(new Event("chinasupply-hub-updated"));
}

/**
 * Force-save after explicit restore confirmation (clears corrupt mode).
 */
export function forceSaveHubStateAfterRestore(state: HubState) {
  if (typeof window === "undefined") return;
  corruptRecoveryMode = false;
  clearLoadError();
  window.localStorage.removeItem(HUB_CORRUPT_RAW_KEY);
  memoryCache = state;
  window.localStorage.setItem(HUB_LOCAL_STORAGE_KEY, JSON.stringify(state));
  window.dispatchEvent(new Event("chinasupply-hub-updated"));
}

/** Cached snapshot — safe for useSyncExternalStore getSnapshot. */
export function getOrSeedHubState(): HubState {
  if (memoryCache) return memoryCache;
  const fromDisk = loadHubStateFromLocalStorage();
  if (fromDisk) {
    memoryCache = fromDisk;
    return memoryCache;
  }

  // Corrupt: ephemeral seed for UI only — do NOT persist.
  if (typeof window !== "undefined") {
    const health = getHubStorageHealth();
    if (health.status === "corrupt") {
      corruptRecoveryMode = true;
      memoryCache = normalizeHubState(createSeedState());
      return memoryCache;
    }
  }

  // First run (no key): allowed to seed once.
  memoryCache = normalizeHubState(createSeedState());
  if (typeof window !== "undefined") {
    window.localStorage.setItem(
      HUB_LOCAL_STORAGE_KEY,
      JSON.stringify(memoryCache),
    );
    clearLoadError();
  }
  return memoryCache;
}

export function updateLocalHubState(
  mutator: (state: HubState) => HubState | void,
  audit?: Omit<AuditLog, "id" | "at">,
): HubState {
  if (!isHubStorageWritable()) {
    throw new Error(
      "损坏恢复模式：禁止业务写入。请到「数据管理」导入 JSON 备份。",
    );
  }
  const draft = structuredClone(getOrSeedHubState());
  const maybeNext = mutator(draft);
  const next = maybeNext ?? draft;
  if (audit) {
    next.audit = [
      {
        id: newId("aud"),
        at: new Date().toISOString(),
        ...audit,
      },
      ...next.audit,
    ].slice(0, 200);
  }
  saveHubStateToLocalStorage(next);
  return next;
}

export function resetHubLocalStorage() {
  if (!isHubStorageWritable()) {
    throw new Error("损坏恢复模式：禁止重置。请先恢复有效备份。");
  }
  const seed = createSeedState();
  saveHubStateToLocalStorage(seed);
  return seed;
}

/** Best-effort safety backup JSON (live store or preserved corrupt raw). */
export function buildSafetyBackupJson(): {
  ok: true;
  json: string;
  source: "live" | "corrupt_raw";
  counts: HubRecordCounts | null;
} | {
  ok: false;
  error: string;
} {
  if (typeof window === "undefined") {
    return { ok: false, error: "仅浏览器环境可备份" };
  }
  const live = window.localStorage.getItem(HUB_LOCAL_STORAGE_KEY);
  if (live) {
    try {
      const parsed = JSON.parse(live) as HubState;
      if (parsed?.version === 1 && Array.isArray(parsed.products)) {
        const normalized = normalizeHubState(parsed);
        return {
          ok: true,
          json: JSON.stringify(normalized, null, 2),
          source: "live",
          counts: countHubRecords(normalized),
        };
      }
    } catch {
      /* fall through to corrupt raw */
    }
  }
  const corrupt = window.localStorage.getItem(HUB_CORRUPT_RAW_KEY);
  if (corrupt) {
    return {
      ok: true,
      json: corrupt,
      source: "corrupt_raw",
      counts: null,
    };
  }
  if (live) {
    return { ok: true, json: live, source: "corrupt_raw", counts: null };
  }
  // First-run empty: backup current in-memory seed if any
  if (memoryCache) {
    return {
      ok: true,
      json: JSON.stringify(memoryCache, null, 2),
      source: "live",
      counts: countHubRecords(memoryCache),
    };
  }
  return { ok: false, error: "没有可备份的数据" };
}
