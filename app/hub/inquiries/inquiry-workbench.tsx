"use client";

import { useMemo, useState, useTransition } from "react";
import {
  approveInquiryAction,
  createBatchInquiriesAction,
  importInquiryReplyAction,
  markInquirySentAction,
  promoteInquiryToCatalogAction,
  updateInquiryBodyAction,
} from "@/app/actions/hubActions";
import { compareInquiries } from "@/lib/hub/inquiry";
import type {
  HubProduct,
  InquiryChannel,
  InquiryTask,
  Supplier,
} from "@/lib/hub/types";
import { Badge, INQUIRY_CHANNELS, statusTone } from "../ui";

export default function InquiryWorkbench({
  products,
  suppliers,
  inquiries,
  requireApproval,
}: {
  products: HubProduct[];
  suppliers: Supplier[];
  inquiries: InquiryTask[];
  requireApproval: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [supplierIds, setSupplierIds] = useState<string[]>([]);
  const [customization, setCustomization] = useState("");
  const [edits, setEdits] = useState<
    Record<string, { subject: string; body: string; reply: string; channel: InquiryChannel }>
  >({});

  const supplierMap = useMemo(
    () => Object.fromEntries(suppliers.map((s) => [s.id, s])),
    [suppliers],
  );
  const productMap = useMemo(
    () => Object.fromEntries(products.map((p) => [p.id, p])),
    [products],
  );

  const compareRows = useMemo(() => {
    if (!productId) return [];
    return compareInquiries(inquiries.filter((i) => i.product_id === productId));
  }, [inquiries, productId]);

  function getEdit(row: InquiryTask) {
    return (
      edits[row.id] ?? {
        subject: row.subject,
        body: row.body,
        reply: "",
        channel: row.channel,
      }
    );
  }

  function patchEdit(
    id: string,
    patch: Partial<{ subject: string; body: string; reply: string; channel: InquiryChannel }>,
    fallback: InquiryTask,
  ) {
    setEdits((prev) => ({
      ...prev,
      [id]: { ...getEdit(fallback), ...prev[id], ...patch },
    }));
  }

  function run(label: string, fn: () => Promise<{ ok: boolean; error?: string } | void>) {
    startTransition(async () => {
      try {
        const res = await fn();
        if (res && "ok" in res && !res.ok) {
          setMessage(res.error || "操作失败");
          return;
        }
        setMessage(label);
      } catch (err) {
        setMessage(err instanceof Error ? err.message : "操作失败");
      }
    });
  }

  function toggleSupplier(id: string) {
    setSupplierIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  return (
    <div className="hub-stack">
      <section className="hub-block">
        <h2 className="hub-block-title">AI 批量生成询盘（本地模板）</h2>
        <p className="hub-muted">
          生成结果进入「待审核」。系统不会自动外发；
          {requireApproval
            ? "必须人工批准后才能标记已发送。"
            : "建议仍先人工核对正文再发送。"}
        </p>
        <div className="hub-form">
          <label className="hub-field">
            <span>产品</span>
            <select
              value={productId}
              onChange={(e) => {
                setProductId(e.target.value);
                setSupplierIds([]);
              }}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} · {p.name_cn}
                </option>
              ))}
            </select>
          </label>
          <fieldset className="hub-field">
            <legend>选择供应商（可多选）</legend>
            <div className="hub-chip-list">
              {suppliers.map((s) => (
                <label key={s.id} className="hub-check">
                  <input
                    type="checkbox"
                    checked={supplierIds.includes(s.id)}
                    onChange={() => toggleSupplier(s.id)}
                  />
                  {s.name}
                  <span className="hub-meta">
                    {s.categories.join("/")} · MOQ {s.moq_typical}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="hub-field">
            <span>定制说明（可选）</span>
            <textarea
              rows={2}
              value={customization}
              onChange={(e) => setCustomization(e.target.value)}
              placeholder="覆盖产品默认定制字段"
            />
          </label>
          <button
            type="button"
            className="hub-btn"
            disabled={pending || !productId || supplierIds.length === 0}
            onClick={() =>
              run("已生成待审核询盘（未发送）", () =>
                createBatchInquiriesAction({
                  product_id: productId,
                  supplier_ids: supplierIds,
                  customization,
                }),
              )
            }
          >
            批量生成询盘草稿
          </button>
        </div>
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">同产品报价对比</h2>
        <p className="hub-muted">
          基于已导入回复的提取字段，按报价与交期排序（本地启发式，需人工复核）。
        </p>
        {compareRows.length === 0 ? (
          <p className="hub-empty">请选择产品，或先导入供应商回复。</p>
        ) : (
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>供应商</th>
                  <th>状态</th>
                  <th>报价 CNY</th>
                  <th>MOQ</th>
                  <th>交期</th>
                  <th>材料</th>
                  <th>工艺</th>
                </tr>
              </thead>
              <tbody>
                {compareRows.map((row) => (
                  <tr key={row.id}>
                    <td>{supplierMap[row.supplier_id]?.name ?? row.supplier_id}</td>
                    <td>
                      <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                    </td>
                    <td>{row.extracted.quote_cny ?? "—"}</td>
                    <td>{row.extracted.moq ?? "—"}</td>
                    <td>
                      {row.extracted.lead_days != null
                        ? `${row.extracted.lead_days} 天`
                        : "—"}
                    </td>
                    <td>{row.extracted.materials || "—"}</td>
                    <td>{row.extracted.craft || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">询盘与回复管理</h2>
        <div className="hub-stack">
          {inquiries.map((row) => {
            const edit = getEdit(row);
            const product = productMap[row.product_id];
            const supplier = supplierMap[row.supplier_id];
            const canEdit =
              row.status === "草稿" || row.status === "待审核" || row.status === "已批准";
            return (
              <article key={row.id} className="hub-block">
                <div className="hub-row-between">
                  <div>
                    <strong>
                      {product?.name_cn ?? row.product_id} →{" "}
                      {supplier?.name ?? row.supplier_id}
                    </strong>
                    <div className="hub-meta">
                      {row.id} · 渠道 {row.channel}
                      {row.approved_by ? ` · 批准人 ${row.approved_by}` : ""}
                    </div>
                  </div>
                  <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                </div>

                <label className="hub-field">
                  <span>主题</span>
                  <input
                    value={edit.subject}
                    disabled={!canEdit || pending}
                    onChange={(e) =>
                      patchEdit(row.id, { subject: e.target.value }, row)
                    }
                  />
                </label>
                <label className="hub-field">
                  <span>正文</span>
                  <textarea
                    rows={6}
                    value={edit.body}
                    disabled={!canEdit || pending}
                    onChange={(e) =>
                      patchEdit(row.id, { body: e.target.value }, row)
                    }
                  />
                </label>

                <div className="hub-btn-row">
                  {canEdit ? (
                    <button
                      type="button"
                      className="hub-btn hub-btn-ghost"
                      disabled={pending}
                      onClick={() =>
                        run("询盘正文已更新", () =>
                          updateInquiryBodyAction({
                            id: row.id,
                            subject: edit.subject,
                            body: edit.body,
                          }),
                        )
                      }
                    >
                      保存正文
                    </button>
                  ) : null}
                  {row.status === "待审核" || row.status === "草稿" ? (
                    <button
                      type="button"
                      className="hub-btn"
                      disabled={pending}
                      onClick={() =>
                        run("已人工批准（仍需手动发送）", () =>
                          approveInquiryAction(row.id),
                        )
                      }
                    >
                      批准
                    </button>
                  ) : null}
                  {row.status === "已批准" ||
                  (!requireApproval &&
                    (row.status === "待审核" || row.status === "草稿")) ? (
                    <>
                      <label className="hub-field hub-field">
                        <span>发送渠道</span>
                        <select
                          value={edit.channel}
                          disabled={pending}
                          onChange={(e) =>
                            patchEdit(
                              row.id,
                              { channel: e.target.value as InquiryChannel },
                              row,
                            )
                          }
                        >
                          {INQUIRY_CHANNELS.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="button"
                        className="hub-btn"
                        disabled={pending}
                        onClick={() =>
                          run("已标记人工发送（系统未外发）", () =>
                            markInquirySentAction({
                              id: row.id,
                              channel: edit.channel,
                            }),
                          )
                        }
                      >
                        标记已发送
                      </button>
                    </>
                  ) : null}
                </div>

                {(row.status === "已发送" ||
                  row.status === "已回复" ||
                  row.status === "已入库") && (
                  <div className="hub-form">
                    <label className="hub-field">
                      <span>粘贴供应商回复</span>
                      <textarea
                        rows={4}
                        value={edit.reply}
                        disabled={pending || row.status === "已入库"}
                        onChange={(e) =>
                          patchEdit(row.id, { reply: e.target.value }, row)
                        }
                        placeholder="将微信/邮件回复原文粘贴到此处…"
                      />
                    </label>
                    {row.status !== "已入库" ? (
                      <button
                        type="button"
                        className="hub-btn hub-btn-ghost"
                        disabled={pending || !edit.reply.trim()}
                        onClick={() =>
                          run("已导入回复并提取报价字段", () =>
                            importInquiryReplyAction({
                              id: row.id,
                              reply_raw: edit.reply,
                            }),
                          )
                        }
                      >
                        导入回复
                      </button>
                    ) : null}
                  </div>
                )}

                {row.reply_raw ? (
                  <div className="hub-block">
                    <h3 className="hub-block-title">提取字段</h3>
                    <div className="hub-table-wrap">
                      <table className="hub-table">
                        <tbody>
                          <tr>
                            <th>报价 CNY</th>
                            <td>{row.extracted.quote_cny ?? "—"}</td>
                            <th>MOQ</th>
                            <td>{row.extracted.moq ?? "—"}</td>
                          </tr>
                          <tr>
                            <th>交期</th>
                            <td>
                              {row.extracted.lead_days != null
                                ? `${row.extracted.lead_days} 天`
                                : "—"}
                            </td>
                            <th>材料</th>
                            <td>{row.extracted.materials || "—"}</td>
                          </tr>
                          <tr>
                            <th>工艺</th>
                            <td>{row.extracted.craft || "—"}</td>
                            <th>定制</th>
                            <td>{row.extracted.customization || "—"}</td>
                          </tr>
                          <tr>
                            <th>包装</th>
                            <td>{row.extracted.packaging || "—"}</td>
                            <th>物流</th>
                            <td>{row.extracted.logistics || "—"}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    {row.status === "已回复" || row.status === "已发送" ? (
                      <button
                        type="button"
                        className="hub-btn"
                        disabled={pending}
                        onClick={() =>
                          run("已写入内部供应链目录", () =>
                            promoteInquiryToCatalogAction(row.id),
                          )
                        }
                      >
                        入库到产品/供应商目录
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>

      {message ? <p className="hub-toast">{message}</p> : null}
    </div>
  );
}
