"use client";

import { useState, useTransition } from "react";
import {
  approvePartnerCatalogAction,
  createProductAction,
  deleteProductAction,
  updateProductStatusAction,
} from "@/app/actions/hubActions";
import type {
  HubProduct,
  ProductCategoryTag,
  ProductLifecycleStatus,
} from "@/lib/hub/types";
import {
  Badge,
  PRODUCT_CATEGORIES,
  PRODUCT_LIFECYCLE_STATUSES,
  statusTone,
} from "../ui";
import ProductImageForm from "./product-image-form";

export default function ProductWorkbench({
  products,
}: {
  products: HubProduct[];
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [nameCn, setNameCn] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [category, setCategory] = useState<ProductCategoryTag>("Wedding");
  const [craftNotes, setCraftNotes] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProductLifecycleStatus | "全部">(
    "全部",
  );

  function flash(text: string) {
    setMessage(text);
  }

  const filtered = products.filter((p) => {
    const q = query.trim().toLowerCase();
    const matchQ =
      !q ||
      p.name_cn.toLowerCase().includes(q) ||
      p.name_en.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q);
    const matchS = statusFilter === "全部" || p.status === statusFilter;
    return matchQ && matchS;
  });

  return (
    <div className="hub-stack">
      <form
        className="hub-block hub-form"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await createProductAction({
              name_cn: nameCn,
              name_en: nameEn,
              category,
              craft_notes: craftNotes,
            });
            if (!res.ok) {
              flash(res.error);
              return;
            }
            setNameCn("");
            setNameEn("");
            setCraftNotes("");
            flash(`已创建产品 ${res.id}，状态为「待研究」`);
          });
        }}
      >
        <h2 className="hub-block-title">新建产品</h2>
        <label className="hub-field">
          <span>中文名</span>
          <input
            required
            value={nameCn}
            onChange={(e) => setNameCn(e.target.value)}
          />
        </label>
        <label className="hub-field">
          <span>英文名</span>
          <input
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="Etsy listing title candidate"
          />
        </label>
        <label className="hub-field">
          <span>类目</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ProductCategoryTag)}
          >
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="hub-field">
          <span>工艺备注</span>
          <textarea
            rows={3}
            value={craftNotes}
            onChange={(e) => setCraftNotes(e.target.value)}
            placeholder="材料、工序、定制点…"
          />
        </label>
        <button type="submit" className="hub-btn" disabled={pending}>
          {pending ? "创建中…" : "创建产品"}
        </button>
      </form>

      <section className="hub-block">
        <h2 className="hub-block-title">生命周期状态说明</h2>
        <div className="hub-chip-list">
          {PRODUCT_LIFECYCLE_STATUSES.map((status) => (
            <Badge key={status} tone={statusTone(status)}>
              {status}
            </Badge>
          ))}
        </div>
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">产品核实工作台</h2>
        <div className="hub-grid-2" style={{ marginBottom: "0.75rem" }}>
          <label className="hub-field">
            <span>搜索</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="名称 / SKU / ID"
            />
          </label>
          <label className="hub-field">
            <span>状态筛选</span>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as ProductLifecycleStatus | "全部",
                )
              }
            >
              <option value="全部">全部</option>
              {PRODUCT_LIFECYCLE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="hub-table-wrap">
          <table className="hub-table">
            <thead>
              <tr>
                <th>SKU / 名称</th>
                <th>类目</th>
                <th>生命周期</th>
                <th>合作目录</th>
                <th>核实时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const canApproveCatalog = ["已核价", "已自测", "可上架"].includes(
                  p.status,
                );
                return (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.sku}</strong>
                      <div>{p.name_cn}</div>
                      <div className="hub-meta">
                        {p.id} · {p.name_en || "—"}
                      </div>
                    </td>
                    <td>
                      <Badge>{p.category}</Badge>
                    </td>
                    <td>
                      <label className="hub-field hub-field">
                        <select
                          aria-label={`${p.sku} 生命周期状态`}
                          value={p.status}
                          disabled={pending}
                          onChange={(e) => {
                            const status = e.target
                              .value as ProductLifecycleStatus;
                            startTransition(async () => {
                              try {
                                await updateProductStatusAction({
                                  id: p.id,
                                  status,
                                });
                                flash(`已将 ${p.sku} 更新为「${status}」`);
                              } catch (err) {
                                flash(
                                  err instanceof Error
                                    ? err.message
                                    : "状态更新失败",
                                );
                              }
                            });
                          }}
                        >
                          {PRODUCT_LIFECYCLE_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </label>
                    </td>
                    <td>
                      <label className="hub-check">
                        <input
                          type="checkbox"
                          checked={p.approved_for_partner_catalog}
                          disabled={pending || (!canApproveCatalog && !p.approved_for_partner_catalog)}
                          onChange={(e) => {
                            const approved = e.target.checked;
                            startTransition(async () => {
                              try {
                                await approvePartnerCatalogAction({
                                  id: p.id,
                                  approved,
                                });
                                flash(
                                  approved
                                    ? `${p.sku} 已进入合作目录`
                                    : `${p.sku} 已移出合作目录`,
                                );
                              } catch (err) {
                                flash(
                                  err instanceof Error
                                    ? err.message
                                    : "合作目录更新失败",
                                );
                              }
                            });
                          }}
                        />
                        {p.approved_for_partner_catalog ? "已批准" : "未批准"}
                      </label>
                      {!canApproveCatalog ? (
                        <div className="hub-meta">需已核价/已自测/可上架</div>
                      ) : null}
                    </td>
                    <td>
                      {p.verified_at
                        ? new Date(p.verified_at).toLocaleString("zh-CN", {
                            timeZone: "Asia/Shanghai",
                          })
                        : "—"}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="hub-btn hub-btn-ghost hub-btn-sm"
                        disabled={pending}
                        onClick={() => {
                          if (!p.name_cn.startsWith("TEST")) {
                            flash("深度验收仅允许删除 TEST 前缀产品，以免误删业务样例");
                            return;
                          }
                          startTransition(async () => {
                            await deleteProductAction(p.id);
                            flash(`已删除 ${p.id}`);
                          });
                        }}
                      >
                        删除
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="hub-block hub-stack">
        <h2 className="hub-block-title">产品图片关联</h2>
        <p className="hub-muted">
          无图床上传 API；通过 URL 关联。AI 生成图必须勾选标记。
        </p>
        {filtered.slice(0, 8).map((p) => (
          <article key={`img-${p.id}`} className="hub-block">
            <strong>
              {p.name_cn} · {p.sku}
            </strong>
            <ProductImageForm product={p} />
          </article>
        ))}
      </section>

      {message ? <p className="hub-toast">{message}</p> : null}
    </div>
  );
}
