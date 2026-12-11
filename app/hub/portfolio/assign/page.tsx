"use client";

import { useMemo, useState, useTransition } from "react";
import {
  assignProductToStoreAction,
  transferProductStoreAction,
} from "@/app/actions/portfolioActions";
import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, EmptyState } from "@/app/hub/ui";
import { getAssignedStoreId } from "@/lib/hub/portfolio";
import { PortfolioShell } from "../portfolio-shell";

export default function PortfolioAssignPage() {
  const state = useHubState();
  const [pending, start] = useTransition();
  const [storeId, setStoreId] = useState("");
  const [productId, setProductId] = useState("");
  const [transferTo, setTransferTo] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");

  const stores = state.portfolio_stores ?? [];
  const events = state.portfolio_assignment_events ?? [];

  const rows = useMemo(
    () =>
      state.products.map((p) => ({
        id: p.id,
        name: p.name_cn,
        assigned: getAssignedStoreId(p),
        section: p.assigned_section_id,
        status: p.assignment_status || "unassigned",
        proposed: p.proposed_store_ids || [],
      })),
    [state.products],
  );

  return (
    <PortfolioShell
      title="产品唯一分配"
      lede="一个 Product_ID 只能有一个正式 Assigned_Store_ID。推荐可多条，正式分配必须人工确认。二次分配将被拒绝；转移需确认并写账本。并发保护为单页 mutator 级，非数据库唯一约束。"
    >
      <section className="hub-block">
        <h2 className="hub-block-title">正式分配</h2>
        <div className="hub-form-grid">
          <label className="hub-field">
            <span>产品</span>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
            >
              <option value="">选择产品</option>
              {state.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name_cn} ({p.id})
                </option>
              ))}
            </select>
          </label>
          <label className="hub-field">
            <span>目标店铺</span>
            <select value={storeId} onChange={(e) => setStoreId(e.target.value)}>
              <option value="">选择店铺</option>
              {stores.map((s) => (
                <option key={s.store_id} value={s.store_id}>
                  {s.name_en}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="hub-inline-actions">
          <button
            type="button"
            className="hub-btn hub-btn-sm"
            disabled={pending || !productId || !storeId}
            onClick={() =>
              start(() => {
                const res = assignProductToStoreAction({
                  product_id: productId,
                  store_id: storeId,
                  reason: "人工确认唯一归属",
                });
                setMessage(
                  res.ok ? `分配成功 → ${storeId}` : `拒绝：${res.error}`,
                );
              })
            }
          >
            确认正式分配
          </button>
        </div>
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">店铺转移</h2>
        <div className="hub-form-grid">
          <label className="hub-field">
            <span>新产品店铺</span>
            <select
              value={transferTo}
              onChange={(e) => setTransferTo(e.target.value)}
            >
              <option value="">选择店铺</option>
              {stores.map((s) => (
                <option key={s.store_id} value={s.store_id}>
                  {s.name_en}
                </option>
              ))}
            </select>
          </label>
          <label className="hub-field">
            <span>转移原因（必填）</span>
            <input value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
        </div>
        <div className="hub-inline-actions">
          <button
            type="button"
            className="hub-btn hub-btn-sm"
            disabled={pending || !productId || !transferTo || !reason.trim()}
            onClick={() => {
              if (!window.confirm("确认先解除旧归属再写入新店铺？")) return;
              start(() => {
                const res = transferProductStoreAction({
                  product_id: productId,
                  to_store_id: transferTo,
                  reason,
                  confirm: true,
                });
                setMessage(
                  res.ok ? `已转移 → ${transferTo}` : `转移失败：${res.error}`,
                );
              });
            }}
          >
            确认转移
          </button>
        </div>
        {message ? <p className="hub-note">{message}</p> : null}
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">归属一览</h2>
        {rows.length === 0 ? (
          <EmptyState>无产品。</EmptyState>
        ) : (
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>产品</th>
                  <th>正式店铺</th>
                  <th>状态</th>
                  <th>推荐（非归属）</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 100).map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.name}</strong>
                      <div className="hub-meta">{r.id}</div>
                    </td>
                    <td>{r.assigned || "—"}</td>
                    <td>
                      <Badge tone={r.assigned ? "ok" : "warn"}>{r.status}</Badge>
                    </td>
                    <td>{r.proposed.join(", ") || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">转移 / 分配账本</h2>
        {events.length === 0 ? (
          <EmptyState>尚无事件。</EmptyState>
        ) : (
          <ul className="hub-list">
            {events.slice(0, 30).map((e) => (
              <li key={e.event_id} className="hub-list-item">
                <strong>{e.action}</strong> · {e.product_id}
                <div className="hub-meta">
                  {e.from_store_id || "∅"} → {e.to_store_id || "∅"} · {e.operator}{" "}
                  · {e.at}
                </div>
                <div className="hub-note">{e.reason}</div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </PortfolioShell>
  );
}
