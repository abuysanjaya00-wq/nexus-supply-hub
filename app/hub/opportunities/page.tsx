"use client";

import Link from "next/link";
import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, EmptyState, PageHeader } from "../ui";

const PIPELINE = ["待研究", "待询盘", "询盘中"] as const;

export default function OpportunitiesPage() {
  const state = useHubState();
  const rows = state.products.filter((p) =>
    PIPELINE.includes(p.status as (typeof PIPELINE)[number]),
  );

  return (
    <div className="hub-panel">
      <PageHeader
        title="产品机会"
        lede="从市场选品漏斗中筛选待研究 / 待询盘 / 询盘中的机会款，进入供应链开发。"
        action={
          <Link href="/hub/products" className="hub-btn hub-link-btn">
            打开产品核实
          </Link>
        }
      />
      {rows.length === 0 ? (
        <EmptyState>暂无机会款，可先在类目研究或产品核实中新建。</EmptyState>
      ) : (
        <section className="hub-block">
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>产品</th>
                  <th>类目</th>
                  <th>状态</th>
                  <th>工艺要点</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td className="mono">{p.sku}</td>
                    <td>
                      {p.name_cn}
                      <div className="hub-meta">{p.name_en}</div>
                    </td>
                    <td>
                      <Badge>{p.category}</Badge>
                    </td>
                    <td>
                      <Badge tone="warn">{p.status}</Badge>
                    </td>
                    <td>{p.craft_notes || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
