"use client";

import { useState, useTransition } from "react";
import { upsertPortfolioMarketAction } from "@/app/actions/portfolioActions";
import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, EmptyState } from "@/app/hub/ui";
import { marketStats } from "@/lib/hub/portfolio";
import type { MarketReviewStatus } from "@/lib/hub/types";
import { PortfolioShell } from "../portfolio-shell";

export default function PortfolioMarketsPage() {
  const state = useHubState();
  const [pending, start] = useTransition();
  const [name, setName] = useState("");
  const [positioning, setPositioning] = useState("");
  const [audience, setAudience] = useState("");
  const [l3, setL3] = useState("");
  const [message, setMessage] = useState("");
  const markets = state.portfolio_markets ?? [];

  return (
    <PortfolioShell
      title="细分市场分析"
      lede="人工维护候选细分市场与关联产品。本轮不做自动市场结论；店铺数量不预写死，仅在真实产品支撑时进入店铺规划。"
    >
      <section className="hub-block">
        <h2 className="hub-block-title">新建候选市场</h2>
        <div className="hub-form-grid">
          <label className="hub-field">
            <span>市场名称</span>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="hub-field">
            <span>定位</span>
            <input
              value={positioning}
              onChange={(e) => setPositioning(e.target.value)}
            />
          </label>
          <label className="hub-field">
            <span>目标客户</span>
            <input
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
            />
          </label>
          <label className="hub-field">
            <span>对应 L3</span>
            <input value={l3} onChange={(e) => setL3(e.target.value)} />
          </label>
        </div>
        <div className="hub-inline-actions">
          <button
            type="button"
            className="hub-btn hub-btn-sm"
            disabled={pending || !name.trim()}
            onClick={() =>
              start(() => {
                const res = upsertPortfolioMarketAction({
                  name,
                  positioning,
                  audience,
                  l3,
                  review_status: "草稿" as MarketReviewStatus,
                  analysis_notes: "人工新建候选市场（框架）",
                });
                setMessage(`已保存市场 ${res.market_id}`);
                setName("");
              })
            }
          >
            保存候选市场
          </button>
        </div>
        {message ? <p className="hub-note">{message}</p> : null}
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">候选市场列表</h2>
        {markets.length === 0 ? (
          <EmptyState>暂无候选市场。</EmptyState>
        ) : (
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>名称</th>
                  <th>L1/L2/L3</th>
                  <th>产品数</th>
                  <th>已审核</th>
                  <th>可规划 Listing</th>
                  <th>供应商</th>
                  <th>素材覆盖%</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {markets.map((m) => {
                  const s = marketStats(m, state);
                  return (
                    <tr key={m.market_id}>
                      <td>
                        <strong>{m.name}</strong>
                        <div className="hub-meta">{m.positioning}</div>
                      </td>
                      <td>
                        {[m.l1, m.l2, m.l3].filter(Boolean).join(" › ") || "—"}
                      </td>
                      <td>{s.product_count}</td>
                      <td>{s.reviewed_count}</td>
                      <td>{s.plannable_listings}</td>
                      <td>{s.supplier_count}</td>
                      <td>{s.media_coverage}%</td>
                      <td>
                        <Badge tone="accent">{m.review_status}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </PortfolioShell>
  );
}
