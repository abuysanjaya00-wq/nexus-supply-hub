"use client";

import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, PageHeader, PRODUCT_LIFECYCLE_STATUSES } from "../ui";
import ProductWorkbench from "./product-workbench";

export default function ProductsPage() {
  const state = useHubState();
  const funnel = PRODUCT_LIFECYCLE_STATUSES.map((status) => ({
    status,
    count: state.products.filter((p) => p.status === status).length,
  }));

  return (
    <div className="hub-panel">
      <PageHeader
        title="07 产品核实与开发"
        lede="管理产品生命周期、工艺备注与合作目录准入。仅已核价/已自测/可上架可进入合作目录。"
        action={
          <Badge tone="accent">内部产品 {state.products.length}</Badge>
        }
      />

      <section className="hub-block">
        <h2 className="hub-block-title">生命周期漏斗</h2>
        <div className="hub-funnel">
          {funnel.map((row) => (
            <div key={row.status} className="hub-funnel-item">
              <strong>{row.count}</strong>
              <span>{row.status}</span>
            </div>
          ))}
        </div>
      </section>

      <ProductWorkbench products={state.products} />
    </div>
  );
}
