/**
 * Partner catalog projections — strip internal fields before any seller-facing return.
 * Admin UI may use raw HubProduct; seller/public MUST use these helpers only.
 */
import type {
  CatalogPublishStatus,
  Customer,
  HubProduct,
  HubState,
  PartnerDevType,
  ProductCategoryTag,
} from "@/lib/hub/types";

export const PARTNER_DEV_TYPES: PartnerDevType[] = [
  "ORIGINAL",
  "STOCK",
  "MODIFIED",
  "BUNDLE",
];

export const CATALOG_PUBLISH_STATUSES: CatalogPublishStatus[] = [
  "未提交",
  "待审核",
  "已批准",
  "已上架",
  "已暂停",
  "已淘汰",
];

export type DemoAccessRole = "public" | "partner" | "admin";

export type SellerSession = {
  role: DemoAccessRole;
  /** Required when role === partner */
  customer_id: string | null;
};

/** Public / partner card — never includes costs or supplier internals. */
export type SellerProductCard = {
  id: string;
  sku: string;
  name_en: string;
  name_cn: string;
  category: ProductCategoryTag;
  subcategory: string;
  dev_type: PartnerDevType;
  catalog_status: CatalogPublishStatus;
  image_url: string;
  image_ai_generated: boolean;
  short_description: string;
  customization: string;
  highlights: string;
  access_level: "teaser" | "full";
};

export type SellerProductDetail = SellerProductCard & {
  gallery_urls: string[];
  video_url: string;
  materials: string | "Pending verification";
  craft_notes: string | "Pending verification";
  specs: string | "Pending verification";
  weight_g: number | null;
  packaging: string | "Pending verification";
  packaging_dims: string | "Pending verification";
  moq: number | null;
  lead_days: number | null;
  shipping_methods: string | "Pending verification";
  description_en: string | "Pending verification";
  etsy_use_cases: string | "Pending verification";
  etsy_listing_tips: string | "Pending verification";
  verified_at: string | null;
  image_source_note: string;
  can_download_assets: boolean;
  can_request_quote: boolean;
};

const INTERNAL_KEYS = [
  "purchase_link_internal",
  "source_1688_url",
  "supplier_ids",
] as const;

function pending<T extends string>(value: string | undefined | null, verified: boolean): T | "Pending verification" {
  const v = (value ?? "").trim();
  if (!verified || !v) return "Pending verification";
  return v as T;
}

export function defaultCatalogFields(product: HubProduct): HubProduct {
  const catalog_status =
    product.catalog_status ??
    (product.approved_for_partner_catalog
      ? product.status === "可上架" || product.status === "已核价" || product.status === "已自测"
        ? "已上架"
        : "已批准"
      : "未提交");
  return {
    ...product,
    image_ai_generated: Boolean(product.image_ai_generated),
    dev_type: product.dev_type ?? "ORIGINAL",
    catalog_status,
    subcategory: product.subcategory ?? "",
    specs: product.specs ?? "",
    weight_g: product.weight_g ?? null,
    packaging_dims: product.packaging_dims ?? "",
    moq: product.moq ?? null,
    lead_days: product.lead_days ?? null,
    shipping_methods: product.shipping_methods ?? "",
    highlights: product.highlights ?? "",
    description_en: product.description_en ?? "",
    etsy_use_cases: product.etsy_use_cases ?? "",
    etsy_listing_tips: product.etsy_listing_tips ?? "",
    gallery_urls: Array.isArray(product.gallery_urls) ? product.gallery_urls : [],
    video_url: product.video_url ?? "",
    image_source_note: product.image_source_note ?? "",
    public_teaser: Boolean(product.public_teaser),
    approved_for_partner_catalog:
      catalog_status === "已批准" ||
      catalog_status === "已上架" ||
      catalog_status === "已暂停",
  };
}

/** Assert object has no internal keys (runtime guard for seller payloads). */
export function assertPartnerSafePayload(payload: Record<string, unknown>) {
  for (const key of INTERNAL_KEYS) {
    if (key in payload && payload[key] != null && payload[key] !== "") {
      throw new Error(`Internal field leaked to seller payload: ${key}`);
    }
  }
  for (const forbidden of [
    "purchase_cost_cny",
    "domestic_shipping_cny",
    "international_shipping_usd",
    "china_supply_margin_pct",
  ]) {
    if (forbidden in payload) {
      throw new Error(`Cost field leaked to seller payload: ${forbidden}`);
    }
  }
}

export function toSellerCard(
  product: HubProduct,
  access: "teaser" | "full",
): SellerProductCard {
  const p = defaultCatalogFields(product);
  const card: SellerProductCard = {
    id: p.id,
    sku: p.sku,
    name_en: p.name_en || p.name_cn,
    name_cn: p.name_cn,
    category: p.category,
    subcategory: p.subcategory || "",
    dev_type: p.dev_type || "ORIGINAL",
    catalog_status: p.catalog_status || "未提交",
    image_url: p.image_url || "",
    image_ai_generated: Boolean(p.image_ai_generated),
    short_description:
      access === "full"
        ? (p.highlights || p.description_en || p.craft_notes || "").slice(0, 160)
        : (p.highlights || p.name_en || "Partner product preview").slice(0, 120),
    customization:
      access === "full"
        ? p.customization || "Pending verification"
        : p.customization
          ? "Customization available — request access for details"
          : "Pending verification",
    highlights: access === "full" ? p.highlights || "" : "",
    access_level: access,
  };
  assertPartnerSafePayload(card as unknown as Record<string, unknown>);
  return card;
}

export function toSellerDetail(
  product: HubProduct,
  opts: { full: boolean; canDownload: boolean },
): SellerProductDetail {
  const p = defaultCatalogFields(product);
  const verified = Boolean(p.verified_at);
  const full = opts.full;
  const detail: SellerProductDetail = {
    ...toSellerCard(p, full ? "full" : "teaser"),
    gallery_urls: full
      ? [p.image_url, ...(p.gallery_urls || [])].filter(Boolean)
      : p.image_url
        ? [p.image_url]
        : [],
    video_url: full ? p.video_url || "" : "",
    materials: full ? pending(p.materials, verified) : "Pending verification",
    craft_notes: full ? pending(p.craft_notes, verified) : "Pending verification",
    specs: full ? pending(p.specs, verified) : "Pending verification",
    weight_g: full && verified ? (p.weight_g ?? null) : null,
    packaging: full ? pending(p.packaging, verified) : "Pending verification",
    packaging_dims: full
      ? pending(p.packaging_dims, verified)
      : "Pending verification",
    moq: full && verified ? (p.moq ?? null) : null,
    lead_days: full && verified ? (p.lead_days ?? null) : null,
    shipping_methods: full
      ? pending(p.shipping_methods, verified)
      : "Pending verification",
    description_en: full
      ? pending(p.description_en || p.craft_notes, verified)
      : "Sign in as an approved partner to view the full listing brief.",
    etsy_use_cases: full
      ? pending(p.etsy_use_cases, verified)
      : "Pending verification",
    etsy_listing_tips: full
      ? pending(p.etsy_listing_tips, verified)
      : "Pending verification",
    verified_at: p.verified_at,
    image_source_note: full
      ? p.image_source_note ||
        (p.image_ai_generated ? "AI-generated — labeled" : "Pending verification")
      : p.image_ai_generated
        ? "AI-generated — labeled"
        : "",
    can_download_assets: full && opts.canDownload,
    can_request_quote: full && p.catalog_status === "已上架",
  };
  assertPartnerSafePayload(detail as unknown as Record<string, unknown>);
  return detail;
}

export function grantAllowsProduct(
  state: HubState,
  customerId: string,
  product: HubProduct,
  now = Date.now(),
): boolean {
  const grants = state.catalog_grants ?? [];
  return grants.some((g) => {
    if (g.revoked) return false;
    if (g.customer_id !== customerId) return false;
    if (g.expires_at && new Date(g.expires_at).getTime() < now) return false;
    if (g.product_ids.includes(product.id)) return true;
    if (g.category_tags.includes(product.category)) return true;
    return false;
  });
}

export function listSellerVisibleProducts(
  state: HubState,
  session: SellerSession,
): SellerProductCard[] {
  const listed = state.products
    .map(defaultCatalogFields)
    .filter((p) => p.catalog_status === "已上架");

  if (session.role === "admin") {
    return listed.map((p) => toSellerCard(p, "full"));
  }

  if (session.role === "partner" && session.customer_id) {
    return listed
      .filter((p) => grantAllowsProduct(state, session.customer_id!, p))
      .map((p) => toSellerCard(p, "full"));
  }

  // Public visitor: teaser only for products flagged public_teaser
  return listed
    .filter((p) => p.public_teaser)
    .map((p) => toSellerCard(p, "teaser"));
}

export function resolveSellerDetail(
  state: HubState,
  session: SellerSession,
  productId: string,
):
  | { ok: true; detail: SellerProductDetail }
  | { ok: false; error: string; teaser?: SellerProductDetail } {
  const raw = state.products.find((p) => p.id === productId);
  if (!raw) return { ok: false, error: "Product not found" };
  const product = defaultCatalogFields(raw);
  if (product.catalog_status !== "已上架" && session.role !== "admin") {
    return { ok: false, error: "Product is not listed for partners" };
  }

  if (session.role === "admin") {
    return {
      ok: true,
      detail: toSellerDetail(product, { full: true, canDownload: true }),
    };
  }

  if (session.role === "partner" && session.customer_id) {
    if (!grantAllowsProduct(state, session.customer_id, product)) {
      const teaser = toSellerDetail(product, {
        full: false,
        canDownload: false,
      });
      return {
        ok: false,
        error: "Not authorized for this product. Contact ChinaSupply for access.",
        teaser,
      };
    }
    return {
      ok: true,
      detail: toSellerDetail(product, { full: true, canDownload: true }),
    };
  }

  // public
  if (!product.public_teaser) {
    return { ok: false, error: "This product is not available for public preview." };
  }
  return {
    ok: true,
    detail: toSellerDetail(product, { full: false, canDownload: false }),
  };
}

export function findCustomer(state: HubState, customerId: string): Customer | undefined {
  return state.customers.find((c) => c.customer_id === customerId);
}
