import { draftInquiryBody, extractQuoteFromReply } from "@/lib/hub/inquiry";
import { canPushMarketing, matchProductsForCustomer } from "@/lib/hub/matching";
import { exportPartnerCatalogCsvRows } from "@/lib/hub/cost";
import { appendAudit } from "@/lib/hub/audit";
import { newId } from "@/lib/hub/ids";
import {
  buildSafetyBackupJson,
  countHubRecords,
  forceSaveHubStateAfterRestore,
  getHubStorageHealth,
  getOrSeedHubState,
  normalizeHubState,
  resetHubLocalStorage,
  updateLocalHubState,
  type HubRecordCounts,
} from "@/lib/hub/browser-store";
import { buildShopTemplates } from "@/lib/hub/supply-product-list";
import type {
  CostBreakdown,
  EvidenceEntityType,
  EvidenceStatus,
  HubProduct,
  HubState,
  InquiryChannel,
  ProductCategoryTag,
  ProductLifecycleStatus,
  Supplier,
  SupplyListProduct,
} from "@/lib/hub/types";

export function getHubSnapshot() {
  return getOrSeedHubState();
}

export function getHubStorageHealthAction() {
  return getHubStorageHealth();
}

/** Downloadable safety backup; required before restore/reset. */
export function exportSafetyBackupAction() {
  return buildSafetyBackupJson();
}

/**
 * Reset to seed — requires pre-backup download + double confirm.
 * Phrase must be exactly 重置示例数据.
 */
export function resetHubSeedAction(opts: {
  backupDownloaded: boolean;
  firstConfirm: boolean;
  secondConfirmPhrase: string;
}) {
  if (!opts.backupDownloaded) {
    return { ok: false as const, error: "须先成功下载当前数据备份，才能重置" };
  }
  if (!opts.firstConfirm) {
    return { ok: false as const, error: "须完成第一次确认" };
  }
  if (opts.secondConfirmPhrase.trim() !== "重置示例数据") {
    return {
      ok: false as const,
      error: "第二次确认失败：请输入「重置示例数据」",
    };
  }
  const backup = buildSafetyBackupJson();
  if (!backup.ok) {
    return {
      ok: false as const,
      error: `重置前备份校验失败：${backup.error}。已中止重置。`,
    };
  }
  try {
    resetHubLocalStorage();
    return { ok: true as const };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "重置失败",
    };
  }
}

export async function addSearchBookmarkAction(input: {
  keyword: string;
  category: ProductCategoryTag;
  notes: string;
}) {
  const keyword = input.keyword.trim();
  if (!keyword) return { ok: false as const, error: "关键词不能为空" };
  updateLocalHubState(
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
  return { ok: true as const };
}

export async function upsertSupplierAction(input: Partial<Supplier> & { name: string }) {
  const name = input.name.trim();
  if (!name) return { ok: false as const, error: "供应商名称不能为空" };

  // 无工厂证据不得标记为已核实/工厂
  const wantsVerified = Boolean(input.verified);
  const evidenceNote = (input.notes ?? "").trim();
  if (wantsVerified && evidenceNote.length < 8) {
    return {
      ok: false as const,
      error: "标记「已核实」前须在备注中填写工厂/实地证据说明（不少于 8 字）",
    };
  }
  if (wantsVerified) {
    const snap = getOrSeedHubState();
    const entityId = input.id;
    const hasPassed = snap.evidences.some(
      (e) =>
        e.entity_type === "supplier" &&
        (entityId ? e.entity_id === entityId : false) &&
        e.status === "已通过",
    );
    // 新建时尚无 id：允许先保存未核实；已有 id 必须有已通过证据
    if (entityId && !hasPassed) {
      return {
        ok: false as const,
        error: "标记「已核实」前须在证据审核中通过至少一条供应商证据",
      };
    }
    if (!entityId) {
      return {
        ok: false as const,
        error: "请先创建供应商并提交证据审核通过后，再标记已核实",
      };
    }
  }

  if (!input.id) {
    const snap = getOrSeedHubState();
    const dup = snap.suppliers.find(
      (s) => s.name.trim().toLowerCase() === name.toLowerCase(),
    );
    if (dup) {
      return {
        ok: false as const,
        error: `重复导入：已存在同名供应商「${dup.name}」（${dup.id}），原数据未覆盖`,
        duplicate_id: dup.id,
      };
    }
  }

  let savedId = input.id || "";
  updateLocalHubState(
    (state) => {
      const id = input.id || newId("sup");
      savedId = id;
      const existing = state.suppliers.find((s) => s.id === id);
      const now = new Date().toISOString();
      if (existing) {
        Object.assign(existing, {
          ...input,
          id,
          name,
          verified: wantsVerified,
          updated_at: now,
        });
      } else {
        state.suppliers.unshift({
          id,
          name,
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
          verified: wantsVerified,
          created_at: now,
          updated_at: now,
        });
      }
    },
    {
      actor: "供应链运营",
      action: input.id ? "update" : "create",
      entity: "supplier",
      entity_id: savedId || name,
      detail: `保存供应商 ${name}`,
    },
  );
  return { ok: true as const, id: savedId };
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
  updateLocalHubState(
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
  return { ok: true as const, created };
}

export async function updateInquiryBodyAction(input: {
  id: string;
  subject: string;
  body: string;
}) {
  updateLocalHubState(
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
  return { ok: true as const };
}

export async function approveInquiryAction(id: string) {
  updateLocalHubState(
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
  return { ok: true as const };
}

export async function markInquirySentAction(input: {
  id: string;
  channel: InquiryChannel;
}) {
  updateLocalHubState(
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
  return { ok: true as const };
}

export async function importInquiryReplyAction(input: {
  id: string;
  reply_raw: string;
}) {
  const reply = input.reply_raw.trim();
  if (!reply) return { ok: false as const, error: "回复内容不能为空" };
  updateLocalHubState(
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
  return { ok: true as const };
}

export async function promoteInquiryToCatalogAction(id: string) {
  updateLocalHubState(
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
      // 入库不等于工厂核实：无证据不得自动标记 verified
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
            purchase_cost_history: [
              {
                value_cny: row.extracted.quote_cny,
                at: product.updated_at,
                source: `inquiry:${row.id}`,
              },
            ],
            updated_at: product.updated_at,
          };
          state.costs.push(cost);
        } else {
          const prev = cost.purchase_cost_cny;
          if (prev !== null && prev !== row.extracted.quote_cny) {
            cost.purchase_cost_history = [
              ...(cost.purchase_cost_history ?? []),
              {
                value_cny: prev,
                at: product.updated_at,
                source: "pre-inquiry-overwrite",
              },
            ];
          }
          cost.purchase_cost_cny = row.extracted.quote_cny;
          cost.purchase_cost_history = [
            ...(cost.purchase_cost_history ?? []),
            {
              value_cny: row.extracted.quote_cny,
              at: product.updated_at,
              source: `inquiry:${row.id}`,
            },
          ];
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
  return { ok: true as const };
}

export async function updateProductStatusAction(input: {
  id: string;
  status: ProductLifecycleStatus;
}) {
  updateLocalHubState(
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
  return { ok: true as const };
}

export async function approvePartnerCatalogAction(input: {
  id: string;
  approved: boolean;
}) {
  updateLocalHubState(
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
      if (input.approved) {
        const cur = product.catalog_status ?? "未提交";
        if (cur === "未提交" || cur === "待审核" || cur === "已淘汰") {
          product.catalog_status = "已批准";
        }
      } else {
        product.catalog_status = "未提交";
      }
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
  return { ok: true as const };
}

export async function saveCostAction(input: CostBreakdown) {
  let detail = "更新成本字段";
  updateLocalHubState(
    (state) => {
      const idx = state.costs.findIndex((c) => c.product_id === input.product_id);
      const now = new Date().toISOString();
      const prev = idx >= 0 ? state.costs[idx] : null;
      const history = [...(prev?.purchase_cost_history ?? [])];
      if (
        prev &&
        prev.purchase_cost_cny !== null &&
        input.purchase_cost_cny !== null &&
        prev.purchase_cost_cny !== input.purchase_cost_cny
      ) {
        history.push({
          value_cny: prev.purchase_cost_cny,
          at: now,
          source: "manual-edit-previous",
        });
        detail = `采购价 ${prev.purchase_cost_cny} → ${input.purchase_cost_cny}（保留原值记录）`;
      }
      const next: CostBreakdown = {
        ...input,
        purchase_cost_history: history,
        updated_at: now,
      };
      if (idx >= 0) state.costs[idx] = next;
      else state.costs.push(next);
    },
    {
      actor: "供应链运营",
      action: "update",
      entity: "cost",
      entity_id: input.product_id,
      detail,
    },
  );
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
  const snap = getOrSeedHubState();
  const dup = snap.products.find(
    (p) => p.name_cn.trim().toLowerCase() === name_cn.toLowerCase(),
  );
  if (dup) {
    return {
      ok: false as const,
      error: `重复导入：已存在同名产品「${dup.name_cn}」（${dup.id}），原数据未覆盖`,
    };
  }
  let id = "";
  updateLocalHubState(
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
        image_ai_generated: false,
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
  return { ok: true as const, id };
}

export async function updateProductImageAction(input: {
  id: string;
  image_url: string;
  image_ai_generated: boolean;
}) {
  updateLocalHubState(
    (state) => {
      const product = state.products.find((p) => p.id === input.id);
      if (!product) throw new Error("产品不存在");
      product.image_url = input.image_url.trim();
      product.image_ai_generated = Boolean(input.image_ai_generated);
      product.updated_at = new Date().toISOString();
    },
    {
      actor: "供应链运营",
      action: "update",
      entity: "product_image",
      entity_id: input.id,
      detail: input.image_ai_generated
        ? "更新产品图片（已标记 AI 生成）"
        : "更新产品图片（实拍/非 AI）",
    },
  );
  return { ok: true as const };
}

function parseHubBackupRaw(raw: string):
  | { ok: true; state: HubState }
  | { ok: false; error: string } {
  let parsed: HubState;
  try {
    parsed = JSON.parse(raw) as HubState;
  } catch {
    return { ok: false, error: "JSON 解析失败" };
  }
  if (parsed?.version !== 1 || !Array.isArray(parsed.products)) {
    return { ok: false, error: "备份格式无效（需要 version:1 HubState）" };
  }
  return { ok: true, state: normalizeHubState(parsed) };
}

/**
 * Step 1 of restore: validate incoming JSON and build a mandatory pre-restore backup.
 * Does NOT write Hub state. Caller must download backupJson then confirm.
 */
export function prepareHubRestoreAction(raw: string):
  | {
      ok: true;
      backupJson: string;
      backupSource: "live" | "corrupt_raw";
      backupFilename: string;
      currentCounts: HubRecordCounts | null;
      incomingCounts: HubRecordCounts;
    }
  | { ok: false; error: string } {
  const parsed = parseHubBackupRaw(raw);
  if (!parsed.ok) return parsed;

  const backup = buildSafetyBackupJson();
  if (!backup.ok) {
    return {
      ok: false,
      error: `恢复前备份失败：${backup.error}。禁止继续恢复。`,
    };
  }

  return {
    ok: true,
    backupJson: backup.json,
    backupSource: backup.source,
    backupFilename: `chinasupply-hub-pre-restore-${new Date()
      .toISOString()
      .replace(/[:.]/g, "-")}.json`,
    currentCounts: backup.counts,
    incomingCounts: countHubRecords(parsed.state),
  };
}

/**
 * Step 2 of restore: only after backup was downloaded and user confirmed overwrite.
 * Uses force-save so corrupt recovery mode can be cleared intentionally.
 */
export function confirmHubRestoreAction(
  raw: string,
  opts: { backupDownloaded: boolean; overwriteConfirmed: boolean },
):
  | { ok: true; counts: HubRecordCounts }
  | { ok: false; error: string } {
  if (!opts.backupDownloaded) {
    return { ok: false, error: "须先成功下载当前数据备份，才能执行恢复" };
  }
  if (!opts.overwriteConfirmed) {
    return { ok: false, error: "须确认覆盖当前 localStorage 后才能执行恢复" };
  }
  const parsed = parseHubBackupRaw(raw);
  if (!parsed.ok) return parsed;

  // Re-check we can still produce a safety backup artifact (corrupt_raw counts).
  const backup = buildSafetyBackupJson();
  if (!backup.ok) {
    return {
      ok: false,
      error: `恢复前二次备份校验失败：${backup.error}。已中止恢复。`,
    };
  }

  forceSaveHubStateAfterRestore(parsed.state);
  return { ok: true, counts: countHubRecords(parsed.state) };
}

/** @deprecated Use prepareHubRestoreAction + confirmHubRestoreAction */
export function importHubBackupAction(_raw: string) {
  return {
    ok: false as const,
    error:
      "P0.5：禁止直接导入。请先 prepare（自动备份）并经用户确认后再 confirm 恢复。",
  };
}

export function exportHubBackupJson(): string {
  const backup = buildSafetyBackupJson();
  if (backup.ok) return backup.json;
  // Fallback only when empty first-run memory seed exists
  return JSON.stringify(getOrSeedHubState(), null, 2);
}

function csvEscape(v: string | boolean) {
  const s = String(v);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/** Internal/admin product CSV — includes approval flag; may include unapproved rows. */
export function exportProductsCsv(): string {
  const state = getOrSeedHubState();
  const header = [
    "id",
    "sku",
    "name_cn",
    "name_en",
    "category",
    "status",
    "image_url",
    "image_ai_generated",
    "approved_for_partner_catalog",
  ];
  const rows = state.products.map((p) =>
    [
      p.id,
      p.sku,
      p.name_cn,
      p.name_en,
      p.category,
      p.status,
      p.image_url,
      Boolean(p.image_ai_generated),
      p.approved_for_partner_catalog,
    ]
      .map(csvEscape)
      .join(","),
  );
  return [header.join(","), ...rows].join("\n");
}

/** Partner-facing CSV: approved products only; no purchase links. */
export function exportPartnerCatalogCsv(): string {
  return exportPartnerCatalogCsvRows(getOrSeedHubState().products);
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQ) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else if (ch === '"') {
        inQ = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQ = true;
    } else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

/**
 * Import products from CSV. Duplicate name_cn / id rows are skipped (no overwrite).
 * Missing name_cn rows are rejected. Does not auto-approve partner catalog.
 */
export function importProductsCsvAction(raw: string) {
  const text = raw.replace(/^\uFEFF/, "").trim();
  if (!text) return { ok: false as const, error: "CSV 为空" };
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) {
    return { ok: false as const, error: "CSV 至少需要表头与一行数据" };
  }
  const header = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const idx = (name: string) => header.indexOf(name);
  const nameIdx = idx("name_cn");
  if (nameIdx < 0) {
    return { ok: false as const, error: "缺少必填列 name_cn" };
  }
  let created = 0;
  let skipped = 0;
  const errors: string[] = [];
  updateLocalHubState(
    (state) => {
      for (let r = 1; r < lines.length; r++) {
        const cols = parseCsvLine(lines[r]);
        const name_cn = (cols[nameIdx] ?? "").trim();
        if (!name_cn) {
          errors.push(`第 ${r + 1} 行缺少 name_cn`);
          skipped += 1;
          continue;
        }
        const idCol = idx("id") >= 0 ? (cols[idx("id")] ?? "").trim() : "";
        if (idCol && state.products.some((p) => p.id === idCol)) {
          skipped += 1;
          continue;
        }
        if (
          state.products.some(
            (p) => p.name_cn.trim().toLowerCase() === name_cn.toLowerCase(),
          )
        ) {
          skipped += 1;
          continue;
        }
        const categoryRaw =
          idx("category") >= 0 ? (cols[idx("category")] ?? "").trim() : "Other";
        const category = (
          [
            "Wedding",
            "Home Decor",
            "Pet Memorial",
            "Jewelry",
            "Baby",
            "Wood Craft",
            "Other",
          ].includes(categoryRaw)
            ? categoryRaw
            : "Other"
        ) as ProductCategoryTag;
        const now = new Date().toISOString();
        const id = idCol || newId("prd");
        state.products.unshift({
          id,
          sku:
            (idx("sku") >= 0 ? cols[idx("sku")]?.trim() : "") ||
            `CSH-CSV-${Date.now().toString().slice(-4)}`,
          name_cn,
          name_en: idx("name_en") >= 0 ? (cols[idx("name_en")] ?? "").trim() : "",
          category,
          craft_notes: "",
          status: "待研究",
          supplier_ids: [],
          source_1688_url: "",
          purchase_link_internal: "",
          image_url:
            idx("image_url") >= 0 ? (cols[idx("image_url")] ?? "").trim() : "",
          image_ai_generated: false,
          materials: "",
          customization: "",
          packaging: "",
          approved_for_partner_catalog: false,
          verified_at: null,
          created_at: now,
          updated_at: now,
        });
        created += 1;
      }
    },
    {
      actor: "供应链运营",
      action: "import",
      entity: "product_csv",
      entity_id: "batch",
      detail: `CSV 导入产品：新建 ${created}，跳过 ${skipped}`,
    },
  );
  return { ok: true as const, created, skipped, errors };
}

export async function createEvidenceAction(input: {
  entity_type: EvidenceEntityType;
  entity_id: string;
  field: string;
  note: string;
  expires_at: string | null;
}) {
  const note = input.note.trim();
  const field = input.field.trim();
  const entity_id = input.entity_id.trim();
  if (!entity_id || !field || note.length < 4) {
    return { ok: false as const, error: "实体、字段与证据说明（≥4字）必填" };
  }
  let id = "";
  updateLocalHubState(
    (state) => {
      id = newId("evd");
      state.evidences.unshift({
        id,
        entity_type: input.entity_type,
        entity_id,
        field,
        note,
        status: "待审",
        expires_at: input.expires_at || null,
        created_at: new Date().toISOString(),
        reviewed_at: null,
        reviewed_by: null,
      });
    },
    {
      actor: "供应链运营",
      action: "create",
      entity: "evidence",
      entity_id: id,
      detail: `提交证据 ${input.entity_type}/${entity_id} · ${field}`,
    },
  );
  return { ok: true as const, id };
}

export async function reviewEvidenceAction(input: {
  id: string;
  status: Extract<EvidenceStatus, "已通过" | "已驳回">;
}) {
  updateLocalHubState(
    (state) => {
      const row = state.evidences.find((e) => e.id === input.id);
      if (!row) throw new Error("证据不存在");
      row.status = input.status;
      row.reviewed_at = new Date().toISOString();
      row.reviewed_by = state.settings.operator_name;
    },
    {
      actor: "供应链运营",
      action: "approve",
      entity: "evidence",
      entity_id: input.id,
      detail: `证据审核 → ${input.status}`,
    },
  );
  return { ok: true as const };
}

export async function deleteProductAction(id: string) {
  updateLocalHubState(
    (state) => {
      const before = state.products.length;
      state.products = state.products.filter((p) => p.id !== id);
      if (state.products.length === before) throw new Error("产品不存在");
      state.costs = state.costs.filter((c) => c.product_id !== id);
    },
    {
      actor: "供应链运营",
      action: "delete",
      entity: "product",
      entity_id: id,
      detail: `删除产品 ${id}`,
    },
  );
  return { ok: true as const };
}

export async function convertLeadToCustomerAction(leadId: string) {
  updateLocalHubState(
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
        whatsapp: lead.whatsapp || (isEmail ? "" : lead.contact),
        email: lead.email || (isEmail ? lead.contact : ""),
        country: lead.country || "",
        etsy_shop_url: lead.etsy_shop_url || "",
        main_categories: [],
        product_needs: lead.message,
        stage: "线索",
        tags: [],
        source: lead.channel,
        catalog_link_viewed: lead.catalog_link || "",
        survey_answers: lead.survey_raw || "",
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
  return { ok: true as const };
}

export async function setCustomerConsentAction(input: {
  customer_id: string;
  marketing_consent: boolean;
  unsubscribed?: boolean;
}) {
  updateLocalHubState(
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
  return { ok: true as const };
}

export async function addCommunicationAction(input: {
  customer_id: string;
  channel: "WhatsApp" | "Email" | "其他";
  summary: string;
}) {
  const summary = input.summary.trim();
  if (!summary) return { ok: false as const, error: "沟通摘要不能为空" };
  updateLocalHubState(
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
  return { ok: true as const };
}

export async function createCatalogPushAction(input: {
  customer_id: string;
  channel: "WhatsApp" | "Email";
}) {
  const state = getOrSeedHubState();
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
  updateLocalHubState(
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
  return { ok: true as const, count: matched.length };
}

export async function updateSettingsAction(input: {
  operator_name: string;
  fx_cny_to_usd: number;
  require_inquiry_approval: boolean;
  require_marketing_consent: boolean;
}) {
  updateLocalHubState(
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
  updateLocalHubState(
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
  return { ok: true as const };
}

/** Paste ~20 1688 URLs → create products + pending AI inquiry drafts (never auto-send). */
export function import1688LinksAsInquiryBatchAction(input: {
  raw: string;
  category: ProductCategoryTag;
  customization?: string;
  max?: number;
}) {
  const max = Math.min(Math.max(input.max ?? 20, 1), 40);
  const urls = Array.from(
    new Set(
      (input.raw.match(/https?:\/\/[^\s<>"']+/gi) || [])
        .map((u) => u.replace(/[),.;]+$/, ""))
        .filter((u) => /1688\.com|alibaba\.com/i.test(u)),
    ),
  ).slice(0, max);

  if (!urls.length) {
    return {
      ok: false as const,
      error:
        "未识别到 1688/Alibaba 链接。请粘贴采购助手选出的商品链接（约 20 条）。",
    };
  }

  let createdProducts = 0;
  let createdInquiries = 0;
  const productIds: string[] = [];

  updateLocalHubState(
    (state) => {
      const supplier =
        state.suppliers.find((s) => s.verified) || state.suppliers[0];
      if (!supplier) throw new Error("请先至少创建一名供应商");

      const now = new Date().toISOString();
      urls.forEach((url, index) => {
        const existing = state.products.find(
          (p) => p.source_1688_url === url || p.purchase_link_internal === url,
        );
        let product = existing;
        if (!product) {
          const id = newId("prd");
          product = {
            id,
            sku: `CSH-1688-${Date.now().toString(36).slice(-4)}-${index + 1}`,
            name_cn: `1688候选 ${index + 1}`,
            name_en: `1688 candidate ${index + 1}`,
            category: input.category,
            craft_notes: "由采购助手链接导入，待询盘核实。",
            status: "询盘中",
            supplier_ids: [supplier.id],
            source_1688_url: url,
            purchase_link_internal: url,
            image_url: "",
            image_ai_generated: false,
            materials: "",
            customization: input.customization?.trim() || "",
            packaging: "",
            approved_for_partner_catalog: false,
            verified_at: null,
            created_at: now,
            updated_at: now,
            catalog_status: "未提交",
            public_teaser: false,
          };
          state.products.unshift(product);
          createdProducts += 1;
        }
        productIds.push(product.id);

        const body = draftInquiryBody({
          product,
          supplier,
          customization: input.customization,
        });
        state.inquiries.unshift({
          id: newId("inq"),
          product_id: product.id,
          supplier_id: supplier.id,
          subject: `${product.name_cn} · 目录询盘`,
          body: `${body}\n\n1688 链接：${url}\n请提供：产品图册/POD 样例、规格表、可定制项、MOQ、交期、出厂价。`,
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
          created_at: now,
          updated_at: now,
        });
        createdInquiries += 1;
      });
    },
    {
      actor: "供应链运营",
      action: "import",
      entity: "1688_link_batch",
      entity_id: input.category,
      detail: `导入 ${urls.length} 条链接 → 新品 ${createdProducts} · 询盘 ${createdInquiries}（不自动发送）`,
    },
  );

  return {
    ok: true as const,
    urls: urls.length,
    createdProducts,
    createdInquiries,
    productIds,
  };
}

const ARCHIVE_DATA_URL_MAX_BYTES = 1_200_000;

/** Persist an uploaded/pasted catalog submission into local archives. */
export function archiveCatalogSubmissionAction(input: {
  filename: string;
  mime: string;
  size_bytes: number;
  format: import("@/lib/hub/types").CatalogArchive["format"];
  extracted_text: string;
  candidate_count: number;
  recommend_count: number;
  reject_count: number;
  pending_count: number;
  file_data_url?: string | null;
  notes?: string;
}) {
  const id = newId("carch");
  const text = (input.extracted_text || "").slice(0, 80_000);
  let file_data_url: string | null = null;
  if (
    input.file_data_url &&
    input.size_bytes > 0 &&
    input.size_bytes <= ARCHIVE_DATA_URL_MAX_BYTES
  ) {
    file_data_url = input.file_data_url;
  }

  updateLocalHubState(
    (state) => {
      if (!Array.isArray(state.catalog_archives)) state.catalog_archives = [];
      state.catalog_archives.unshift({
        id,
        filename: input.filename.trim() || "catalog",
        mime: input.mime || "application/octet-stream",
        size_bytes: input.size_bytes || 0,
        format: input.format,
        uploaded_at: new Date().toISOString(),
        extracted_text: text,
        candidate_count: input.candidate_count,
        recommend_count: input.recommend_count,
        reject_count: input.reject_count,
        pending_count: input.pending_count,
        file_data_url,
        notes: input.notes?.trim() || "",
      });
      // keep last 40 archives
      state.catalog_archives = state.catalog_archives.slice(0, 40);
    },
    {
      actor: "供应链运营",
      action: "import",
      entity: "catalog_archive",
      entity_id: id,
      detail: `存档目录 ${input.filename}（候选 ${input.candidate_count}，推荐 ${input.recommend_count}）`,
    },
  );

  return { ok: true as const, id };
}

export function importScreenedCatalogCandidatesAction(input: {
  rows: Array<{
    name_cn: string;
    name_en: string;
    category: ProductCategoryTag;
    source_1688_url: string;
    image_url: string;
    notes: string;
    accept: boolean;
  }>;
}) {
  const accepted = input.rows.filter((r) => r.accept && r.name_cn.trim());
  if (!accepted.length) {
    return { ok: false as const, error: "请至少勾选一条「推荐」候选再入库" };
  }

  let created = 0;
  updateLocalHubState(
    (state) => {
      const now = new Date().toISOString();
      for (const row of accepted) {
        const dup = state.products.find(
          (p) =>
            (row.source_1688_url &&
              p.source_1688_url === row.source_1688_url) ||
            p.name_cn === row.name_cn.trim(),
        );
        if (dup) continue;
        state.products.unshift({
          id: newId("prd"),
          sku: `CSH-IN-${Date.now().toString(36).slice(-5)}-${created + 1}`,
          name_cn: row.name_cn.trim(),
          name_en: row.name_en.trim(),
          category: row.category,
          craft_notes: row.notes || "目录入库·Etsy适合度筛选通过，待核实。",
          status: "待核实",
          supplier_ids: [],
          source_1688_url: row.source_1688_url.trim(),
          purchase_link_internal: row.source_1688_url.trim(),
          image_url: row.image_url.trim(),
          image_ai_generated: false,
          materials: "",
          customization: "",
          packaging: "",
          approved_for_partner_catalog: false,
          verified_at: null,
          created_at: now,
          updated_at: now,
          catalog_status: "未提交",
          image_source_note: row.notes.includes("POD") ? "POD/样册图" : "",
          public_teaser: false,
        });
        created += 1;
      }
    },
    {
      actor: "供应链运营",
      action: "import",
      entity: "catalog_intake",
      entity_id: "batch",
      detail: `目录入库 ${created} 条（跳过重复）`,
    },
  );

  return { ok: true as const, created, skipped: accepted.length - created };
}

/** Cooperation survey → lead + optional immediate customer CRM record. */
export function submitCooperationSurveyAction(input: {
  name: string;
  whatsapp: string;
  email: string;
  country: string;
  etsy_shop_url: string;
  catalog_link: string;
  categories: ProductCategoryTag[];
  monthly_orders: string;
  needs: string;
  marketing_consent: boolean;
  create_customer: boolean;
}):
  | { ok: true; leadId: string; customerId: string | null }
  | { ok: false; error: string } {
  const name = input.name.trim();
  if (!name) return { ok: false, error: "请填写店铺/联系人名称" };
  if (!input.whatsapp.trim() && !input.email.trim()) {
    return { ok: false, error: "请至少填写 WhatsApp 或邮箱" };
  }

  const contact = input.whatsapp.trim() || input.email.trim();
  const survey_raw = [
    `国家: ${input.country.trim() || "未填"}`,
    `月单量: ${input.monthly_orders.trim() || "未填"}`,
    `类目: ${input.categories.join(", ") || "未填"}`,
    `需求: ${input.needs.trim() || "未填"}`,
    `目录链接: ${input.catalog_link.trim() || "未填"}`,
  ].join("\n");

  let leadId = "";
  let customerId: string | null = null;

  updateLocalHubState(
    (state) => {
      const now = new Date().toISOString();
      leadId = newId("lead");
      state.leads.unshift({
        id: leadId,
        name,
        contact,
        channel: "WhatsApp主动咨询",
        campaign: "合作问卷",
        message: input.needs.trim() || "合作问卷提交",
        customer_id: null,
        created_at: now,
        email: input.email.trim(),
        country: input.country.trim(),
        whatsapp: input.whatsapp.trim(),
        etsy_shop_url: input.etsy_shop_url.trim(),
        catalog_link: input.catalog_link.trim(),
        survey_raw,
      });

      if (input.create_customer) {
        customerId = `CUS-${Math.floor(10000 + Math.random() * 89999)}`;
        state.customers.unshift({
          customer_id: customerId,
          name,
          whatsapp: input.whatsapp.trim(),
          email: input.email.trim(),
          country: input.country.trim(),
          etsy_shop_url: input.etsy_shop_url.trim(),
          main_categories: input.categories,
          product_needs: input.needs.trim(),
          stage: "首次沟通",
          tags: [...input.categories],
          source: "WhatsApp主动咨询",
          catalog_link_viewed: input.catalog_link.trim(),
          survey_answers: survey_raw,
          first_contact_at: now,
          last_contact_at: now,
          next_follow_up_at: null,
          marketing_consent: Boolean(input.marketing_consent),
          unsubscribed: false,
          notes: "来自合作问卷登记",
          created_at: now,
          updated_at: now,
        });
        const lead = state.leads.find((l) => l.id === leadId);
        if (lead) lead.customer_id = customerId;
      }
    },
    {
      actor: "获客运营",
      action: "create",
      entity: "cooperation_survey",
      entity_id: leadId,
      detail: `合作问卷：${name}${customerId ? ` → 客户 ${customerId}` : ""}`,
    },
  );

  return { ok: true, leadId, customerId };
}

/** Create FB ad draft from listed partner-catalog products + creative brief. */
export async function createFacebookAdFromCatalogAction(input: {
  category: ProductCategoryTag | "全部";
  product_ids?: string[];
  campaign?: string;
}) {
  const state = getOrSeedHubState();
  const listed = state.products.filter((p) => {
    const status =
      p.catalog_status ??
      (p.approved_for_partner_catalog ? "已上架" : "未提交");
    const okStatus =
      status === "已上架" ||
      status === "已批准" ||
      p.status === "可上架";
    const okCat = input.category === "全部" || p.category === input.category;
    const okId =
      !input.product_ids?.length || input.product_ids.includes(p.id);
    return okStatus && okCat && okId;
  });
  const pick = listed.slice(0, 6);
  if (!pick.length) {
    return {
      ok: false as const,
      error:
        "没有已批准/已上架的目录产品。请先在合作目录上架后再生成广告。",
    };
  }
  const category = (
    input.category === "全部" ? pick[0].category : input.category
  ) as ProductCategoryTag;
  const title = `Etsy sellers · ${category} wholesale catalog`;
  const brief = [
    "Attract Etsy sellers to partner on ready wholesale assortment.",
    `Products: ${pick.map((p) => p.name_en || p.name_cn).join(" · ")}`,
    "No fabricated reviews. CTA: WhatsApp survey + catalog link.",
  ].join("\n");

  return createAdAssetAction({
    platform: "Facebook",
    title,
    category,
    product_ids: pick.map((p) => p.id),
    brief,
    campaign:
      input.campaign?.trim() ||
      `FB-${category}-${new Date().toISOString().slice(0, 10)}`,
  });
}

/** Replace or merge a supply-store product import + rebuild shop templates. */
export function importSupplyProductsAction(input: {
  products: SupplyListProduct[];
  mode: "replace_batch" | "append";
  shop_label?: string;
}) {
  const rows = input.products.filter((p) => p.title?.trim());
  if (!rows.length) {
    return { ok: false as const, error: "没有可导入的产品行" };
  }

  let saved = 0;
  updateLocalHubState(
    (state) => {
      if (!Array.isArray(state.supply_products)) state.supply_products = [];
      if (!Array.isArray(state.shop_templates)) state.shop_templates = [];

      if (input.mode === "replace_batch") {
        const batchIds = new Set(rows.map((r) => r.batch_id));
        state.supply_products = state.supply_products.filter(
          (p) => !batchIds.has(p.batch_id),
        );
      }

      const byOffer = new Set(
        state.supply_products
          .map((p) => p.offer_id || p.offer_url)
          .filter(Boolean),
      );
      for (const row of rows) {
        const key = row.offer_id || row.offer_url;
        if (key && byOffer.has(key)) continue;
        if (key) byOffer.add(key);
        state.supply_products.unshift(row);
        saved += 1;
      }
      // Cap local storage pressure
      state.supply_products = state.supply_products.slice(0, 5000);
      state.shop_templates = buildShopTemplates(state.supply_products);
    },
    {
      actor: "供应链运营",
      action: "import",
      entity: "supply_product",
      entity_id: rows[0]?.batch_id || "batch",
      detail: `导入供应链产品 ${rows.length} 行（店铺 ${input.shop_label || rows[0]?.shop_label || ""}）`,
    },
  );

  return { ok: true as const, saved, total: rows.length };
}

export function clearSupplyProductsAction() {
  updateLocalHubState(
    (state) => {
      state.supply_products = [];
      state.shop_templates = [];
    },
    {
      actor: "供应链运营",
      action: "delete",
      entity: "supply_product",
      entity_id: "all",
      detail: "清空产品列表与店铺模板",
    },
  );
  return { ok: true as const };
}

export function rebuildShopTemplatesAction() {
  let count = 0;
  updateLocalHubState(
    (state) => {
      const products = state.supply_products ?? [];
      state.shop_templates = buildShopTemplates(products);
      count = state.shop_templates.length;
    },
    {
      actor: "供应链运营",
      action: "update",
      entity: "shop_template",
      entity_id: "rebuild",
      detail: "按三级类目+工艺重建店铺模板",
    },
  );
  return { ok: true as const, count };
}
