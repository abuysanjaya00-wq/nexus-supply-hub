"use server";

import { revalidatePath } from "next/cache";
import { draftInquiryBody, extractQuoteFromReply } from "@/lib/hub/inquiry";
import { canPushMarketing, matchProductsForCustomer } from "@/lib/hub/matching";
import { appendAudit, newId, readHubState, updateHubState } from "@/lib/hub/store";
import type {
  CostBreakdown,
  HubProduct,
  InquiryChannel,
  ProductCategoryTag,
  ProductLifecycleStatus,
  Supplier,
} from "@/lib/hub/types";

function revalidateHub() {
  revalidatePath("/hub", "layout");
}

export async function getHubSnapshot() {
  return readHubState();
}

export async function resetHubSeedAction() {
  const { createSeedState } = await import("@/lib/hub/seed");
  const { promises: fs } = await import("fs");
  const path = await import("path");
  const storePath = path.join(process.cwd(), ".data", "chinasupply-hub.json");
  await fs.mkdir(path.dirname(storePath), { recursive: true });
  await fs.writeFile(storePath, JSON.stringify(createSeedState(), null, 2), "utf8");
  revalidateHub();
  return { ok: true as const };
}

export async function addSearchBookmarkAction(input: {
  keyword: string;
  category: ProductCategoryTag;
  notes: string;
}) {
  const keyword = input.keyword.trim();
  if (!keyword) return { ok: false as const, error: "关键词不能为空" };
  await updateHubState(
    (state) => {
      state.searches.unshift({
        id: newId("srch"),
        keyword,
        category: input.category,
        notes:
          input.notes.trim() ||
          "人工检索记录。系统不会自动访问 1688 或绕过平台限制。",
        created_at: new Date().toISOString(),
      });
    },
    {
      actor: "供应链运营",
      action: "create",
      entity: "search",
      entity_id: keyword,
      detail: `记录 1688 人工搜索关键词：${keyword}`,
    },
  );
  revalidateHub();
  return { ok: true as const };
}

export async function upsertSupplierAction(input: Partial<Supplier> & { name: string }) {
  await updateHubState(
    (state) => {
      const id = input.id || newId("sup");
      const existing = state.suppliers.find((s) => s.id === id);
      const now = new Date().toISOString();
      if (existing) {
        Object.assign(existing, {
          ...input,
          id,
          updated_at: now,
        });
      } else {
        state.suppliers.unshift({
          id,
          name: input.name,
          contact: input.contact ?? "",
          wechat: input.wechat ?? "",
          phone: input.phone ?? "",
          email: input.email ?? "",
          region: input.region ?? "",
          categories: input.categories ?? [],
          crafts: input.crafts ?? [],
          moq_typical: input.moq_typical ?? 50,
          lead_days_typical: input.lead_days_typical ?? 14,
          notes: input.notes ?? "",
          verified: Boolean(input.verified),
          created_at: now,
          updated_at: now,
        });
      }
    },
    {
      actor: "供应链运营",
      action: input.id ? "update" : "create",
      entity: "supplier",
      entity_id: input.id || input.name,
      detail: `保存供应商 ${input.name}`,
    },
  );
  revalidateHub();
  return { ok: true as const };
}

export async function createBatchInquiriesAction(input: {
  product_id: string;
  supplier_ids: string[];
  customization?: string;
}) {
  if (!input.supplier_ids.length) {
    return { ok: false as const, error: "请至少选择一个供应商" };
  }
  let created = 0;
  await updateHubState(
    (state) => {
      const product = state.products.find((p) => p.id === input.product_id);
      if (!product) throw new Error("产品不存在");
      for (const supplierId of input.supplier_ids) {
        const supplier = state.suppliers.find((s) => s.id === supplierId);
        if (!supplier) continue;
        const body = draftInquiryBody({
          product,
          supplier,
          customization: input.customization,
        });
        state.inquiries.unshift({
          id: newId("inq"),
          product_id: product.id,
          supplier_id: supplier.id,
          subject: `${product.name_cn} · 定制询盘`,
          body,
          status: "待审核",
          channel: "手动复制",
          approved_by: null,
          approved_at: null,
          sent_at: null,
          reply_raw: "",
          reply_imported_at: null,
          extracted: {
            quote_cny: null,
            moq: null,
            lead_days: null,
            materials: "",
            craft: "",
            customization: "",
            packaging: "",
            logistics: "",
          },
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        created += 1;
      }
      if (product.status === "待研究" || product.status === "待询盘") {
        product.status = "询盘中";
        product.updated_at = new Date().toISOString();
      }
    },
    {
      actor: "供应链运营",
      action: "create",
      entity: "inquiry_batch",
      entity_id: input.product_id,
      detail: `批量生成 ${created} 条待审核询盘（不会自动发送）`,
    },
  );
  revalidateHub();
  return { ok: true as const, created };
}

export async function updateInquiryBodyAction(input: {
  id: string;
  subject: string;
  body: string;
}) {
  await updateHubState(
    (state) => {
      const row = state.inquiries.find((i) => i.id === input.id);
      if (!row) throw new Error("询盘不存在");
      if (row.status === "已发送" || row.status === "已回复" || row.status === "已入库") {
        throw new Error("已发送的询盘不可再改正文，请新建任务");
      }
      row.subject = input.subject.trim();
      row.body = input.body.trim();
      row.updated_at = new Date().toISOString();
    },
    {
      actor: "供应链运营",
      action: "update",
      entity: "inquiry",
      entity_id: input.id,
      detail: "编辑询盘内容",
    },
  );
  revalidateHub();
  return { ok: true as const };
}

export async function approveInquiryAction(id: string) {
  await updateHubState(
    (state) => {
      const row = state.inquiries.find((i) => i.id === id);
      if (!row) throw new Error("询盘不存在");
      if (row.status !== "待审核" && row.status !== "草稿") {
        throw new Error("仅待审核/草稿可批准");
      }
      row.status = "已批准";
      row.approved_by = state.settings.operator_name;
      row.approved_at = new Date().toISOString();
      row.updated_at = row.approved_at;
    },
    {
      actor: "供应链运营",
      action: "approve",
      entity: "inquiry",
      entity_id: id,
      detail: "人工批准询盘，仍需手动复制发送",
    },
  );
  revalidateHub();
  return { ok: true as const };
}

export async function markInquirySentAction(input: {
  id: string;
  channel: InquiryChannel;
}) {
  await updateHubState(
    (state) => {
      const row = state.inquiries.find((i) => i.id === input.id);
      if (!row) throw new Error("询盘不存在");
      if (state.settings.require_inquiry_approval && row.status !== "已批准") {
        throw new Error("需先人工批准后才能标记发送");
      }
      row.status = "已发送";
      row.channel = input.channel;
      row.sent_at = new Date().toISOString();
      row.updated_at = row.sent_at;
    },
    {
      actor: "供应链运营",
      action: "send",
      entity: "inquiry",
      entity_id: input.id,
      detail: `标记询盘已通过「${input.channel}」人工发送（系统未自动外发）`,
    },
  );
  revalidateHub();
  return { ok: true as const };
}

export async function importInquiryReplyAction(input: {
  id: string;
  reply_raw: string;
}) {
  const reply = input.reply_raw.trim();
  if (!reply) return { ok: false as const, error: "回复内容不能为空" };
  await updateHubState(
    (state) => {
      const row = state.inquiries.find((i) => i.id === input.id);
      if (!row) throw new Error("询盘不存在");
      row.reply_raw = reply;
      row.reply_imported_at = new Date().toISOString();
      row.extracted = extractQuoteFromReply(reply);
      row.status = "已回复";
      row.updated_at = row.reply_imported_at;
    },
    {
      actor: "供应链运营",
      action: "import",
      entity: "inquiry",
      entity_id: input.id,
      detail: "粘贴导入供应商回复并本地提取报价字段",
    },
  );
  revalidateHub();
  return { ok: true as const };
}

export async function promoteInquiryToCatalogAction(id: string) {
  await updateHubState(
    (state) => {
      const row = state.inquiries.find((i) => i.id === id);
      if (!row) throw new Error("询盘不存在");
      if (row.status !== "已回复" && row.status !== "已发送") {
        throw new Error("需有回复或已发送记录才可入库");
      }
      const product = state.products.find((p) => p.id === row.product_id);
      const supplier = state.suppliers.find((s) => s.id === row.supplier_id);
      if (!product || !supplier) throw new Error("产品或供应商缺失");
      if (!product.supplier_ids.includes(supplier.id)) {
        product.supplier_ids.push(supplier.id);
      }
      if (row.extracted.materials) product.materials = row.extracted.materials;
      if (row.extracted.craft) product.craft_notes = row.extracted.craft;
      if (row.extracted.customization) {
        product.customization = row.extracted.customization;
      }
      if (row.extracted.packaging) product.packaging = row.extracted.packaging;
      product.status = "待核实";
      product.updated_at = new Date().toISOString();
      supplier.verified = true;
      supplier.updated_at = product.updated_at;
      if (row.extracted.quote_cny !== null) {
        let cost = state.costs.find((c) => c.product_id === product.id);
        if (!cost) {
          cost = {
            product_id: product.id,
            purchase_cost_cny: row.extracted.quote_cny,
            domestic_shipping_cny: null,
            packaging_cny: null,
            international_shipping_usd: null,
            other_fulfillment_usd: null,
            platform_fees_usd: null,
            reseller_target_margin_pct: null,
            china_supply_margin_pct: null,
            target_retail_usd: null,
            currency_note: "由询盘回复导入采购价，其余字段待补",
            updated_at: product.updated_at,
          };
          state.costs.push(cost);
        } else {
          cost.purchase_cost_cny = row.extracted.quote_cny;
          cost.updated_at = product.updated_at;
        }
      }
      row.status = "已入库";
      row.updated_at = product.updated_at;
    },
    {
      actor: "供应链运营",
      action: "create",
      entity: "catalog_from_inquiry",
      entity_id: id,
      detail: "将有效供应商与产品资料写入内部供应链目录",
    },
  );
  revalidateHub();
  return { ok: true as const };
}

export async function updateProductStatusAction(input: {
  id: string;
  status: ProductLifecycleStatus;
}) {
  await updateHubState(
    (state) => {
      const product = state.products.find((p) => p.id === input.id);
      if (!product) throw new Error("产品不存在");
      product.status = input.status;
      product.updated_at = new Date().toISOString();
      if (input.status === "已核价" || input.status === "已自测" || input.status === "可上架") {
        product.verified_at = product.updated_at;
      }
      if (input.status !== "可上架" && input.status !== "已核价" && input.status !== "已自测") {
        product.approved_for_partner_catalog = false;
      }
    },
    {
      actor: "供应链运营",
      action: "status_change",
      entity: "product",
      entity_id: input.id,
      detail: `产品状态变更为 ${input.status}`,
    },
  );
  revalidateHub();
  return { ok: true as const };
}

export async function approvePartnerCatalogAction(input: {
  id: string;
  approved: boolean;
}) {
  await updateHubState(
    (state) => {
      const product = state.products.find((p) => p.id === input.id);
      if (!product) throw new Error("产品不存在");
      if (
        input.approved &&
        !(
          product.status === "可上架" ||
          product.status === "已核价" ||
          product.status === "已自测"
        )
      ) {
        throw new Error("仅已核价/已自测/可上架产品可进入合作目录");
      }
      product.approved_for_partner_catalog = input.approved;
      product.updated_at = new Date().toISOString();
    },
    {
      actor: "供应链运营",
      action: "approve",
      entity: "partner_catalog",
      entity_id: input.id,
      detail: input.approved ? "批准进入合作产品目录" : "移出合作产品目录",
    },
  );
  revalidateHub();
  return { ok: true as const };
}

export async function saveCostAction(input: CostBreakdown) {
  await updateHubState(
    (state) => {
      const idx = state.costs.findIndex((c) => c.product_id === input.product_id);
      const next = { ...input, updated_at: new Date().toISOString() };
      if (idx >= 0) state.costs[idx] = next;
      else state.costs.push(next);
    },
    {
      actor: "供应链运营",
      action: "update",
      entity: "cost",
      entity_id: input.product_id,
      detail: "更新成本字段",
    },
  );
  revalidateHub();
  return { ok: true as const };
}

export async function createProductAction(input: {
  name_cn: string;
  name_en: string;
  category: ProductCategoryTag;
  craft_notes: string;
}) {
  const name_cn = input.name_cn.trim();
  if (!name_cn) return { ok: false as const, error: "中文名必填" };
  let id = "";
  await updateHubState(
    (state) => {
      id = newId("prd");
      const now = new Date().toISOString();
      const product: HubProduct = {
        id,
        sku: `CSH-${input.category.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`,
        name_cn,
        name_en: input.name_en.trim(),
        category: input.category,
        craft_notes: input.craft_notes.trim(),
        status: "待研究",
        supplier_ids: [],
        source_1688_url: "",
        purchase_link_internal: "",
        image_url: "",
        materials: "",
        customization: "",
        packaging: "",
        approved_for_partner_catalog: false,
        verified_at: null,
        created_at: now,
        updated_at: now,
      };
      state.products.unshift(product);
    },
    {
      actor: "供应链运营",
      action: "create",
      entity: "product",
      entity_id: id,
      detail: `新建产品 ${name_cn}`,
    },
  );
  revalidateHub();
  return { ok: true as const, id };
}

export async function convertLeadToCustomerAction(leadId: string) {
  await updateHubState(
    (state) => {
      const lead = state.leads.find((l) => l.id === leadId);
      if (!lead) throw new Error("线索不存在");
      if (lead.customer_id) throw new Error("线索已关联客户");
      const now = new Date().toISOString();
      const customer_id = `CUS-${Math.floor(10000 + Math.random() * 89999)}`;
      const isEmail = lead.contact.includes("@");
      state.customers.unshift({
        customer_id,
        name: lead.name,
        whatsapp: isEmail ? "" : lead.contact,
        email: isEmail ? lead.contact : "",
        etsy_shop_url: "",
        main_categories: [],
        product_needs: lead.message,
        stage: "线索",
        tags: [],
        source: lead.channel,
        first_contact_at: now,
        last_contact_at: now,
        next_follow_up_at: null,
        marketing_consent: false,
        unsubscribed: false,
        notes: `由广告线索 ${lead.campaign} 转化，默认未授权营销推送。`,
        created_at: now,
        updated_at: now,
      });
      lead.customer_id = customer_id;
    },
    {
      actor: "供应链运营",
      action: "create",
      entity: "customer_from_lead",
      entity_id: leadId,
      detail: "线索转入客户档案（默认无营销同意）",
    },
  );
  revalidateHub();
  return { ok: true as const };
}

export async function setCustomerConsentAction(input: {
  customer_id: string;
  marketing_consent: boolean;
  unsubscribed?: boolean;
}) {
  await updateHubState(
    (state) => {
      const customer = state.customers.find((c) => c.customer_id === input.customer_id);
      if (!customer) throw new Error("客户不存在");
      customer.marketing_consent = input.marketing_consent;
      if (input.unsubscribed !== undefined) customer.unsubscribed = input.unsubscribed;
      if (customer.unsubscribed) customer.marketing_consent = false;
      customer.updated_at = new Date().toISOString();
    },
    {
      actor: "供应链运营",
      action: "consent_change",
      entity: "customer",
      entity_id: input.customer_id,
      detail: `营销同意=${input.marketing_consent} 退订=${Boolean(input.unsubscribed)}`,
    },
  );
  revalidateHub();
  return { ok: true as const };
}

export async function addCommunicationAction(input: {
  customer_id: string;
  channel: "WhatsApp" | "Email" | "其他";
  summary: string;
}) {
  const summary = input.summary.trim();
  if (!summary) return { ok: false as const, error: "沟通摘要不能为空" };
  await updateHubState(
    (state) => {
      const customer = state.customers.find((c) => c.customer_id === input.customer_id);
      if (!customer) throw new Error("客户不存在");
      const now = new Date().toISOString();
      state.communications.unshift({
        id: newId("com"),
        customer_id: input.customer_id,
        channel: input.channel,
        summary,
        at: now,
        operator: state.settings.operator_name,
      });
      customer.last_contact_at = now;
      customer.updated_at = now;
    },
    {
      actor: "供应链运营",
      action: "create",
      entity: "communication",
      entity_id: input.customer_id,
      detail: summary.slice(0, 80),
    },
  );
  revalidateHub();
  return { ok: true as const };
}

export async function createCatalogPushAction(input: {
  customer_id: string;
  channel: "WhatsApp" | "Email";
}) {
  const state = await readHubState();
  const customer = state.customers.find((c) => c.customer_id === input.customer_id);
  if (!customer) return { ok: false as const, error: "客户不存在" };
  if (state.settings.require_marketing_consent) {
    const gate = canPushMarketing(customer);
    if (!gate.ok) return { ok: false as const, error: gate.reason };
  }
  const matched = matchProductsForCustomer(customer, state.products);
  if (!matched.length) {
    return {
      ok: false as const,
      error: "没有与客户标签匹配且已批准的合作目录产品",
    };
  }
  await updateHubState(
    (draft) => {
      const now = new Date().toISOString();
      draft.pushes.unshift({
        id: newId("push"),
        customer_id: input.customer_id,
        product_ids: matched.map((p) => p.id),
        channel: input.channel,
        sent_at: now,
        feedback: "",
        operator: draft.settings.operator_name,
        consent_checked: true,
      });
      const cust = draft.customers.find((c) => c.customer_id === input.customer_id);
      if (cust) {
        cust.stage = "目录已推送";
        cust.last_contact_at = now;
        cust.updated_at = now;
      }
      draft.communications.unshift({
        id: newId("com"),
        customer_id: input.customer_id,
        channel: input.channel,
        summary: `推送专属目录 ${matched.length} 个产品（仅记录，需人工复制发送）`,
        at: now,
        operator: draft.settings.operator_name,
      });
    },
    {
      actor: "供应链运营",
      action: "push",
      entity: "catalog_push",
      entity_id: input.customer_id,
      detail: `生成并记录 ${matched.length} 个产品的目录推送（未自动外发）`,
    },
  );
  revalidateHub();
  return { ok: true as const, count: matched.length };
}

export async function updateSettingsAction(input: {
  operator_name: string;
  fx_cny_to_usd: number;
  require_inquiry_approval: boolean;
  require_marketing_consent: boolean;
}) {
  await updateHubState(
    (state) => {
      state.settings.operator_name = input.operator_name.trim() || state.settings.operator_name;
      state.settings.fx_cny_to_usd = input.fx_cny_to_usd;
      state.settings.require_inquiry_approval = input.require_inquiry_approval;
      state.settings.require_marketing_consent = input.require_marketing_consent;
      appendAudit(state, {
        actor: state.settings.operator_name,
        action: "update",
        entity: "settings",
        entity_id: "hub",
        detail: "更新系统设置",
      });
    },
  );
  revalidateHub();
  return { ok: true as const };
}

export async function createAdAssetAction(input: {
  platform: "Facebook" | "Etsy合作";
  title: string;
  category: ProductCategoryTag;
  product_ids: string[];
  brief: string;
  campaign: string;
}) {
  const title = input.title.trim();
  if (!title) return { ok: false as const, error: "标题必填" };
  await updateHubState(
    (state) => {
      const products = state.products.filter((p) => input.product_ids.includes(p.id));
      const unverified = products.filter(
        (p) =>
          !(
            p.status === "已核价" ||
            p.status === "已自测" ||
            p.status === "可上架"
          ),
      );
      if (unverified.length) {
        throw new Error("广告素材只能关联已核实产品，禁止使用未核实宣传内容");
      }
      const now = new Date().toISOString();
      state.ads.unshift({
        id: newId("ad"),
        platform: input.platform,
        title,
        category: input.category,
        product_ids: input.product_ids,
        version: "v1.0",
        brief:
          input.brief.trim() ||
          "基于已核实产品生成的素材需求，不含虚构评价或虚构能力。",
        campaign: input.campaign.trim() || "未命名活动",
        source: "内部生成",
        status: "草稿",
        created_at: now,
        updated_at: now,
      });
    },
    {
      actor: "供应链运营",
      action: "create",
      entity: "ad",
      entity_id: title,
      detail: `创建 ${input.platform} 广告素材草稿`,
    },
  );
  revalidateHub();
  return { ok: true as const };
}
