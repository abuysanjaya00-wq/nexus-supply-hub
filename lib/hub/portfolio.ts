import type {
  ClassificationReviewStatus,
  HubProduct,
  HubState,
  MediaAssetStatus,
  MediaLicenseStatus,
  PortfolioMarket,
  PortfolioStore,
  ProductClassification,
  ProductMediaAsset,
  ProductSourceRaw,
} from "@/lib/hub/types";

export const DEFAULT_TARGET_LISTINGS = 100;

export const MEDIA_CATEGORIES = [
  "Original",
  "Real Product",
  "Main Image",
  "Detail",
  "Angle",
  "Size",
  "Lifestyle",
  "Personalization",
  "Packaging",
  "Bundle",
  "Process",
  "Video",
] as const;

export function emptyClassification(
  partial?: Partial<ProductClassification>,
): ProductClassification {
  return {
    l1: "",
    l2: "",
    l3: "",
    use_case: "",
    scene: "",
    audience: "",
    style: "",
    material: "",
    craft: "",
    personalized: "未核实",
    customizable: "未核实",
    bundle_fit: "未核实",
    logistics: "",
    confidence: "",
    rationale: "",
    pending_fields: ["材料", "工艺"],
    review_status: "未分类",
    engine: "manual",
    engine_version: "portfolio-framework-v0",
    analyzed_at: null,
    history: [],
    ...partial,
  };
}

export function emptySourceRaw(
  partial?: Partial<ProductSourceRaw>,
): ProductSourceRaw {
  return {
    title: "",
    offer_id: "",
    offer_url: "",
    image_url: "",
    price: "",
    dropship_price: "",
    sales: "",
    reviews: "",
    monthly_orders: "",
    monthly_dropship: "",
    ship_time: "",
    listed_at: "",
    source_category: "",
    tags: "",
    ...partial,
  };
}

export function ensureProductPortfolioFields(p: HubProduct): HubProduct {
  return {
    ...p,
    source_raw: p.source_raw ?? undefined,
    classification: p.classification
      ? {
          ...emptyClassification(),
          ...p.classification,
          history: Array.isArray(p.classification.history)
            ? p.classification.history
            : [],
          pending_fields: Array.isArray(p.classification.pending_fields)
            ? p.classification.pending_fields
            : [],
        }
      : undefined,
    assigned_store_id: p.assigned_store_id ?? null,
    assigned_section_id: p.assigned_section_id ?? null,
    assignment_status: p.assignment_status ?? "unassigned",
    proposed_store_ids: Array.isArray(p.proposed_store_ids)
      ? p.proposed_store_ids
      : [],
  };
}

/** Find formal assignee of a product (single store). */
export function getAssignedStoreId(product: HubProduct): string | null {
  if (product.assignment_status === "assigned" && product.assigned_store_id) {
    return product.assigned_store_id;
  }
  return null;
}

export function canAssignProduct(
  product: HubProduct,
  targetStoreId: string,
): { ok: true } | { ok: false; error: string } {
  const current = getAssignedStoreId(product);
  if (!current) return { ok: true };
  if (current === targetStoreId) {
    return { ok: false, error: "产品已归属该店铺，无需重复分配" };
  }
  return {
    ok: false,
    error: `产品已正式归属店铺 ${current}，禁止分配给另一家店铺。请先执行转移。`,
  };
}

export function storeAssignedCount(
  products: HubProduct[],
  storeId: string,
): number {
  return products.filter((p) => getAssignedStoreId(p) === storeId).length;
}

export function storeGap(store: PortfolioStore, assigned: number): number {
  return Math.max(0, (store.target_listings || DEFAULT_TARGET_LISTINGS) - assigned);
}

export function isResellerEligibleAsset(asset: ProductMediaAsset): boolean {
  if (asset.license_status !== "已授权") return false;
  if (!asset.allow_reseller) return false;
  if (asset.review_status !== "已通过") return false;
  if (asset.status !== "可提供给合作卖家") return false;
  if (!asset.is_real_photo && asset.category !== "Lifestyle") {
    // Lifestyle may be AI-assisted but still must be authorized; real photo required separately for packs
  }
  return true;
}

export type SellerPackCheck = {
  tier: "基础包" | "标准包" | "完整包" | "不可导出";
  ok: boolean;
  missing: string[];
  eligible_asset_ids: string[];
};

export function evaluateSellerPack(
  product: HubProduct,
  assets: ProductMediaAsset[],
): SellerPackCheck {
  const forProduct = assets.filter((a) => a.product_id === product.id);
  const eligible = forProduct.filter(isResellerEligibleAsset);
  const missing: string[] = [];

  if (eligible.length === 0) missing.push("无已授权且允许转交卖家的素材");
  const hasReal = eligible.some((a) => a.is_real_photo);
  if (!hasReal) missing.push("缺少已授权真实产品实拍");
  const hasMain = eligible.some((a) => a.category === "Main Image");
  if (!hasMain) missing.push("缺少主图（Main Image）");
  const hasSize =
    eligible.some((a) => a.category === "Size") ||
    Boolean(product.specs || product.packaging_dims);
  if (!hasSize) missing.push("缺少尺寸说明图或规格字段");

  const materialPending =
    product.classification?.pending_fields?.includes("材料") ||
    product.classification?.material === "" ||
    product.classification?.personalized === "未核实";
  // materials unverified is a warning for full pack
  if (
    product.classification?.review_status !== "已确认" &&
    product.classification?.material === ""
  ) {
    missing.push("材料/工艺分类未确认（待核实）");
  }

  const blocked = forProduct.some(
    (a) =>
      a.license_status === "未授权" ||
      a.license_status === "未核实" ||
      (!a.allow_reseller && a.status === "可提供给合作卖家"),
  );
  if (forProduct.some((a) => a.status === "可提供给合作卖家" && a.license_status !== "已授权")) {
    missing.push("存在未授权却标为可提供给卖家的素材（规则冲突）");
  }

  const eligible_ids = eligible.map((a) => a.asset_id);
  if (missing.some((m) => m.includes("无已授权") || m.includes("真实产品") || m.includes("主图"))) {
    return {
      tier: "不可导出",
      ok: false,
      missing,
      eligible_asset_ids: eligible_ids,
    };
  }

  const hasAngles = eligible.some((a) => a.category === "Angle");
  const hasDetail = eligible.some((a) => a.category === "Detail");
  const hasPersonalization = eligible.some(
    (a) => a.category === "Personalization",
  );
  const hasLifestyle = eligible.some((a) => a.category === "Lifestyle");
  const hasPackaging = eligible.some((a) => a.category === "Packaging");
  const hasVideo = eligible.some((a) => a.category === "Video");

  if (hasLifestyle && hasPackaging && hasVideo && hasAngles && hasDetail) {
    if (materialPending) {
      missing.push("完整包建议先确认材料/工艺");
    }
    return {
      tier: "完整包",
      ok: missing.filter((m) => !m.includes("建议")).length === 0,
      missing,
      eligible_asset_ids: eligible_ids,
    };
  }

  if (hasAngles && hasDetail && hasSize && (hasPersonalization || hasSize)) {
    return {
      tier: "标准包",
      ok: true,
      missing,
      eligible_asset_ids: eligible_ids,
    };
  }

  return {
    tier: "基础包",
    ok: true,
    missing,
    eligible_asset_ids: eligible_ids,
  };
}

/** Enforce: reseller-ready assets must be authorized. */
export function normalizeMediaStatus(
  license: MediaLicenseStatus,
  desired: MediaAssetStatus,
  allowReseller: boolean,
): MediaAssetStatus {
  if (desired === "可提供给合作卖家") {
    if (license !== "已授权" || !allowReseller) return "待授权";
  }
  if (license === "未授权" || license === "已过期") return "不可使用";
  return desired;
}

export type PortfolioOverviewStats = {
  product_total: number;
  classified: number;
  pending_review: number;
  market_candidates: number;
  stores: number;
  assigned: number;
  unassigned: number;
  media_complete: number;
  media_pending_license: number;
  media_missing: number;
};

export function computePortfolioOverview(state: HubState): PortfolioOverviewStats {
  const products = state.products ?? [];
  const assets = state.product_media_assets ?? [];
  const byProduct = new Map<string, ProductMediaAsset[]>();
  for (const a of assets) {
    const list = byProduct.get(a.product_id) ?? [];
    list.push(a);
    byProduct.set(a.product_id, list);
  }

  let classified = 0;
  let pending_review = 0;
  let assigned = 0;
  let media_complete = 0;
  let media_pending_license = 0;
  let media_missing = 0;

  for (const p of products) {
    const st = p.classification?.review_status;
    if (st === "已确认") classified += 1;
    if (st === "待审核" || st === "待分析") pending_review += 1;
    if (getAssignedStoreId(p)) assigned += 1;

    const list = byProduct.get(p.id) ?? [];
    if (list.length === 0) media_missing += 1;
    else if (list.some((a) => a.license_status === "未核实" || a.license_status === "待供应商确认")) {
      media_pending_license += 1;
    }
    const pack = evaluateSellerPack(p, list);
    if (pack.ok && (pack.tier === "标准包" || pack.tier === "完整包" || pack.tier === "基础包")) {
      if (pack.missing.filter((m) => m.includes("缺少")).length === 0) {
        media_complete += 1;
      }
    }
  }

  return {
    product_total: products.length,
    classified,
    pending_review,
    market_candidates: (state.portfolio_markets ?? []).filter(
      (m) => m.review_status !== "已暂停",
    ).length,
    stores: (state.portfolio_stores ?? []).length,
    assigned,
    unassigned: products.length - assigned,
    media_complete,
    media_pending_license,
    media_missing,
  };
}

export function marketStats(market: PortfolioMarket, state: HubState) {
  const set = new Set(market.product_ids);
  const products = (state.products ?? []).filter((p) => set.has(p.id));
  const reviewed = products.filter(
    (p) => p.classification?.review_status === "已确认",
  ).length;
  const suppliers = new Set(
    products.flatMap((p) => p.supplier_ids || []),
  ).size;
  const assets = (state.product_media_assets ?? []).filter((a) =>
    set.has(a.product_id),
  );
  const withMedia = new Set(assets.map((a) => a.product_id)).size;
  return {
    product_count: products.length,
    reviewed_count: reviewed,
    quality_count: products.filter(
      (p) =>
        p.classification?.review_status === "已确认" &&
        (p.classification.confidence === "high" ||
          p.classification.confidence === "medium"),
    ).length,
    plannable_listings: products.length,
    supplier_count: suppliers,
    media_coverage:
      products.length === 0
        ? 0
        : Math.round((withMedia / products.length) * 100),
  };
}

export function classifyReviewLabel(
  status: ClassificationReviewStatus | undefined,
): string {
  return status || "未分类";
}
