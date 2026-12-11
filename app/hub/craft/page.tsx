"use client";

import Link from "next/link";
import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, EmptyState, PageHeader } from "../ui";

export default function CraftPage() {
  const state = useHubState();

  return (
    <div className="hub-panel">
      <PageHeader
        title="工艺拆解"
        lede="按产品沉淀材料、工艺、定制与包装要点，为 1688 询盘与核价提供依据。"
        action={
          <Link href="/hub/catalog-intake" className="hub-btn hub-link-btn">
            去目录导入
          </Link>
        }
      />
      {state.products.length === 0 ? (
        <EmptyState>暂无产品可拆解。</EmptyState>
      ) : (
        <section className="hub-grid-2">
          {state.products.map((p) => (
            <article key={p.id} className="hub-block">
              <div className="hub-row-between">
                <h2 className="hub-block-title">
                  {p.name_cn}
                  <span className="hub-muted"> · {p.sku}</span>
                </h2>
                <Badge tone="accent">{p.category}</Badge>
              </div>
              <dl className="hub-dl">
                <div>
                  <dt>工艺</dt>
                  <dd>{p.craft_notes || "待补充"}</dd>
                </div>
                <div>
                  <dt>材料</dt>
                  <dd>{p.materials || "待补充"}</dd>
                </div>
                <div>
                  <dt>定制</dt>
                  <dd>{p.customization || "待补充"}</dd>
                </div>
                <div>
                  <dt>包装</dt>
                  <dd>{p.packaging || "待补充"}</dd>
                </div>
              </dl>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
