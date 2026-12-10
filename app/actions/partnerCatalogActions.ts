"use client";

/**
 * Partner catalog actions — seller payloads go through projection helpers only.
 * Demo access roles are local-only (not secure multi-user auth).
 */
import {
  getOrSeedHubState,
  updateLocalHubState,
} from "@/lib/hub/browser-store";
import { newId } from "@/lib/hub/ids";
import {
  listSellerVisibleProducts,
  resolveSellerDetail,
  type SellerSession,
} from "@/lib/hub/partner-catalog";
import type {
  AssetDownloadRecord,
  CatalogGrant,
  CatalogPublishStatus,
  HubProduct,
  PartnerDevType,
  ProductCategoryTag,
  QuoteRequest,
  QuoteRequestStatus,
} from "@/lib/hub/types";

export const SELLER_SESSION_KEY = "chinasupply-seller-session-v1";

export function readSellerSession(): SellerSession {
  if (typeof window === "undefined") {
    return { role: "public", customer_id: null };
  }
  try {
    const raw = window.localStorage.getItem(SELLER_SESSION_KEY);
    if (!raw) return { role: "public", customer_id: null };
    const parsed = JSON.parse(raw) as SellerSession;
    if (parsed.role === "partner" && !parsed.customer_id) {
      return { role: "public", customer_id: null };
    }
    return {
      role: parsed.role === "admin" || parsed.role === "partner" ? parsed.role : "public",
      customer_id: parsed.customer_id ?? null,
    };
  } catch {
    return { role: "public", customer_id: null };
  }
}

export function writeSellerSession(session: SellerSession) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SELLER_SESSION_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event("chinasupply-seller-session"));
}

function syncApprovedFlag(status: CatalogPublishStatus): boolean {
  return status === "已批准" || status === "已上架" || status === "已暂停";
}

function canSubmitOrApprove(product: HubProduct): { ok: boolean; error?: string } {
  if (!product.name_en.trim() && !product.name_cn.trim()) {
    return { ok: false, error: "缺少产品名称" };
  }
  if (!product.verified_at) {
    return { ok: false, error: "产品尚未核实，不能批准进入合作目录" };
  }
  const okLifecycle = ["已核价", "已自测", "可上架"].includes(product.status);
  if (!okLifecycle) {
    return {
      ok: false,
      error: "生命周期需为已核价/已自测/可上架后才能批准或上架",
    };
  }
  return { ok: true };
}

export async function updatePartnerCatalogProductAction(
  input: Partial<HubProduct> & { id: string },
) {
  updateLocalHubState(
    (state) => {
      const product = state.products.find((p) => p.id === input.id);
      if (!product) throw new Error("产品不存在");
      const nextStatus = input.catalog_status ?? product.catalog_status ?? "未提交";
      Object.assign(product, {
        ...input,
        id: product.id,
        catalog_status: nextStatus,
        approved_for_partner_catalog: syncApprovedFlag(nextStatus),
        updated_at: new Date().toISOString(),
      });
    },
    {
      actor: "供应链运营",
      action: "update",
      entity: "partner_catalog_product",
      entity_id: input.id,
      detail: "更新合作目录展示资料",
    },
  );
  return { ok: true as const };
}

export async function setCatalogPublishStatusAction(input: {
  ids: string[];
  status: CatalogPublishStatus;
}) {
  const errors: string[] = [];
  let updated = 0;
  updateLocalHubState(
    (state) => {
      for (const id of input.ids) {
        const product = state.products.find((p) => p.id === id);
        if (!product) {
          errors.push(`${id}: 不存在`);
          continue;
        }
        if (input.status === "已批准" || input.status === "已上架") {
          const gate = canSubmitOrApprove(product);
          if (!gate.ok) {
            errors.push(`${id}: ${gate.error}`);
            continue;
          }
        }
        if (input.status === "已上架") {
          const cur = product.catalog_status ?? "未提交";
          if (cur !== "已批准" && cur !== "已上架" && cur !== "已暂停") {
            errors.push(`${id}: 须先批准再上架（当前 ${cur}）`);
            continue;
          }
        }
        if (input.status === "待审核" && (product.catalog_status ?? "未提交") === "未提交") {
          // allow submit
        }
        product.catalog_status = input.status;
        product.approved_for_partner_catalog = syncApprovedFlag(input.status);
        product.updated_at = new Date().toISOString();
        updated += 1;
      }
    },
    {
      actor: "供应链运营",
      action: "status_change",
      entity: "partner_catalog_batch",
      entity_id: input.ids.join(","),
      detail: `批量设置合作目录状态 → ${input.status}（成功 ${updated}）`,
    },
  );
  return { ok: true as const, updated, errors };
}

export async function upsertCatalogGrantAction(
  input: Partial<CatalogGrant> & { customer_id: string },
) {
  let id = input.id || "";
  updateLocalHubState(
    (state) => {
      const now = new Date().toISOString();
      if (input.id) {
        const row = state.catalog_grants.find((g) => g.id === input.id);
        if (!row) throw new Error("授权不存在");
        Object.assign(row, {
          ...input,
          updated_at: now,
        });
        id = row.id;
      } else {
        id = newId("grant");
        state.catalog_grants.unshift({
          id,
          customer_id: input.customer_id,
          product_ids: input.product_ids ?? [],
          category_tags: input.category_tags ?? [],
          expires_at: input.expires_at ?? null,
          revoked: Boolean(input.revoked),
          notes: input.notes ?? "",
          created_at: now,
          updated_at: now,
        });
      }
    },
    {
      actor: "供应链运营",
      action: input.id ? "update" : "create",
      entity: "catalog_grant",
      entity_id: id,
      detail: `合作目录授权 → 客户 ${input.customer_id}`,
    },
  );
  return { ok: true as const, id };
}

export async function revokeCatalogGrantAction(id: string) {
  updateLocalHubState(
    (state) => {
      const row = state.catalog_grants.find((g) => g.id === id);
      if (!row) throw new Error("授权不存在");
      row.revoked = true;
      row.updated_at = new Date().toISOString();
    },
    {
      actor: "供应链运营",
      action: "status_change",
      entity: "catalog_grant",
      entity_id: id,
      detail: "取消合作目录授权",
    },
  );
  return { ok: true as const };
}

export async function submitQuoteRequestAction(input: {
  product_id: string;
  customer_id: string | null;
  contact: string;
  qty: number;
  customization: string;
  market: string;
  notes: string;
}) {
  const contact = input.contact.trim();
  if (!contact) return { ok: false as const, error: "Contact is required" };
  if (!input.qty || input.qty < 1) {
    return { ok: false as const, error: "Quantity must be at least 1" };
  }
  const state = getOrSeedHubState();
  const product = state.products.find((p) => p.id === input.product_id);
  if (!product || product.catalog_status !== "已上架") {
    return { ok: false as const, error: "Product is not available for quotes" };
  }
  let id = "";
  updateLocalHubState(
    (s) => {
      id = newId("qr");
      const now = new Date().toISOString();
      const row: QuoteRequest = {
        id,
        product_id: input.product_id,
        customer_id: input.customer_id,
        contact,
        qty: input.qty,
        customization: input.customization.trim(),
        market: input.market.trim(),
        notes: input.notes.trim(),
        status: "待处理",
        created_at: now,
        updated_at: now,
      };
      s.quote_requests.unshift(row);
    },
    {
      actor: input.customer_id || contact,
      action: "create",
      entity: "quote_request",
      entity_id: id,
      detail: `Seller quote request for ${input.product_id} qty=${input.qty}`,
    },
  );
  return { ok: true as const, id };
}

export async function updateQuoteRequestStatusAction(input: {
  id: string;
  status: QuoteRequestStatus;
}) {
  updateLocalHubState(
    (state) => {
      const row = state.quote_requests.find((q) => q.id === input.id);
      if (!row) throw new Error("申请不存在");
      row.status = input.status;
      row.updated_at = new Date().toISOString();
    },
    {
      actor: "供应链运营",
      action: "status_change",
      entity: "quote_request",
      entity_id: input.id,
      detail: `报价申请 → ${input.status}`,
    },
  );
  return { ok: true as const };
}

export function getSellerCatalogAction(session?: SellerSession) {
  const state = getOrSeedHubState();
  const sess = session ?? readSellerSession();
  return {
    session: sess,
    demo_notice:
      "Local demo access only — not secure multi-user authentication. Roles are switched in this browser.",
    products: listSellerVisibleProducts(state, sess),
  };
}

export function getSellerProductDetailAction(
  productId: string,
  session?: SellerSession,
) {
  const state = getOrSeedHubState();
  const sess = session ?? readSellerSession();
  return {
    session: sess,
    demo_notice:
      "Local demo access only — not secure multi-user authentication.",
    result: resolveSellerDetail(state, sess, productId),
  };
}

export function buildSellerAssetPackAction(input: {
  product_id: string;
  file_type: AssetDownloadRecord["file_type"];
  customer_id: string | null;
}) {
  const session = readSellerSession();
  const state = getOrSeedHubState();
  const resolved = resolveSellerDetail(state, session, input.product_id);
  if (!resolved.ok || !resolved.detail.can_download_assets) {
    return {
      ok: false as const,
      error: resolved.ok
        ? "Not authorized to download assets"
        : resolved.error,
    };
  }
  if (!input.customer_id && session.role !== "admin") {
    return { ok: false as const, error: "Partner customer required for download log" };
  }
  const customerId =
    input.customer_id || session.customer_id || "ADMIN-LOCAL";
  let downloadId = "";
  updateLocalHubState(
    (s) => {
      downloadId = newId("dl");
      s.asset_downloads.unshift({
        id: downloadId,
        customer_id: customerId,
        product_id: input.product_id,
        file_type: input.file_type,
        at: new Date().toISOString(),
      });
    },
    {
      actor: customerId,
      action: "create",
      entity: "asset_download",
      entity_id: downloadId,
      detail: `Download ${input.file_type} for ${input.product_id}`,
    },
  );

  const d = resolved.detail;
  const pack = {
    product_id: d.id,
    sku: d.sku,
    name_en: d.name_en,
    file_type: input.file_type,
    generated_at: new Date().toISOString(),
    notice: "Partner asset pack — no purchase costs or supplier contacts included.",
    content:
      input.file_type === "images"
        ? { gallery_urls: d.gallery_urls, image_ai_generated: d.image_ai_generated }
        : input.file_type === "description"
          ? { description_en: d.description_en, highlights: d.highlights }
          : input.file_type === "specs"
            ? {
                specs: d.specs,
                materials: d.materials,
                packaging: d.packaging,
                packaging_dims: d.packaging_dims,
                weight_g: d.weight_g,
                moq: d.moq,
                lead_days: d.lead_days,
              }
            : {
                title: d.name_en,
                description_en: d.description_en,
                tags_hint: d.etsy_use_cases,
                listing_tips: d.etsy_listing_tips,
                customization: d.customization,
              },
  };
  return { ok: true as const, download_id: downloadId, pack };
}

export type PartnerCatalogFilters = {
  q?: string;
  category?: ProductCategoryTag | "全部";
  dev_type?: PartnerDevType | "全部";
  catalog_status?: CatalogPublishStatus | "全部";
  lifecycle?: string;
};
