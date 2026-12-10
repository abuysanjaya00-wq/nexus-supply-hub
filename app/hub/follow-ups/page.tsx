"use client";

import Link from "next/link";
import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, EmptyState, PageHeader } from "../ui";

export default function FollowUpsPage() {
  const state = useHubState();
  const sorted = [...state.customers].sort((a, b) => {
    const at = a.next_follow_up_at ?? "9999";
    const bt = b.next_follow_up_at ?? "9999";
    return at.localeCompare(bt);
  });

  return (
    <div className="hub-panel">
      <PageHeader
        title="客户跟进"
        lede="按下次跟进时间与合作阶段查看意向客户，并回溯沟通记录。"
      />

      {sorted.length === 0 ? (
        <EmptyState>暂无客户档案。</EmptyState>
      ) : (
        <section className="hub-stack">
          {sorted.map((customer) => {
            const logs = state.communications.filter(
              (c) => c.customer_id === customer.customer_id,
            );
            return (
              <article key={customer.customer_id} className="hub-block">
                <div className="hub-row-between">
                  <div>
                    <h2 className="hub-block-title">
                      {customer.name}
                      <span className="hub-muted"> · {customer.customer_id}</span>
                    </h2>
                    <p className="hub-meta">
                      {customer.main_categories.join(" · ") || "未分类"} ·{" "}
                      {customer.source}
                    </p>
                  </div>
                  <div className="hub-chip-list">
                    <Badge tone="accent">{customer.stage}</Badge>
                    <Badge
                      tone={
                        customer.marketing_consent && !customer.unsubscribed
                          ? "ok"
                          : "warn"
                      }
                    >
                      {customer.unsubscribed
                        ? "已退订"
                        : customer.marketing_consent
                          ? "已同意营销"
                          : "未同意营销"}
                    </Badge>
                  </div>
                </div>
                <p className="hub-muted">需求：{customer.product_needs || "—"}</p>
                <p className="hub-meta">
                  下次跟进：
                  {customer.next_follow_up_at
                    ? new Date(customer.next_follow_up_at).toLocaleString(
                        "zh-CN",
                        { timeZone: "Asia/Shanghai" },
                      )
                    : "未安排"}
                </p>
                <div className="hub-btn-row" style={{ marginTop: "0.75rem" }}>
                  {customer.whatsapp ? (
                    <Link
                      href="/hub/customers/whatsapp"
                      className="hub-btn hub-btn-ghost"
                    >
                      WhatsApp
                    </Link>
                  ) : null}
                  {customer.email ? (
                    <Link
                      href="/hub/customers/email"
                      className="hub-btn hub-btn-ghost"
                    >
                      邮箱
                    </Link>
                  ) : null}
                  <Link href="/hub/pushes" className="hub-btn hub-btn-ghost">
                    目录推送
                  </Link>
                </div>
                {logs.length ? (
                  <ul className="hub-list" style={{ marginTop: "0.85rem" }}>
                    {logs.slice(0, 3).map((log) => (
                      <li key={log.id} className="hub-list-item">
                        <strong>{log.channel}</strong> · {log.summary}
                        <div className="hub-meta">
                          {new Date(log.at).toLocaleString("zh-CN", {
                            timeZone: "Asia/Shanghai",
                          })}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="hub-meta" style={{ marginTop: "0.75rem" }}>
                    暂无沟通记录
                  </p>
                )}
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
