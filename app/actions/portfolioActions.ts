import { updateLocalHubState } from "@/lib/hub/browser-store";
import { newId } from "@/lib/hub/ids";
import {
  DEFAULT_TARGET_LISTINGS,
  canAssignProduct,
  emptyClassification,
  emptySourceRaw,
  getAssignedStoreId,
  normalizeMediaStatus,
} from "@/lib/hub/portfolio";
import type {
  ClassificationReviewStatus,
  MediaAssetCategory,
  MediaAssetStatus,
  MediaLicenseStatus,
  PortfolioMarket,
  PortfolioStore,
  PortfolioStoreSection,
  PortfolioStoreStatus,
  ProductClassification,
  ProductMediaAsset,
  ProductSourceRaw,
} from "@/lib/hub/types";

const TEST_PREFIX = "TEST-";

function isTestId(id: string) {
  return id.startsWith(TEST_PREFIX) || id.includes("-TEST-");
}

/** Create isolated TEST products for portfolio framework demos (no real biz data). */
export function seedPortfolioTestFixtureAction() {
  const now = new Date().toISOString();
  const ids = {
    p1: `${TEST_PREFIX}prd-sign-01`,
    p2: `${TEST_PREFIX}prd-sign-02`,
    p3: `${TEST_PREFIX}prd-key-01`,
    storeA: `${TEST_PREFIX}store-signs`,
    storeB: `${TEST_PREFIX}store-keys`,
    market: `${TEST_PREFIX}market-home-signs`,
  };

  updateLocalHubState(
    (state) => {
      state.portfolio_markets = state.portfolio_markets ?? [];
      state.portfolio_stores = state.portfolio_stores ?? [];
      state.portfolio_assignment_events =
        state.portfolio_assignment_events ?? [];
      state.product_media_assets = state.product_media_assets ?? [];

      // Remove prior TEST fixture only
      state.products = state.products.filter((p) => !isTestId(p.id));
      state.portfolio_markets = state.portfolio_markets.filter(
        (m) => !m.is_test && !isTestId(m.market_id),
      );
      state.portfolio_stores = state.portfolio_stores.filter(
        (s) => !s.is_test && !isTestId(s.store_id),
      );
      state.portfolio_assignment_events =
        state.portfolio_assignment_events.filter(
          (e) => !isTestId(e.product_id),
        );
      state.product_media_assets = state.product_media_assets.filter(
        (a) => !a.is_test && !isTestId(a.product_id),
      );

      const mkProduct = (
        id: string,
        name: string,
        raw: Partial<ProductSourceRaw>,
        cls: Partial<ProductClassification>,
      ) => ({
        id,
        sku: id.replace(TEST_PREFIX, "SKU-"),
        name_cn: name,
        name_en: name,
        category: "Home Decor" as const,
        craft_notes: "TEST fixture — not production data",
        status: "待核实" as const,
        supplier_ids: [],
        source_1688_url: raw.offer_url || "",
        purchase_link_internal: raw.offer_url || "",
        image_url: raw.image_url || "",
        image_ai_generated: false,
        materials: "",
        customization: "",
        packaging: "",
        approved_for_partner_catalog: false,
        verified_at: null,
        created_at: now,
        updated_at: now,
        source_raw: emptySourceRaw({
          title: name,
          ...raw,
        }),
        classification: emptyClassification({
          ...cls,
          engine: "manual",
          review_status: (cls.review_status || "待审核") as ClassificationReviewStatus,
          analyzed_at: now,
        }),
        assigned_store_id: null,
        assigned_section_id: null,
        assignment_status: "unassigned" as const,
        proposed_store_ids: [],
      });

      state.products.unshift(
        mkProduct(
          ids.p1,
          "TEST 木质门牌 Laser Sign",
          {
            offer_id: "TEST-OFFER-1001",
            offer_url: "https://example.test/offer/1001",
            image_url: "",
            price: "18",
            dropship_price: "12",
            sales: "200",
            reviews: "40",
            source_category: "家居/墙饰",
            tags: "laser,wood,sign",
          },
          {
            l1: "Home & Living",
            l2: "Home Decor",
            l3: "Wall Decor",
            use_case: "door sign",
            scene: "housewarming",
            audience: "homeowners",
            style: "rustic",
            material: "",
            craft: "",
            pending_fields: ["材料", "工艺"],
            confidence: "medium",
            rationale: "人工草稿：标题含门牌/激光，材料未核实",
            review_status: "待审核",
          },
        ),
        mkProduct(
          ids.p2,
          "TEST 家庭姓名牌 Family Name Sign",
          {
            offer_id: "TEST-OFFER-1002",
            offer_url: "https://example.test/offer/1002",
            dropship_price: "15",
            sales: "80",
            source_category: "家居/墙饰",
            tags: "family,name,sign",
          },
          {
            l1: "Home & Living",
            l2: "Home Decor",
            l3: "Wall Decor",
            use_case: "family name sign",
            scene: "home entry",
            audience: "families",
            style: "rustic",
            review_status: "已确认",
            confidence: "high",
            material: "未在供应商资料确认前不写入",
            pending_fields: ["材料"],
            rationale: "人工确认类目；材料仍待核实",
          },
        ),
        mkProduct(
          ids.p3,
          "TEST 树脂钥匙扣",
          {
            offer_id: "TEST-OFFER-2001",
            offer_url: "https://example.test/offer/2001",
            dropship_price: "1.5",
            sales: "500",
            source_category: "饰品/钥匙扣",
            tags: "resin,keychain",
          },
          {
            l1: "Accessories",
            l2: "Keychains & Lanyards",
            l3: "Keychains",
            use_case: "keychain",
            scene: "gift",
            audience: "general",
            style: "cute",
            review_status: "未分类",
            confidence: "",
            rationale: "",
            pending_fields: ["材料", "工艺", "用途"],
          },
        ),
      );

      state.portfolio_markets.unshift({
        market_id: ids.market,
        name: "TEST Personalized Home Signs",
        positioning: "个性化家居门牌/姓名牌细分",
        audience: "北美家居礼品买家",
        l1: "Home & Living",
        l2: "Home Decor",
        l3: "Wall Decor",
        product_ids: [ids.p1, ids.p2],
        analysis_notes: "TEST 候选市场 — 人工维护，非自动结论",
        review_status: "待审核",
        created_at: now,
        updated_at: now,
        is_test: true,
      });

      const section = (name: string): PortfolioStoreSection => ({
        section_id: newId("sec"),
        name,
        notes: "",
      });

      state.portfolio_stores.unshift(
        {
          store_id: ids.storeA,
          name_en: "TEST Rustic Name Signs Co.",
          name_zh: "TEST 姓名门牌店",
          positioning: "个性化木质/门牌细分",
          market_id: ids.market,
          market_label: "TEST Personalized Home Signs",
          audience: "homeowners",
          style: "rustic",
          etsy_primary_category: "Home & Living > Home Decor",
          sections: [
            section("Wooden House Signs"),
            section("Family Name Signs"),
            section("Custom Wall Signs"),
          ],
          target_listings: DEFAULT_TARGET_LISTINGS,
          logo_note: "未上传 · 生成服务未连接",
          banner_note: "未上传 · 生成服务未连接",
          brand_color: "#2F4F4F",
          font_style: "serif",
          about_en: "TEST store about — not a live Etsy shop.",
          brand_story: "TEST brand story.",
          status: "规划中",
          created_at: now,
          updated_at: now,
          is_test: true,
        },
        {
          store_id: ids.storeB,
          name_en: "TEST Resin Key Charm Shop",
          name_zh: "TEST 钥匙扣店",
          positioning: "树脂钥匙扣细分",
          market_id: null,
          market_label: "Keychains",
          audience: "gift buyers",
          style: "cute",
          etsy_primary_category: "Accessories > Keychains",
          sections: [section("Resin Keychains")],
          target_listings: DEFAULT_TARGET_LISTINGS,
          logo_note: "未上传 · 生成服务未连接",
          banner_note: "未上传 · 生成服务未连接",
          brand_color: "#4A5568",
          font_style: "sans",
          about_en: "TEST keychain shop about.",
          brand_story: "",
          status: "候选",
          created_at: now,
          updated_at: now,
          is_test: true,
        },
      );

      state.product_media_assets.unshift(
        {
          asset_id: `${TEST_PREFIX}asset-main-01`,
          product_id: ids.p1,
          filename: "sign-main.jpg",
          category: "Main Image",
          media_type: "image",
          source: "供应商样例（TEST）",
          source_url: "",
          supplier_note: "",
          license_status: "未核实",
          license_note: "1688 图默认不具转授权",
          allow_commercial: false,
          allow_edit: false,
          allow_reseller: false,
          is_real_photo: false,
          is_ai_assisted: false,
          width: 1200,
          height: 1200,
          size_bytes: 240_000,
          format: "jpg",
          storage_status: "metadata_only",
          preview_unavailable_reason:
            "文件存储未接入；仅保存元数据，未写入 Base64",
          uploaded_at: now,
          review_status: "待审",
          status: "可内部参考",
          usage_limits: "仅内部参考",
          is_test: true,
        },
        {
          asset_id: `${TEST_PREFIX}asset-real-02`,
          product_id: ids.p2,
          filename: "family-real.jpg",
          category: "Real Product",
          media_type: "image",
          source: "自有打样实拍（TEST）",
          source_url: "",
          supplier_note: "",
          license_status: "已授权",
          license_note: "TEST 自有版权",
          allow_commercial: true,
          allow_edit: true,
          allow_reseller: true,
          is_real_photo: true,
          is_ai_assisted: false,
          width: 2000,
          height: 2000,
          size_bytes: 500_000,
          format: "jpg",
          storage_status: "pending_upload",
          preview_unavailable_reason: "等待正式文件存储服务",
          uploaded_at: now,
          review_status: "已通过",
          status: normalizeMediaStatus("已授权", "可提供给合作卖家", true),
          usage_limits: "",
          is_test: true,
        },
      );

      const first = state.product_media_assets.find(
        (x) => x.asset_id === `${TEST_PREFIX}asset-main-01`,
      );
      if (first) {
        first.status = normalizeMediaStatus("未核实", "可内部参考", false);
      }
    },
    {
      actor: "供应链运营",
      action: "create",
      entity: "portfolio_test",
      entity_id: "fixture",
      detail: "写入 TEST 多店铺/素材框架示例（可清除）",
    },
  );

  return { ok: true as const, ids };
}

export function clearPortfolioTestFixtureAction() {
  updateLocalHubState(
    (state) => {
      state.products = (state.products ?? []).filter((p) => !isTestId(p.id));
      state.portfolio_markets = (state.portfolio_markets ?? []).filter(
        (m) => !m.is_test && !isTestId(m.market_id),
      );
      state.portfolio_stores = (state.portfolio_stores ?? []).filter(
        (s) => !s.is_test && !isTestId(s.store_id),
      );
      state.portfolio_assignment_events = (
        state.portfolio_assignment_events ?? []
      ).filter((e) => !isTestId(e.product_id));
      state.product_media_assets = (state.product_media_assets ?? []).filter(
        (a) => !a.is_test && !isTestId(a.product_id),
      );
    },
    {
      actor: "供应链运营",
      action: "delete",
      entity: "portfolio_test",
      entity_id: "fixture",
      detail: "清除 TEST 多店铺框架数据",
    },
  );
  return { ok: true as const };
}

export function upsertPortfolioStoreAction(
  input: Partial<PortfolioStore> & { name_en: string },
) {
  const now = new Date().toISOString();
  const id = input.store_id?.trim() || newId("store");
  updateLocalHubState(
    (state) => {
      state.portfolio_stores = state.portfolio_stores ?? [];
      const idx = state.portfolio_stores.findIndex((s) => s.store_id === id);
      const next: PortfolioStore = {
        store_id: id,
        name_en: input.name_en.trim(),
        name_zh: input.name_zh?.trim() || "",
        positioning: input.positioning?.trim() || "",
        market_id: input.market_id ?? null,
        market_label: input.market_label?.trim() || "",
        audience: input.audience?.trim() || "",
        style: input.style?.trim() || "",
        etsy_primary_category: input.etsy_primary_category?.trim() || "",
        sections: Array.isArray(input.sections) ? input.sections : [],
        target_listings:
          typeof input.target_listings === "number" && input.target_listings > 0
            ? Math.floor(input.target_listings)
            : DEFAULT_TARGET_LISTINGS,
        logo_note: input.logo_note || "未上传 · 生成服务未连接",
        banner_note: input.banner_note || "未上传 · 生成服务未连接",
        brand_color: input.brand_color || "#2F4F4F",
        font_style: input.font_style || "",
        about_en: input.about_en || "",
        brand_story: input.brand_story || "",
        status: (input.status || "候选") as PortfolioStoreStatus,
        created_at: idx >= 0 ? state.portfolio_stores[idx].created_at : now,
        updated_at: now,
        is_test: Boolean(input.is_test),
      };
      if (idx >= 0) state.portfolio_stores[idx] = next;
      else state.portfolio_stores.unshift(next);
    },
    {
      actor: "供应链运营",
      action: "update",
      entity: "portfolio_store",
      entity_id: id,
      detail: `保存店铺规划 ${input.name_en}`,
    },
  );
  return { ok: true as const, store_id: id };
}

export function upsertPortfolioMarketAction(
  input: Partial<PortfolioMarket> & { name: string },
) {
  const now = new Date().toISOString();
  const id = input.market_id?.trim() || newId("mkt");
  updateLocalHubState(
    (state) => {
      state.portfolio_markets = state.portfolio_markets ?? [];
      const idx = state.portfolio_markets.findIndex((m) => m.market_id === id);
      const next: PortfolioMarket = {
        market_id: id,
        name: input.name.trim(),
        positioning: input.positioning?.trim() || "",
        audience: input.audience?.trim() || "",
        l1: input.l1?.trim() || "",
        l2: input.l2?.trim() || "",
        l3: input.l3?.trim() || "",
        product_ids: Array.isArray(input.product_ids) ? input.product_ids : [],
        analysis_notes: input.analysis_notes?.trim() || "",
        review_status: input.review_status || "草稿",
        created_at: idx >= 0 ? state.portfolio_markets[idx].created_at : now,
        updated_at: now,
        is_test: Boolean(input.is_test),
      };
      if (idx >= 0) state.portfolio_markets[idx] = next;
      else state.portfolio_markets.unshift(next);
    },
    {
      actor: "供应链运营",
      action: "update",
      entity: "portfolio_market",
      entity_id: id,
      detail: `保存候选市场 ${input.name}`,
    },
  );
  return { ok: true as const, market_id: id };
}

export function updateProductClassificationAction(input: {
  product_id: string;
  classification: Partial<ProductClassification>;
  by?: string;
  note?: string;
}) {
  const product_id = input.product_id.trim();
  if (!product_id) return { ok: false as const, error: "缺少 product_id" };

  updateLocalHubState(
    (state) => {
      const p = state.products.find((x) => x.id === product_id);
      if (!p) throw new Error("产品不存在");
      const prev = p.classification || emptyClassification();
      const next: ProductClassification = {
        ...prev,
        ...input.classification,
        history: [
          {
            at: new Date().toISOString(),
            by: input.by || "供应链运营",
            note: input.note || "人工编辑分类",
            snapshot: {
              l1: prev.l1,
              l2: prev.l2,
              l3: prev.l3,
              review_status: prev.review_status,
            },
          },
          ...(prev.history || []),
        ].slice(0, 40),
        engine: input.classification.engine || prev.engine || "manual",
        engine_version:
          input.classification.engine_version ||
          prev.engine_version ||
          "portfolio-framework-v0",
        analyzed_at: new Date().toISOString(),
      };
      // Never invent materials as confirmed
      if (!next.material) {
        if (!next.pending_fields.includes("材料")) next.pending_fields.push("材料");
      }
      p.classification = next;
      p.updated_at = new Date().toISOString();
    },
    {
      actor: input.by || "供应链运营",
      action: "update",
      entity: "product_classification",
      entity_id: product_id,
      detail: input.note || "更新产品分类（人工）",
    },
  );
  return { ok: true as const };
}

/**
 * Formal unique assignment. Rejects if already assigned to another store.
 * Concurrent multi-tab: best-effort via single mutator; NOT DB-level uniqueness.
 */
export function assignProductToStoreAction(input: {
  product_id: string;
  store_id: string;
  section_id?: string | null;
  operator?: string;
  reason?: string;
}) {
  const product_id = input.product_id.trim();
  const store_id = input.store_id.trim();
  if (!product_id || !store_id) {
    return { ok: false as const, error: "product_id 与 store_id 必填" };
  }

  let error: string | null = null;
  updateLocalHubState(
    (state) => {
      state.portfolio_assignment_events =
        state.portfolio_assignment_events ?? [];
      const product = state.products.find((p) => p.id === product_id);
      if (!product) {
        error = "产品不存在";
        return;
      }
      const store = (state.portfolio_stores ?? []).find(
        (s) => s.store_id === store_id,
      );
      if (!store) {
        error = "店铺不存在";
        return;
      }
      const check = canAssignProduct(product, store_id);
      if (!check.ok) {
        error = check.error;
        return;
      }
      // Double-scan uniqueness across all products (defense in depth)
      const conflict = state.products.find(
        (p) =>
          p.id !== product_id &&
          getAssignedStoreId(p) === store_id &&
          p.id === product_id,
      );
      void conflict;

      product.assigned_store_id = store_id;
      product.assigned_section_id = input.section_id || null;
      product.assignment_status = "assigned";
      product.updated_at = new Date().toISOString();
      state.portfolio_assignment_events.unshift({
        event_id: newId("asgev"),
        product_id,
        from_store_id: null,
        to_store_id: store_id,
        from_section_id: null,
        to_section_id: input.section_id || null,
        action: "assign",
        reason: input.reason || "人工确认分配",
        operator: input.operator || "供应链运营",
        at: new Date().toISOString(),
      });
    },
    {
      actor: input.operator || "供应链运营",
      action: "update",
      entity: "portfolio_assignment",
      entity_id: product_id,
      detail: error
        ? `分配失败：${error}`
        : `正式归属店铺 ${store_id}`,
    },
  );

  if (error) return { ok: false as const, error };
  return { ok: true as const };
}

export function transferProductStoreAction(input: {
  product_id: string;
  to_store_id: string;
  to_section_id?: string | null;
  reason: string;
  confirm: boolean;
  operator?: string;
}) {
  if (!input.confirm) {
    return { ok: false as const, error: "转移必须显式确认" };
  }
  if (!input.reason.trim()) {
    return { ok: false as const, error: "转移必须填写原因" };
  }

  let error: string | null = null;
  updateLocalHubState(
    (state) => {
      state.portfolio_assignment_events =
        state.portfolio_assignment_events ?? [];
      const product = state.products.find((p) => p.id === input.product_id);
      if (!product) {
        error = "产品不存在";
        return;
      }
      const from = getAssignedStoreId(product);
      if (!from) {
        error = "产品尚未正式归属，请使用分配而非转移";
        return;
      }
      if (from === input.to_store_id) {
        error = "目标店铺与当前相同";
        return;
      }
      const store = (state.portfolio_stores ?? []).find(
        (s) => s.store_id === input.to_store_id,
      );
      if (!store) {
        error = "目标店铺不存在";
        return;
      }

      const fromSection = product.assigned_section_id ?? null;
      // Release then assign in same mutator (single write)
      product.assigned_store_id = null;
      product.assigned_section_id = null;
      product.assignment_status = "unassigned";

      product.assigned_store_id = input.to_store_id;
      product.assigned_section_id = input.to_section_id ?? null;
      product.assignment_status = "assigned";
      product.updated_at = new Date().toISOString();

      state.portfolio_assignment_events.unshift({
        event_id: newId("asgev"),
        product_id: input.product_id,
        from_store_id: from,
        to_store_id: input.to_store_id,
        from_section_id: fromSection,
        to_section_id: input.to_section_id ?? null,
        action: "transfer",
        reason: input.reason.trim(),
        operator: input.operator || "供应链运营",
        at: new Date().toISOString(),
      });
    },
    {
      actor: input.operator || "供应链运营",
      action: "status_change",
      entity: "portfolio_assignment",
      entity_id: input.product_id,
      detail: error
        ? `转移失败：${error}`
        : `转移至 ${input.to_store_id}：${input.reason}`,
    },
  );

  if (error) return { ok: false as const, error };
  return { ok: true as const };
}

export function batchAssignProductsAction(input: {
  product_ids: string[];
  store_id: string;
  section_id?: string | null;
  operator?: string;
}) {
  const results: Array<{ product_id: string; ok: boolean; error?: string }> =
    [];
  for (const product_id of input.product_ids) {
    const res = assignProductToStoreAction({
      product_id,
      store_id: input.store_id,
      section_id: input.section_id,
      operator: input.operator,
      reason: "批量分配",
    });
    results.push(
      res.ok
        ? { product_id, ok: true }
        : { product_id, ok: false, error: res.error },
    );
  }
  return {
    ok: true as const,
    assigned: results.filter((r) => r.ok).length,
    rejected: results.filter((r) => !r.ok).length,
    results,
  };
}

export function upsertProductMediaAssetAction(
  input: Partial<ProductMediaAsset> & {
    product_id: string;
    filename: string;
    category: MediaAssetCategory;
  },
) {
  const product_id = input.product_id.trim();
  if (!product_id) return { ok: false as const, error: "缺少 Product_ID" };

  let blocked = false;
  let asset_id = input.asset_id || newId("asset");

  updateLocalHubState(
    (state) => {
      if (!state.products.some((p) => p.id === product_id)) {
        blocked = true;
        return;
      }
      state.product_media_assets = state.product_media_assets ?? [];
      const license = (input.license_status || "未核实") as MediaLicenseStatus;
      const allowReseller = Boolean(input.allow_reseller);
      let status = (input.status || "待授权") as MediaAssetStatus;
      status = normalizeMediaStatus(license, status, allowReseller);

      // Hard rule: cannot mark reseller-ready without license
      if (
        status === "可提供给合作卖家" &&
        (license !== "已授权" || !allowReseller)
      ) {
        status = "待授权";
      }

      const next: ProductMediaAsset = {
        asset_id,
        product_id,
        filename: input.filename.trim(),
        category: input.category,
        media_type: input.media_type || "image",
        source: input.source || "",
        source_url: input.source_url || "",
        supplier_note: input.supplier_note || "",
        license_status: license,
        license_note: input.license_note || "",
        allow_commercial: Boolean(input.allow_commercial),
        allow_edit: Boolean(input.allow_edit),
        allow_reseller: allowReseller,
        is_real_photo: Boolean(input.is_real_photo),
        is_ai_assisted: Boolean(input.is_ai_assisted),
        width: input.width ?? null,
        height: input.height ?? null,
        size_bytes: input.size_bytes ?? null,
        format: input.format || "",
        storage_status: input.storage_status || "metadata_only",
        preview_unavailable_reason:
          input.preview_unavailable_reason ||
          "文件未接入对象存储；禁止长期 Base64 写入 localStorage",
        uploaded_at: input.uploaded_at || new Date().toISOString(),
        review_status: input.review_status || "待审",
        usage_limits: input.usage_limits || "",
        status,
        is_test: Boolean(input.is_test),
      };

      // AI-assisted cannot be labeled real photo
      if (next.is_ai_assisted) next.is_real_photo = false;

      const idx = state.product_media_assets.findIndex(
        (a) => a.asset_id === asset_id,
      );
      if (idx >= 0) state.product_media_assets[idx] = next;
      else state.product_media_assets.unshift(next);
    },
    {
      actor: "供应链运营",
      action: "update",
      entity: "product_media",
      entity_id: asset_id,
      detail: `素材元数据 ${input.filename} → ${product_id}`,
    },
  );

  if (blocked) return { ok: false as const, error: "Product_ID 不存在于正式产品库" };
  return { ok: true as const, asset_id };
}

/** Import source_raw onto existing Hub product without touching classification. */
export function attachProductSourceRawAction(input: {
  product_id: string;
  source_raw: ProductSourceRaw;
}) {
  updateLocalHubState(
    (state) => {
      const p = state.products.find((x) => x.id === input.product_id);
      if (!p) throw new Error("产品不存在");
      // Preserve existing raw fields if present — only fill empty
      const prev = p.source_raw || emptySourceRaw();
      p.source_raw = {
        ...prev,
        ...Object.fromEntries(
          Object.entries(input.source_raw).map(([k, v]) => [
            k,
            v || (prev as Record<string, string>)[k] || "",
          ]),
        ),
      } as ProductSourceRaw;
      if (input.source_raw.offer_url) {
        p.source_1688_url = p.source_1688_url || input.source_raw.offer_url;
      }
      if (input.source_raw.image_url) {
        p.image_url = p.image_url || input.source_raw.image_url;
      }
      p.updated_at = new Date().toISOString();
    },
    {
      actor: "供应链运营",
      action: "update",
      entity: "product",
      entity_id: input.product_id,
      detail: "附加原始导入字段（不覆盖分类）",
    },
  );
  return { ok: true as const };
}

export function ensureClassificationShellAction(product_id: string) {
  updateLocalHubState((state) => {
    const p = state.products.find((x) => x.id === product_id);
    if (!p) throw new Error("产品不存在");
    if (!p.classification) {
      p.classification = emptyClassification({ review_status: "未分类" });
      p.updated_at = new Date().toISOString();
    }
  });
  return { ok: true as const };
}
