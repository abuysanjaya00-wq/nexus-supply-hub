"use client";

import { useTransition } from "react";
import {
  clearPortfolioTestFixtureAction,
  seedPortfolioTestFixtureAction,
} from "@/app/actions/portfolioActions";
import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, EmptyState } from "@/app/hub/ui";
import {
  DEFAULT_TARGET_LISTINGS,
  computePortfolioOverview,
  getAssignedStoreId,
  storeAssignedCount,
  storeGap,
} from "@/lib/hub/portfolio";
import { PortfolioShell } from "./portfolio-shell";

export default function PortfolioOverviewPage() {
  const state = useHubState();
  const [pending, start] = useTransition();
  const stats = computePortfolioOverview(state);
  const stores = state.portfolio_stores ?? [];

  return (
    <PortfolioShell
      title="多店铺总览"
      lede="汇总正式产品库的分类、归属与图片素材完整度。默认每店目标约 100 个 Listing；统计来自本机 Hub 数据（含可选 TEST 夹具）。"
    >
      <div className="hub-inline-actions" style={{ marginBottom: "0.85rem" }}>
        <button
          type="button"
          className="hub-btn hub-btn-sm"
          disabled={pending}
          onClick={() =>
            start(() => {
              seedPortfolioTestFixtureAction();
            })
          }
        >
          载入 TEST 框架数据
        </button>
        <button
          type="button"
          className="hub-btn hub-btn-sm"
          disabled={pending}
          onClick={() =>
            start(() => {
              clearPortfolioTestFixtureAction();
            })
          }
        >
          清除 TEST 数据
        </button>
      </div>

      <section className="hub-block">
        <h2 className="hub-block-title">组合指标</h2>
        <div className="portfolio-stat-grid">
          {[
            ["产品总数", stats.product_total],
            ["已确认分类", stats.classified],
            ["待审核分类", stats.pending_review],
            ["候选市场", stats.market_candidates],
            ["规划店铺", stats.stores],
            ["已分配", stats.assigned],
            ["未分配", stats.unassigned],
            ["素材较完整", stats.media_complete],
            ["待授权图片", stats.media_pending_license],
            ["缺素材产品", stats.media_missing],
          ].map(([label, value]) => (
            <div key={String(label)} className="portfolio-stat">
              <span className="hub-meta">{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">店铺规划进度</h2>
        {stores.length === 0 ? (
          <EmptyState>
            尚无规划店铺。可载入 TEST 数据，或在「店铺规划」中新建。
          </EmptyState>
        ) : (
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>店铺</th>
                  <th>细分市场</th>
                  <th>目标</th>
                  <th>已分配</th>
                  <th>缺口</th>
                  <th>已审核产品</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {stores.map((store) => {
                  const assigned = storeAssignedCount(state.products, store.store_id);
                  const gap = storeGap(store, assigned);
                  const reviewed = state.products.filter(
                    (p) =>
                      getAssignedStoreId(p) === store.store_id &&
                      p.classification?.review_status === "已确认",
                  ).length;
                  return (
                    <tr key={store.store_id}>
                      <td>
                        <strong>{store.name_en}</strong>
                        <div className="hub-meta">{store.name_zh}</div>
                      </td>
                      <td>{store.market_label || "—"}</td>
                      <td>{store.target_listings || DEFAULT_TARGET_LISTINGS}</td>
                      <td>{assigned}</td>
                      <td>{gap}</td>
                      <td>{reviewed}</td>
                      <td>
                        <Badge
                          tone={
                            store.status === "已确认"
                              ? "ok"
                              : store.status === "已暂停"
                                ? "warn"
                                : "accent"
                          }
                        >
                          {store.status}
                        </Badge>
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
