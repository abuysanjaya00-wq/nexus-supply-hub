"use client";

import { useMemo, useState, useTransition } from "react";
import {
  createEvidenceAction,
  reviewEvidenceAction,
} from "@/app/actions/hubActions";
import { useHubState } from "@/app/hub/use-hub-state";
import type { EvidenceEntityType } from "@/lib/hub/types";
import { Badge, EmptyState, PageHeader } from "../../ui";

const ENTITY_TYPES: EvidenceEntityType[] = [
  "product",
  "supplier",
  "inquiry",
  "quote",
];

export default function EvidenceSettingsPage() {
  const state = useHubState();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [entityType, setEntityType] = useState<EvidenceEntityType>("product");
  const [entityId, setEntityId] = useState("");
  const [field, setField] = useState("source_url");
  const [note, setNote] = useState("");
  const [expiresAt, setExpiresAt] = useState("");

  const entityOptions = useMemo(() => {
    if (entityType === "product") {
      return state.products.map((p) => ({
        id: p.id,
        label: `${p.name_cn} (${p.id})`,
      }));
    }
    if (entityType === "supplier") {
      return state.suppliers.map((s) => ({
        id: s.id,
        label: `${s.name} (${s.id})`,
      }));
    }
    if (entityType === "inquiry" || entityType === "quote") {
      return state.inquiries.map((i) => ({
        id: i.id,
        label: `${i.id} · ${i.status}`,
      }));
    }
    return [];
  }, [entityType, state.products, state.suppliers, state.inquiries]);

  const expired = state.evidences.filter(
    (e) => e.expires_at && new Date(e.expires_at).getTime() < Date.now(),
  );

  const inquiryEvidence = state.inquiries.filter(
    (i) => i.approved_at || i.sent_at || i.reply_imported_at,
  );

  return (
    <div className="hub-panel">
      <PageHeader
        title="证据审核"
        lede="按字段绑定产品来源/供应商报价证据，支持通过与驳回。过期证据会提示。无已通过证据时不得将供应商标记为已核实。本地留痕，不自动外发。"
      />

      {expired.length > 0 ? (
        <div className="hub-warn-banner" role="alert">
          <strong>过期提醒</strong>
          <p>{expired.length} 条证据已过期，请重新核实或更新。</p>
        </div>
      ) : null}

      <section className="hub-block">
        <h2 className="hub-block-title">提交证据</h2>
        <form
          className="hub-form"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const res = await createEvidenceAction({
                entity_type: entityType,
                entity_id: entityId,
                field,
                note,
                expires_at: expiresAt
                  ? new Date(expiresAt).toISOString()
                  : null,
              });
              if (!res.ok) {
                setMessage(res.error);
                return;
              }
              setNote("");
              setMessage(`已提交证据 ${res.id}（待审）`);
            });
          }}
        >
          <div className="hub-grid-2">
            <label className="hub-field">
              <span>实体类型</span>
              <select
                value={entityType}
                onChange={(e) => {
                  setEntityType(e.target.value as EvidenceEntityType);
                  setEntityId("");
                }}
              >
                {ENTITY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="hub-field">
              <span>实体 ID</span>
              <select
                required
                value={entityId}
                onChange={(e) => setEntityId(e.target.value)}
              >
                <option value="">选择…</option>
                {entityOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="hub-field">
            <span>绑定字段</span>
            <input
              required
              value={field}
              onChange={(e) => setField(e.target.value)}
              placeholder="如 source_url / quote_cny / factory_address"
            />
          </label>
          <label className="hub-field">
            <span>证据说明</span>
            <textarea
              required
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="TEST：工厂实地照片说明 / 报价截图文字摘录…"
            />
          </label>
          <label className="hub-field">
            <span>过期日（可选）</span>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
          </label>
          <button type="submit" className="hub-btn" disabled={pending}>
            提交证据
          </button>
        </form>
        {message ? <p className="hub-toast">{message}</p> : null}
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">字段证据列表</h2>
        {state.evidences.length === 0 ? (
          <EmptyState>暂无字段证据记录。</EmptyState>
        ) : (
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>实体</th>
                  <th>字段</th>
                  <th>说明</th>
                  <th>状态</th>
                  <th>过期</th>
                  <th>审核</th>
                </tr>
              </thead>
              <tbody>
                {state.evidences.map((row) => {
                  const isExpired =
                    row.expires_at &&
                    new Date(row.expires_at).getTime() < Date.now();
                  return (
                    <tr key={row.id}>
                      <td className="mono">{row.id}</td>
                      <td>
                        {row.entity_type}/{row.entity_id}
                      </td>
                      <td>{row.field}</td>
                      <td>{row.note}</td>
                      <td>
                        <Badge
                          tone={
                            row.status === "已通过"
                              ? "ok"
                              : row.status === "已驳回"
                                ? "warn"
                                : "neutral"
                          }
                        >
                          {row.status}
                        </Badge>
                      </td>
                      <td>
                        {isExpired ? (
                          <Badge tone="warn">已过期</Badge>
                        ) : row.expires_at ? (
                          new Date(row.expires_at).toLocaleDateString("zh-CN", {
                            timeZone: "Asia/Shanghai",
                          })
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        {row.status === "待审" ? (
                          <div className="hub-btn-row">
                            <button
                              type="button"
                              className="hub-btn hub-btn-sm"
                              disabled={pending}
                              onClick={() =>
                                startTransition(async () => {
                                  await reviewEvidenceAction({
                                    id: row.id,
                                    status: "已通过",
                                  });
                                  setMessage(`已通过 ${row.id}`);
                                })
                              }
                            >
                              通过
                            </button>
                            <button
                              type="button"
                              className="hub-btn hub-btn-ghost hub-btn-sm"
                              disabled={pending}
                              onClick={() =>
                                startTransition(async () => {
                                  await reviewEvidenceAction({
                                    id: row.id,
                                    status: "已驳回",
                                  });
                                  setMessage(`已驳回 ${row.id}`);
                                })
                              }
                            >
                              驳回
                            </button>
                          </div>
                        ) : (
                          <span className="hub-meta">
                            {row.reviewed_by ?? "—"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">询盘流程证据（只读汇总）</h2>
        {inquiryEvidence.length === 0 ? (
          <EmptyState>暂无批准或回复记录。</EmptyState>
        ) : (
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>状态</th>
                  <th>批准人</th>
                  <th>发送渠道</th>
                </tr>
              </thead>
              <tbody>
                {inquiryEvidence.map((row) => (
                  <tr key={row.id}>
                    <td className="mono">{row.id}</td>
                    <td>
                      <Badge>{row.status}</Badge>
                    </td>
                    <td>{row.approved_by ?? "—"}</td>
                    <td>{row.channel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
