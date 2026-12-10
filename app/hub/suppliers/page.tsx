"use client";

import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, EmptyState, PageHeader } from "../ui";
import SupplierForm from "./supplier-form";
import SupplierEditor from "./supplier-editor";

export default function SuppliersPage() {
  const state = useHubState();

  return (
    <div className="hub-panel">
      <PageHeader
        title="06 供应商资料库"
        lede="维护工厂联系方式、类目与工艺能力，供 1688 开发与批量询盘复用。"
      />

      <div className="hub-grid-2">
        <SupplierForm />

        <section className="hub-block">
          <h2 className="hub-block-title">供应商列表</h2>
          {state.suppliers.length === 0 ? (
            <EmptyState>暂无供应商，请先建档。</EmptyState>
          ) : (
            <div className="hub-stack">
              {state.suppliers.map((s) => (
                <article key={s.id} className="hub-block">
                  <div className="hub-row-between">
                    <div>
                      <strong>{s.name}</strong>
                      <div className="hub-meta">
                        {s.region || "地区未填"} · {s.contact || "联系人未填"}
                      </div>
                    </div>
                    <Badge tone={s.verified ? "ok" : "warn"}>
                      {s.verified ? "已核实" : "待核实"}
                    </Badge>
                  </div>
                  <p className="hub-muted">
                    类目 {s.categories.join(" · ") || "—"} · 工艺{" "}
                    {s.crafts.join(" · ") || "—"}
                  </p>
                  <p className="hub-meta">
                    MOQ {s.moq_typical} · 交期 {s.lead_days_typical} 天 · 微信{" "}
                    {s.wechat || "—"} · {s.email || "无邮箱"}
                  </p>
                  {s.notes ? <p className="hub-muted">{s.notes}</p> : null}
                  <SupplierEditor supplier={s} />
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
