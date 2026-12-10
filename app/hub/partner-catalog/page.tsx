"use client";

import { partnerSafeProduct } from "@/lib/hub/cost";
import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, EmptyState, PageHeader } from "../ui";
import "../hub-crm.css";

export default function PartnerCatalogPage() {
  const state = useHubState();
  const products = state.products
    .filter((p) => p.approved_for_partner_catalog)
    .map((p) => partnerSafeProduct(p));

  return (
    <div className="hub-panel">
      <PageHeader
        title="10 合作产品目录"
        lede="仅展示已批准进入合作目录的产品。对外可见字段不含内部采购链接、成本与供应商联系方式。"
      />

      {products.length === 0 ? (
        <EmptyState>暂无已批准的合作目录产品。</EmptyState>
      ) : (
        <section className="hub-card-grid">
          {products.map((product) => (
            <article key={product.id} className="hub-partner-card">
              <div className="hub-row-between">
                <h2 className="hub-block-title">{product.name_cn}</h2>
                <Badge tone="accent">合作目录</Badge>
              </div>
              <p className="hub-muted">{product.name_en}</p>
              <p className="hub-meta">
                {product.sku} · {product.category} · {product.status}
              </p>
              <dl className="hub-dl">
                <div>
                  <dt>工艺说明</dt>
                  <dd>{product.craft_notes || "—"}</dd>
                </div>
                <div>
                  <dt>材料</dt>
                  <dd>{product.materials || "—"}</dd>
                </div>
                <div>
                  <dt>定制能力</dt>
                  <dd>{product.customization || "—"}</dd>
                </div>
                <div>
                  <dt>包装</dt>
                  <dd>{product.packaging || "—"}</dd>
                </div>
              </dl>
              <p className="hub-note">
                本页不展示采购成本、内部进货链接或工厂联系方式。
              </p>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
