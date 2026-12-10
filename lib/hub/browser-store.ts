import { createSeedState } from "@/lib/hub/seed";
import type { AuditLog, HubState } from "@/lib/hub/types";
import { newId } from "@/lib/hub/ids";

/** Same idea as listing-draft: persist in the visitor's browser. */
export const HUB_LOCAL_STORAGE_KEY = "chinasupply-hub-state-v1";

/** Stable SSR snapshot for useSyncExternalStore (must be referentially equal). */
export const HUB_SERVER_SNAPSHOT: HubState = createSeedState();

let memoryCache: HubState | null = null;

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
    return {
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
    };
  });
  return {
    ...state,
    evidences: Array.isArray(state.evidences) ? state.evidences : [],
    catalog_grants: Array.isArray(state.catalog_grants) ? state.catalog_grants : [],
    quote_requests: Array.isArray(state.quote_requests) ? state.quote_requests : [],
    asset_downloads: Array.isArray(state.asset_downloads)
      ? state.asset_downloads
      : [],
    products,
    costs: (state.costs ?? []).map((c) => ({
      ...c,
      purchase_cost_history: c.purchase_cost_history ?? [],
    })),
  };
}

export function loadHubStateFromLocalStorage(): HubState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(HUB_LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as HubState;
    if (parsed?.version !== 1) return null;
    return normalizeHubState(parsed);
  } catch {
    return null;
  }
}

export function saveHubStateToLocalStorage(state: HubState) {
  if (typeof window === "undefined") return;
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
  memoryCache = normalizeHubState(createSeedState());
  if (typeof window !== "undefined") {
    window.localStorage.setItem(
      HUB_LOCAL_STORAGE_KEY,
      JSON.stringify(memoryCache),
    );
  }
  return memoryCache;
}

export function updateLocalHubState(
  mutator: (state: HubState) => HubState | void,
  audit?: Omit<AuditLog, "id" | "at">,
): HubState {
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
  const seed = createSeedState();
  saveHubStateToLocalStorage(seed);
  return seed;
}
