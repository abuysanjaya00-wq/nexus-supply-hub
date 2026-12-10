"use client";

import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, EmptyState, PageHeader } from "../ui";
import PushPanel from "./push-panel";

export default function PushesPage() {
  const state = useHubState();
  const productName = (id: string) =>
    state.products.find((p) => p.id === id)?.name_cn ?? id;
  const customerName = (id: string) =>
    state.customers.find((c) => c.customer_id === id)?.name ?? id;

  return (
    <div className="hub-panel">
      <PageHeader
        title="15 客户目录推送"
        lede="按客户类目标签匹配已批准合作产品，经同意门槛后记录推送。系统不自动外发消息。"
      />

      {state.customers.length === 0 ? (
        <EmptyState>暂无客户，无法预览推送。</EmptyState>
      ) : (
        <PushPanel
          customers={state.customers}
          products={state.products}
          requireConsent={state.settings.require_marketing_consent}
        />
      )}

      <section className="hub-block">
        <h2 className="hub-block-title">推送历史</h2>
        {state.pushes.length === 0 ? (
          <EmptyState>尚无推送记录。</EmptyState>
        ) : (
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>客户</th>
                  <th>渠道</th>
                  <th>产品</th>
                  <th>同意校验</th>
                  <th>反馈</th>
                  <th>操作人</th>
                </tr>
              </thead>
              <tbody>
                {state.pushes.map((row) => (
                  <tr key={row.id}>
                    <td>
                      {new Date(row.sent_at).toLocaleString("zh-CN", {
                        timeZone: "Asia/Shanghai",
                      })}
                    </td>
                    <td>{customerName(row.customer_id)}</td>
                    <td>{row.channel}</td>
                    <td>
                      {row.product_ids.length
                        ? row.product_ids.map(productName).join("、")
                        : "—"}
                    </td>
                    <td>
                      <Badge tone={row.consent_checked ? "ok" : "warn"}>
                        {row.consent_checked ? "已校验" : "未校验"}
                      </Badge>
                    </td>
                    <td>{row.feedback || "—"}</td>
                    <td>{row.operator}</td>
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
