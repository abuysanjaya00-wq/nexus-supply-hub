"use client";

import { computeCostProfit } from "@/lib/hub/cost";
import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, EmptyState, PageHeader } from "../ui";
import "../hub-crm.css";
import CostEditor from "./cost-editor";

export default function CostsPage() {
  const state = useHubState();
  const fx = state.settings.fx_cny_to_usd;

  return (
    <div className="hub-panel">
      <PageHeader
        title="08 成本与利润计算"
        lede={`按真实成本字段核算落地成本与建议批发价。当前汇率 CNY→USD = ${fx}。缺数不计利润，禁止展示虚构数字。`}
      />

      {state.products.length === 0 ? (
        <EmptyState>暂无产品，请先在产品核实模块录入。</EmptyState>
      ) : (
        <div className="hub-stack">
          {state.products.map((product) => {
            const cost = state.costs.find((c) => c.product_id === product.id);
            const result = computeCostProfit(cost, fx);
            return (
              <article key={product.id} className="hub-block">
                <div className="hub-row-between">
                  <div>
                    <h2 className="hub-block-title">
                      {product.name_cn}
                      <span className="hub-muted"> · {product.sku}</span>
                    </h2>
                    <p className="hub-meta">
                      {product.name_en} · {product.category}
                    </p>
                  </div>
                  <Badge
                    tone={
                      product.status === "已核价" || product.status === "可上架"
                        ? "ok"
                        : "neutral"
                    }
                  >
                    {product.status}
                  </Badge>
                </div>

                {cost?.purchase_cost_cny == null ? (
                  <p className="hub-meta">
                    采购价：<Badge tone="warn">待核实</Badge>
                  </p>
                ) : null}

                {!result.complete ? (
                  <div className="hub-warn-banner" role="alert">
                    <strong>成本数据不完整</strong>
                    <p>{result.message}</p>
                    <p className="hub-meta">
                      缺失字段：{result.missing.join("、")}
                    </p>
                  </div>
                ) : (
                  <div className="hub-kpi-grid">
                    <div className="hub-kpi">
                      <p className="hub-kpi-label">落地成本 USD</p>
                      <p className="hub-kpi-value">{result.unit_landed_usd}</p>
                    </div>
                    <div className="hub-kpi">
                      <p className="hub-kpi-label">建议批发 USD</p>
                      <p className="hub-kpi-value">
                        {result.suggested_wholesale_usd}
                      </p>
                    </div>
                    <div className="hub-kpi">
                      <p className="hub-kpi-label">供应链利润 USD</p>
                      <p className="hub-kpi-value">
                        {result.china_supply_profit_usd}
                      </p>
                    </div>
                    <div className="hub-kpi">
                      <p className="hub-kpi-label">卖家利润（相对目标零售）</p>
                      <p className="hub-kpi-value">
                        {result.reseller_profit_usd}
                      </p>
                    </div>
                  </div>
                )}

                <CostEditor productId={product.id} initial={cost} />
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
