"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import {
  revokeCatalogGrantAction,
  setCatalogPublishStatusAction,
  updatePartnerCatalogProductAction,
  updateQuoteRequestStatusAction,
  upsertCatalogGrantAction,
} from "@/app/actions/partnerCatalogActions";
import { useHubState } from "@/app/hub/use-hub-state";
import {
  CATALOG_PUBLISH_STATUSES,
  PARTNER_DEV_TYPES,
  defaultCatalogFields,
} from "@/lib/hub/partner-catalog";
import type {
  CatalogPublishStatus,
  HubProduct,
  PartnerDevType,
  ProductCategoryTag,
  QuoteRequestStatus,
} from "@/lib/hub/types";
import { Badge, EmptyState, PageHeader, PRODUCT_CATEGORIES } from "../ui";

type Tab = "products" | "grants" | "quotes" | "downloads";

export default function AdminCatalogClient() {
  const state = useHubState();
  const [pending, startTransition] = useTransition();
  const [tab, setTab] = useState<Tab>("products");
  const [message, setMessage] = useState("");
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<ProductCategoryTag | "全部">("全部");
  const [devType, setDevType] = useState<PartnerDevType | "全部">("全部");
  const [pubStatus, setPubStatus] = useState<CatalogPublishStatus | "全部">(
    "全部",
  );
  const [selected, setSelected] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const products = useMemo(() => {
    return state.products
      .map(defaultCatalogFields)
      .filter((p) => {
        const qq = q.trim().toLowerCase();
        const matchQ =
          !qq ||
          p.name_cn.toLowerCase().includes(qq) ||
          p.name_en.toLowerCase().includes(qq) ||
          p.id.toLowerCase().includes(qq) ||
          p.sku.toLowerCase().includes(qq);
        const matchC = category === "全部" || p.category === category;
        const matchD = devType === "全部" || p.dev_type === devType;
        const matchS =
          pubStatus === "全部" || p.catalog_status === pubStatus;
        return matchQ && matchC && matchD && matchS;
      });
  }, [state.products, q, category, devType, pubStatus]);

  const editing = editingId
    ? defaultCatalogFields(
        state.products.find((p) => p.id === editingId) as HubProduct,
      )
    : null;

  function flash(text: string) {
    setMessage(text);
  }

  function toggleSelect(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function batchStatus(status: CatalogPublishStatus) {
    if (selected.length === 0) {
      flash("请先勾选产品");
      return;
    }
    startTransition(async () => {
      const res = await setCatalogPublishStatusAction({
        ids: selected,
        status,
      });
      flash(
        `已更新 ${res.updated} 条 → ${status}${
          res.errors.length ? `；失败：${res.errors.join("；")}` : ""
        }`,
      );
      setSelected([]);
    });
  }

  return (
    <div className="hub-panel">
      <PageHeader
        title="合作产品目录 · 管理端"
        lede="对外卖家请用 /partner/catalog（服务端会话）。审批闸门在 /api/hub/admin/*。Product_ID 与业务库共用。"
        action={
          <Link
            href="/partner/catalog"
            className="hub-btn hub-link-btn"
            target="_blank"
          >
            打开卖家目录(服务端)
          </Link>
        }
      />

      <div className="hub-warn-banner" role="alert">
        <strong>服务端审批闸门已上线</strong>
        <p>
          真正上架/授权以服务端 <code>.data</code> store 为准。localStorage 篡改
          approved 不会改变 API 结果。TEST：admin@test.local / TestAdmin!234
        </p>
      </div>

      <ServerAuthPanel />

      <div className="hub-btn-row" style={{ marginBottom: "1rem" }}>
        {(
          [
            ["products", "产品列表"],
            ["grants", "客户授权"],
            ["quotes", "报价申请"],
            ["downloads", "下载记录"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? "hub-btn" : "hub-btn hub-btn-ghost"}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {message ? <p className="hub-toast">{message}</p> : null}

      {tab === "products" ? (
        <div className="hub-stack">
          <section className="hub-block">
            <div className="hub-grid-2">
              <label className="hub-field">
                <span>搜索名称 / Product_ID</span>
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="名称或 ID"
                />
              </label>
              <label className="hub-field">
                <span>分类</span>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ProductCategoryTag | "全部")
                  }
                >
                  <option value="全部">全部</option>
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="hub-field">
                <span>开发类型</span>
                <select
                  value={devType}
                  onChange={(e) =>
                    setDevType(e.target.value as PartnerDevType | "全部")
                  }
                >
                  <option value="全部">全部</option>
                  {PARTNER_DEV_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label className="hub-field">
                <span>审核/上架状态</span>
                <select
                  value={pubStatus}
                  onChange={(e) =>
                    setPubStatus(
                      e.target.value as CatalogPublishStatus | "全部",
                    )
                  }
                >
                  <option value="全部">全部</option>
                  {CATALOG_PUBLISH_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="hub-btn-row">
              <button
                type="button"
                className="hub-btn hub-btn-ghost"
                disabled={pending || selected.length === 0}
                onClick={() => batchStatus("待审核")}
              >
                批量提交审核
              </button>
              <button
                type="button"
                className="hub-btn"
                disabled={pending || selected.length === 0}
                onClick={() => batchStatus("已批准")}
              >
                批量批准
              </button>
              <button
                type="button"
                className="hub-btn"
                disabled={pending || selected.length === 0}
                onClick={() => batchStatus("已上架")}
              >
                批量上架
              </button>
              <button
                type="button"
                className="hub-btn hub-btn-ghost"
                disabled={pending || selected.length === 0}
                onClick={() => batchStatus("已暂停")}
              >
                批量暂停
              </button>
              <button
                type="button"
                className="hub-btn hub-btn-ghost"
                disabled={pending || selected.length === 0}
                onClick={() => batchStatus("未提交")}
              >
                取消展示
              </button>
            </div>
          </section>

          <section className="hub-block">
            <div className="hub-table-wrap">
              <table className="hub-table">
                <thead>
                  <tr>
                    <th></th>
                    <th>Product_ID</th>
                    <th>名称</th>
                    <th>类型</th>
                    <th>生命周期</th>
                    <th>目录状态</th>
                    <th>公开预览</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selected.includes(p.id)}
                          onChange={() => toggleSelect(p.id)}
                          aria-label={`选择 ${p.id}`}
                        />
                      </td>
                      <td className="mono">{p.id}</td>
                      <td>
                        <strong>{p.name_cn}</strong>
                        <div className="hub-meta">{p.name_en}</div>
                      </td>
                      <td>
                        <Badge>{p.dev_type}</Badge>
                      </td>
                      <td>
                        <Badge>{p.status}</Badge>
                      </td>
                      <td>
                        <Badge
                          tone={
                            p.catalog_status === "已上架"
                              ? "ok"
                              : p.catalog_status === "已批准"
                                ? "accent"
                                : "neutral"
                          }
                        >
                          {p.catalog_status}
                        </Badge>
                      </td>
                      <td>{p.public_teaser ? "是" : "否"}</td>
                      <td>
                        <button
                          type="button"
                          className="hub-btn hub-btn-sm hub-btn-ghost"
                          onClick={() => setEditingId(p.id)}
                        >
                          编辑资料
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {products.length === 0 ? (
              <EmptyState>无匹配产品</EmptyState>
            ) : null}
          </section>

          {editing ? (
            <PartnerProductEditor
              key={editing.id}
              product={editing}
              pending={pending}
              onSave={(patch) => {
                startTransition(async () => {
                  await updatePartnerCatalogProductAction({
                    id: editing.id,
                    ...patch,
                  });
                  flash(`已保存 ${editing.id}`);
                });
              }}
              onStatus={(status) => {
                startTransition(async () => {
                  const res = await setCatalogPublishStatusAction({
                    ids: [editing.id],
                    status,
                  });
                  flash(
                    res.errors.length
                      ? res.errors.join("；")
                      : `状态 → ${status}`,
                  );
                });
              }}
              onClose={() => setEditingId(null)}
            />
          ) : null}
        </div>
      ) : null}

      {tab === "grants" ? (
        <GrantsPanel
          pending={pending}
          onFlash={flash}
          startTransition={startTransition}
        />
      ) : null}

      {tab === "quotes" ? (
        <QuotesPanel
          pending={pending}
          onFlash={flash}
          startTransition={startTransition}
        />
      ) : null}

      {tab === "downloads" ? <DownloadsPanel /> : null}
    </div>
  );
}

function PartnerProductEditor({
  product,
  pending,
  onSave,
  onStatus,
  onClose,
}: {
  product: HubProduct;
  pending: boolean;
  onSave: (patch: Partial<HubProduct>) => void;
  onStatus: (s: CatalogPublishStatus) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState(() => defaultCatalogFields(product));

  function set<K extends keyof HubProduct>(key: K, value: HubProduct[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  return (
    <section className="hub-block hub-stack">
      <div className="hub-row-between">
        <h2 className="hub-block-title">
          编辑展示资料 · {form.id}
        </h2>
        <button type="button" className="hub-btn hub-btn-ghost" onClick={onClose}>
          关闭
        </button>
      </div>
      <p className="hub-muted">
        未核实字段请留空或在卖家端显示为 Pending verification。禁止填写虚假采购价。
      </p>
      <div className="hub-grid-2">
        <label className="hub-field">
          <span>中文名</span>
          <input
            value={form.name_cn}
            onChange={(e) => set("name_cn", e.target.value)}
          />
        </label>
        <label className="hub-field">
          <span>英文名</span>
          <input
            value={form.name_en}
            onChange={(e) => set("name_en", e.target.value)}
          />
        </label>
        <label className="hub-field">
          <span>开发类型</span>
          <select
            value={form.dev_type}
            onChange={(e) => set("dev_type", e.target.value as PartnerDevType)}
          >
            {PARTNER_DEV_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="hub-field">
          <span>细分类</span>
          <input
            value={form.subcategory || ""}
            onChange={(e) => set("subcategory", e.target.value)}
          />
        </label>
        <label className="hub-field">
          <span>主图 URL</span>
          <input
            value={form.image_url}
            onChange={(e) => set("image_url", e.target.value)}
          />
        </label>
        <label className="hub-field">
          <span>图集 URLs（逗号分隔）</span>
          <input
            value={(form.gallery_urls || []).join(", ")}
            onChange={(e) =>
              set(
                "gallery_urls",
                e.target.value
                  .split(/[,，]/)
                  .map((x) => x.trim())
                  .filter(Boolean),
              )
            }
          />
        </label>
        <label className="hub-field">
          <span>视频链接</span>
          <input
            value={form.video_url || ""}
            onChange={(e) => set("video_url", e.target.value)}
          />
        </label>
        <label className="hub-field">
          <span>图片来源说明</span>
          <input
            value={form.image_source_note || ""}
            onChange={(e) => set("image_source_note", e.target.value)}
          />
        </label>
        <label className="hub-field">
          <span>材质</span>
          <input
            value={form.materials}
            onChange={(e) => set("materials", e.target.value)}
          />
        </label>
        <label className="hub-field">
          <span>工艺</span>
          <input
            value={form.craft_notes}
            onChange={(e) => set("craft_notes", e.target.value)}
          />
        </label>
        <label className="hub-field">
          <span>规格</span>
          <input
            value={form.specs || ""}
            onChange={(e) => set("specs", e.target.value)}
          />
        </label>
        <label className="hub-field">
          <span>重量 g</span>
          <input
            type="number"
            value={form.weight_g ?? ""}
            onChange={(e) =>
              set(
                "weight_g",
                e.target.value === "" ? null : Number(e.target.value),
              )
            }
          />
        </label>
        <label className="hub-field">
          <span>包装</span>
          <input
            value={form.packaging}
            onChange={(e) => set("packaging", e.target.value)}
          />
        </label>
        <label className="hub-field">
          <span>包装尺寸</span>
          <input
            value={form.packaging_dims || ""}
            onChange={(e) => set("packaging_dims", e.target.value)}
          />
        </label>
        <label className="hub-field">
          <span>定制选项</span>
          <input
            value={form.customization}
            onChange={(e) => set("customization", e.target.value)}
          />
        </label>
        <label className="hub-field">
          <span>MOQ（核实后）</span>
          <input
            type="number"
            value={form.moq ?? ""}
            onChange={(e) =>
              set("moq", e.target.value === "" ? null : Number(e.target.value))
            }
          />
        </label>
        <label className="hub-field">
          <span>生产周期天</span>
          <input
            type="number"
            value={form.lead_days ?? ""}
            onChange={(e) =>
              set(
                "lead_days",
                e.target.value === "" ? null : Number(e.target.value),
              )
            }
          />
        </label>
        <label className="hub-field">
          <span>发货方式</span>
          <input
            value={form.shipping_methods || ""}
            onChange={(e) => set("shipping_methods", e.target.value)}
          />
        </label>
      </div>
      <label className="hub-field">
        <span>产品特色</span>
        <textarea
          rows={2}
          value={form.highlights || ""}
          onChange={(e) => set("highlights", e.target.value)}
        />
      </label>
      <label className="hub-field">
        <span>英文描述</span>
        <textarea
          rows={3}
          value={form.description_en || ""}
          onChange={(e) => set("description_en", e.target.value)}
        />
      </label>
      <label className="hub-field">
        <span>Etsy 场景</span>
        <textarea
          rows={2}
          value={form.etsy_use_cases || ""}
          onChange={(e) => set("etsy_use_cases", e.target.value)}
        />
      </label>
      <label className="hub-field">
        <span>Etsy 上架建议</span>
        <textarea
          rows={2}
          value={form.etsy_listing_tips || ""}
          onChange={(e) => set("etsy_listing_tips", e.target.value)}
        />
      </label>
      <label className="hub-check">
        <input
          type="checkbox"
          checked={Boolean(form.image_ai_generated)}
          onChange={(e) => set("image_ai_generated", e.target.checked)}
        />
        AI 生成图（必须标记）
      </label>
      <label className="hub-check">
        <input
          type="checkbox"
          checked={Boolean(form.public_teaser)}
          onChange={(e) => set("public_teaser", e.target.checked)}
        />
        允许 Public Visitor 预览卡片（仍非完整资料）
      </label>
      <div className="hub-btn-row">
        <button
          type="button"
          className="hub-btn"
          disabled={pending}
          onClick={() => onSave(form)}
        >
          保存资料
        </button>
        <button
          type="button"
          className="hub-btn hub-btn-ghost"
          disabled={pending}
          onClick={() => onStatus("待审核")}
        >
          提交审核
        </button>
        <button
          type="button"
          className="hub-btn hub-btn-ghost"
          disabled={pending}
          onClick={() => onStatus("已批准")}
        >
          批准
        </button>
        <button
          type="button"
          className="hub-btn hub-btn-ghost"
          disabled={pending}
          onClick={() => onStatus("已上架")}
        >
          上架
        </button>
        <button
          type="button"
          className="hub-btn hub-btn-ghost"
          disabled={pending}
          onClick={() => onStatus("已暂停")}
        >
          暂停
        </button>
      </div>
      <p className="hub-meta">
        核实状态：{form.verified_at ? `已核实 ${form.verified_at}` : "待核实"} ·
        生命周期 {form.status} · 目录 {form.catalog_status}
      </p>
    </section>
  );
}

function GrantsPanel({
  pending,
  onFlash,
  startTransition,
}: {
  pending: boolean;
  onFlash: (s: string) => void;
  startTransition: (fn: () => void) => void;
}) {
  const state = useHubState();
  const [customerId, setCustomerId] = useState(
    state.customers[0]?.customer_id ?? "",
  );
  const [productIds, setProductIds] = useState("");
  const [categories, setCategories] = useState<ProductCategoryTag[]>([]);
  const [expires, setExpires] = useState("2099-12-31");
  const [notes, setNotes] = useState("TEST grant");

  function toggleCat(c: ProductCategoryTag) {
    setCategories((prev) =>
      prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c],
    );
  }

  return (
    <div className="hub-stack">
      <section className="hub-block hub-form">
        <h2 className="hub-block-title">新建 / 追加授权</h2>
        <label className="hub-field">
          <span>客户 Customer_ID</span>
          <select
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
          >
            {state.customers.map((c) => (
              <option key={c.customer_id} value={c.customer_id}>
                {c.name} ({c.customer_id})
              </option>
            ))}
          </select>
        </label>
        <label className="hub-field">
          <span>产品 ID（逗号分隔）</span>
          <input
            value={productIds}
            onChange={(e) => setProductIds(e.target.value)}
            placeholder="prd-wed-01, prd-wed-05"
          />
        </label>
        <div className="hub-chip-list">
          {PRODUCT_CATEGORIES.map((c) => (
            <label key={c} className="hub-check">
              <input
                type="checkbox"
                checked={categories.includes(c)}
                onChange={() => toggleCat(c)}
              />
              {c}
            </label>
          ))}
        </div>
        <label className="hub-field">
          <span>有效期</span>
          <input
            type="date"
            value={expires}
            onChange={(e) => setExpires(e.target.value)}
          />
        </label>
        <label className="hub-field">
          <span>备注</span>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        <button
          type="button"
          className="hub-btn"
          disabled={pending || !customerId}
          onClick={() =>
            startTransition(async () => {
              const res = await upsertCatalogGrantAction({
                customer_id: customerId,
                product_ids: productIds
                  .split(/[,，]/)
                  .map((x) => x.trim())
                  .filter(Boolean),
                category_tags: categories,
                expires_at: expires
                  ? new Date(expires).toISOString()
                  : null,
                notes,
                revoked: false,
              });
              onFlash(`已保存授权 ${res.id}`);
            })
          }
        >
          保存授权
        </button>
      </section>
      <section className="hub-block">
        <div className="hub-table-wrap">
          <table className="hub-table">
            <thead>
              <tr>
                <th>授权 ID</th>
                <th>客户</th>
                <th>产品</th>
                <th>分类</th>
                <th>有效期</th>
                <th>状态</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {(state.catalog_grants ?? []).map((g) => (
                <tr key={g.id}>
                  <td className="mono">{g.id}</td>
                  <td>{g.customer_id}</td>
                  <td>{g.product_ids.join(", ") || "—"}</td>
                  <td>{g.category_tags.join(", ") || "—"}</td>
                  <td>
                    {g.expires_at
                      ? new Date(g.expires_at).toLocaleDateString("zh-CN")
                      : "—"}
                  </td>
                  <td>
                    <Badge tone={g.revoked ? "warn" : "ok"}>
                      {g.revoked ? "已取消" : "有效"}
                    </Badge>
                  </td>
                  <td>
                    {!g.revoked ? (
                      <button
                        type="button"
                        className="hub-btn hub-btn-sm hub-btn-ghost"
                        disabled={pending}
                        onClick={() =>
                          startTransition(async () => {
                            await revokeCatalogGrantAction(g.id);
                            onFlash(`已取消 ${g.id}`);
                          })
                        }
                      >
                        取消授权
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function QuotesPanel({
  pending,
  onFlash,
  startTransition,
}: {
  pending: boolean;
  onFlash: (s: string) => void;
  startTransition: (fn: () => void) => void;
}) {
  const state = useHubState();
  const rows = state.quote_requests ?? [];
  return (
    <section className="hub-block">
      <h2 className="hub-block-title">卖家报价申请</h2>
      {rows.length === 0 ? (
        <EmptyState>暂无报价申请</EmptyState>
      ) : (
        <div className="hub-table-wrap">
          <table className="hub-table">
            <thead>
              <tr>
                <th>Quote_Request_ID</th>
                <th>产品</th>
                <th>客户</th>
                <th>数量</th>
                <th>联系方式</th>
                <th>状态</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((q) => (
                <tr key={q.id}>
                  <td className="mono">{q.id}</td>
                  <td>{q.product_id}</td>
                  <td>{q.customer_id || "—"}</td>
                  <td>{q.qty}</td>
                  <td>{q.contact}</td>
                  <td>
                    <Badge>{q.status}</Badge>
                  </td>
                  <td>
                    <select
                      disabled={pending}
                      value={q.status}
                      onChange={(e) =>
                        startTransition(async () => {
                          await updateQuoteRequestStatusAction({
                            id: q.id,
                            status: e.target.value as QuoteRequestStatus,
                          });
                          onFlash(`${q.id} → ${e.target.value}`);
                        })
                      }
                    >
                      {(["待处理", "处理中", "已报价", "已关闭"] as const).map(
                        (s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ),
                      )}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function ServerAuthPanel() {
  const [email, setEmail] = useState("admin@test.local");
  const [password, setPassword] = useState("TestAdmin!234");
  const [me, setMe] = useState<string>("未登录服务端会话");
  const [msg, setMsg] = useState("");

  async function refreshMe() {
    const res = await fetch("/api/hub/auth/me");
    const data = await res.json();
    setMe(
      res.ok
        ? `${data.user.email} · ${data.user.role}`
        : "未登录服务端会话",
    );
  }

  useEffect(() => {
    void refreshMe();
  }, []);

  return (
    <section className="hub-block hub-form" style={{ marginBottom: "1rem" }}>
      <h2 className="hub-block-title">服务端登录（ADMIN 审批用）</h2>
      <p className="hub-muted">当前：{me}</p>
      <div className="hub-grid-2">
        <label className="hub-field">
          <span>Email</span>
          <input value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="hub-field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
      </div>
      <div className="hub-btn-row">
        <button
          type="button"
          className="hub-btn"
          onClick={async () => {
            const res = await fetch("/api/hub/auth/login", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email, password }),
            });
            const data = await res.json();
            setMsg(res.ok ? "服务端登录成功" : data.error);
            await refreshMe();
          }}
        >
          服务端登录
        </button>
        <button
          type="button"
          className="hub-btn hub-btn-ghost"
          onClick={async () => {
            await fetch("/api/hub/auth/logout", { method: "POST" });
            setMsg("已退出服务端会话");
            await refreshMe();
          }}
        >
          退出
        </button>
        <button
          type="button"
          className="hub-btn hub-btn-ghost"
          onClick={async () => {
            const res = await fetch("/api/hub/admin/catalog/status", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ids: selectedSafe(),
                status: "已上架",
              }),
            });
            const data = await res.json();
            setMsg(
              res.ok
                ? `服务端上架 updated=${data.updated} errors=${(data.errors || []).join(",")}`
                : data.error,
            );
          }}
        >
          服务端批量上架(勾选)
        </button>
      </div>
      {msg ? <p className="hub-toast">{msg}</p> : null}
    </section>
  );
}

function selectedSafe(): string[] {
  if (typeof document === "undefined") return [];
  return Array.from(
    document.querySelectorAll<HTMLInputElement>(
      'table.hub-table tbody input[type="checkbox"]:checked',
    ),
  ).map((el) => {
    const row = el.closest("tr");
    return row?.querySelector(".mono")?.textContent?.trim() || "";
  }).filter(Boolean);
}

function DownloadsPanel() {
  const state = useHubState();
  const rows = state.asset_downloads ?? [];
  return (
    <section className="hub-block">
      <h2 className="hub-block-title">素材下载记录</h2>
      {rows.length === 0 ? (
        <EmptyState>暂无下载记录</EmptyState>
      ) : (
        <div className="hub-table-wrap">
          <table className="hub-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>客户</th>
                <th>Product_ID</th>
                <th>类型</th>
                <th>时间</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id}>
                  <td className="mono">{d.id}</td>
                  <td>{d.customer_id}</td>
                  <td>{d.product_id}</td>
                  <td>{d.file_type}</td>
                  <td>
                    {new Date(d.at).toLocaleString("zh-CN", {
                      timeZone: "Asia/Shanghai",
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
