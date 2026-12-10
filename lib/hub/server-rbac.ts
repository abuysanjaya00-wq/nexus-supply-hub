import {
  canViewCosts,
  canViewSupplierInternals,
  type PublicUser,
} from "@/lib/hub/auth";
import {
  defaultCatalogFields,
  grantAllowsProduct,
  toSellerDetail,
  toSellerCard,
} from "@/lib/hub/partner-catalog";
import type {
  CatalogPublishStatus,
  HubProduct,
  HubState,
} from "@/lib/hub/types";
import { readHubState, updateHubState } from "@/lib/hub/store";
import { normalizeHubState } from "@/lib/hub/browser-store";

export async function readNormalizedHubState(): Promise<HubState> {
  const raw = await readHubState();
  return normalizeHubState(raw);
}

/** Strip internals for PARTNER / unauthorized STAFF responses. */
export function sanitizeProductForUser(
  product: HubProduct,
  user: PublicUser,
): Record<string, unknown> {
  const p = defaultCatalogFields(product);
  const base: Record<string, unknown> = {
    id: p.id,
    sku: p.sku,
    name_cn: p.name_cn,
    name_en: p.name_en,
    category: p.category,
    subcategory: p.subcategory,
    craft_notes: p.craft_notes,
    status: p.status,
    image_url: p.image_url,
    image_ai_generated: p.image_ai_generated,
    materials: p.materials,
    customization: p.customization,
    packaging: p.packaging,
    approved_for_partner_catalog: p.approved_for_partner_catalog,
    verified_at: p.verified_at,
    created_at: p.created_at,
    updated_at: p.updated_at,
    dev_type: p.dev_type,
    catalog_status: p.catalog_status,
    specs: p.specs,
    weight_g: p.weight_g,
    packaging_dims: p.packaging_dims,
    moq: p.moq,
    lead_days: p.lead_days,
    shipping_methods: p.shipping_methods,
    highlights: p.highlights,
    description_en: p.description_en,
    etsy_use_cases: p.etsy_use_cases,
    etsy_listing_tips: p.etsy_listing_tips,
    gallery_urls: p.gallery_urls,
    video_url: p.video_url,
    image_source_note: p.image_source_note,
    public_teaser: p.public_teaser,
  };

  if (user.role === "ADMIN" || canViewSupplierInternals(user)) {
    base.supplier_ids = p.supplier_ids;
    base.source_1688_url = p.source_1688_url;
    base.purchase_link_internal = p.purchase_link_internal;
  }

  return base;
}

export function partnerListedOnly(state: HubState): HubProduct[] {
  return state.products
    .map(defaultCatalogFields)
    .filter((p) => p.catalog_status === "已上架");
}

export function listPartnerCatalogForUser(state: HubState, user: PublicUser) {
  const listed = partnerListedOnly(state);
  if (user.role === "ADMIN") {
    return listed.map((p) => toSellerCard(p, "full"));
  }
  if (user.role === "STAFF") {
    // Staff see listed partner cards without costs; full catalog ops stay on admin APIs
    return listed.map((p) => toSellerCard(p, "full"));
  }
  if (user.role === "PARTNER" && user.customer_id) {
    return listed
      .filter((p) => grantAllowsProduct(state, user.customer_id!, p))
      .map((p) => toSellerCard(p, "full"));
  }
  return [];
}

export function getPartnerProductForUser(
  state: HubState,
  user: PublicUser,
  productId: string,
) {
  const raw = state.products.find((p) => p.id === productId);
  if (!raw) return { ok: false as const, error: "Not found", status: 404 };
  const product = defaultCatalogFields(raw);

  if (user.role === "ADMIN") {
    return {
      ok: true as const,
      detail: toSellerDetail(product, { full: true, canDownload: true }),
      product: sanitizeProductForUser(product, user),
    };
  }

  if (product.catalog_status !== "已上架") {
    return { ok: false as const, error: "Product not listed", status: 404 };
  }

  if (user.role === "PARTNER") {
    if (!user.customer_id || !grantAllowsProduct(state, user.customer_id, product)) {
      return { ok: false as const, error: "Forbidden", status: 403 };
    }
    return {
      ok: true as const,
      detail: toSellerDetail(product, { full: true, canDownload: true }),
      product: sanitizeProductForUser(product, user),
    };
  }

  if (user.role === "STAFF") {
    return {
      ok: true as const,
      detail: toSellerDetail(product, { full: true, canDownload: false }),
      product: sanitizeProductForUser(product, user),
    };
  }

  return { ok: false as const, error: "Forbidden", status: 403 };
}

export function syncApprovedFlag(status: CatalogPublishStatus): boolean {
  return status === "已批准" || status === "已上架" || status === "已暂停";
}

export async function serverSetCatalogStatus(input: {
  actor: PublicUser;
  ids: string[];
  status: CatalogPublishStatus;
}) {
  if (input.actor.role !== "ADMIN") {
    return {
      ok: false as const,
      error: "Only ADMIN can change publish status",
      status: 403,
    };
  }
  const errors: string[] = [];
  let updated = 0;
  await updateHubState(
    (state) => {
      const normalized = normalizeHubState(state);
      state.products = normalized.products;
      state.catalog_grants = normalized.catalog_grants;
      state.quote_requests = normalized.quote_requests;
      state.asset_downloads = normalized.asset_downloads;
      state.evidences = normalized.evidences;
      for (const id of input.ids) {
        const product = state.products.find((p) => p.id === id);
        if (!product) {
          errors.push(`${id}: missing`);
          continue;
        }
        if (input.status === "已批准" || input.status === "已上架") {
          if (!product.verified_at) {
            errors.push(`${id}: not verified`);
            continue;
          }
          if (!["已核价", "已自测", "可上架"].includes(product.status)) {
            errors.push(`${id}: lifecycle not ready`);
            continue;
          }
        }
        if (input.status === "已上架") {
          const cur = product.catalog_status ?? "未提交";
          if (cur !== "已批准" && cur !== "已上架" && cur !== "已暂停") {
            errors.push(`${id}: approve before list`);
            continue;
          }
        }
        product.catalog_status = input.status;
        product.approved_for_partner_catalog = syncApprovedFlag(input.status);
        product.updated_at = new Date().toISOString();
        updated += 1;
      }
    },
    {
      actor: input.actor.email,
      action: "status_change",
      entity: "partner_catalog_batch",
      entity_id: input.ids.join(","),
      detail: `ADMIN set catalog_status → ${input.status} (updated ${updated})`,
    },
  );
  return { ok: true as const, updated, errors };
}

export function exportProductsCsvForUser(state: HubState, user: PublicUser) {
  const header = [
    "id",
    "sku",
    "name_cn",
    "name_en",
    "category",
    "status",
    "catalog_status",
    "image_url",
    "image_ai_generated",
  ];
  if (user.role === "ADMIN" || canViewSupplierInternals(user)) {
    header.push("source_1688_url", "purchase_link_internal");
  }
  if (canViewCosts(user)) {
    header.push("purchase_cost_cny");
  }
  const escape = (v: string | boolean | number | null | undefined) => {
    const s = String(v ?? "");
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const rows = state.products.map((p) => {
    const d = defaultCatalogFields(p);
    const cost = state.costs.find((c) => c.product_id === p.id);
    const cols: Array<string | boolean | number | null | undefined> = [
      d.id,
      d.sku,
      d.name_cn,
      d.name_en,
      d.category,
      d.status,
      d.catalog_status,
      d.image_url,
      Boolean(d.image_ai_generated),
    ];
    if (user.role === "ADMIN" || canViewSupplierInternals(user)) {
      cols.push(d.source_1688_url, d.purchase_link_internal);
    }
    if (canViewCosts(user)) {
      cols.push(cost?.purchase_cost_cny ?? "");
    }
    return cols.map(escape).join(",");
  });
  return [header.join(","), ...rows].join("\n");
}

export function exportPartnerSafeJson(state: HubState, user: PublicUser) {
  if (user.role === "ADMIN") {
    return {
      version: state.version,
      products: state.products.map((p) => sanitizeProductForUser(p, user)),
      costs: canViewCosts(user) ? state.costs : [],
      catalog_grants: state.catalog_grants,
      quote_requests: state.quote_requests,
      asset_downloads: state.asset_downloads,
    };
  }
  // Non-admin: never dump full store
  return {
    version: state.version,
    products: listPartnerCatalogForUser(state, user),
    notice: "Partner/staff export excludes internals and unlisted products",
  };
}
