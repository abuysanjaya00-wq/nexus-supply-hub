"use client";

import { useHubState } from "@/app/hub/use-hub-state";
import { PageHeader, Badge } from "../ui";

const COMPETITOR_NOTES = [
  {
    name: "Etsy Wedding Sign Sellers",
    focus: "Wedding",
    gap: "欢迎立牌同质化高，可切入木质+亚克力混材与更快交期。",
  },
  {
    name: "Pet Memorial Boutiques",
    focus: "Pet Memorial",
    gap: "包装与合规说明薄弱，适合做标准说明书套装。",
  },
  {
    name: "Name Necklace Shops",
    focus: "Jewelry",
    gap: "镀层承诺含糊，需提供可核验掉色测试摘要（真实测试后）。",
  },
];

export default function CompetitorsPage() {
  const state = useHubState();

  return (
    <div className="hub-panel">
      <PageHeader
        title="03 爆款与竞品分析"
        lede="对照类目竞品缺口，指导询盘与产品核实优先级。仅记录可验证观察，不写虚构评价。"
      />

      <section className="hub-block">
        <div className="hub-table-wrap">
          <table className="hub-table">
            <thead>
              <tr>
                <th>观察对象</th>
                <th>类目</th>
                <th>可切入缺口</th>
                <th>内部对应产品</th>
              </tr>
            </thead>
            <tbody>
              {COMPETITOR_NOTES.map((row) => {
                const matched = state.products.filter((p) => p.category === row.focus);
                return (
                  <tr key={row.name}>
                    <td>{row.name}</td>
                    <td>
                      <Badge>{row.focus}</Badge>
                    </td>
                    <td>{row.gap}</td>
                    <td>
                      {matched.length
                        ? matched.map((p) => p.sku).join(" · ")
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">状态分布（内部）</h2>
        <ul className="hub-chip-list">
          {Array.from(
            state.products.reduce((map, p) => {
              map.set(p.status, (map.get(p.status) ?? 0) + 1);
              return map;
            }, new Map<string, number>()),
          ).map(([status, count]) => (
            <li key={status}>
              <Badge tone="ok">
                {status} · {count}
              </Badge>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
