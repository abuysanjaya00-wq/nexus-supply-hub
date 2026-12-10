"use client";

import { partnerSafeProduct } from "@/lib/hub/cost";
import { useHubState } from "@/app/hub/use-hub-state";
import type { ProductLifecycleStatus } from "@/lib/hub/types";
import { Badge, EmptyState, PageHeader } from "../ui";
import "../hub-crm.css";

const ALBUM_STATUSES: ProductLifecycleStatus[] = ["已核价", "已自测", "可上架"];

export default function AlbumsPage() {
  const state = useHubState();
  const products = state.products
    .filter((p) => ALBUM_STATUSES.includes(p.status))
    .map((p) => partnerSafeProduct(p));

  return (
    <div className="hub-panel">
      <PageHeader
        title="09 产品图册"
        lede="展示已核价 / 已自测 / 可上架产品的工艺、材料与包装说明。内部采购链接不出现在图册中。AI 生成图会明确标记。"
      />

      {products.length === 0 ? (
        <EmptyState>尚无进入图册状态的产品。</EmptyState>
      ) : (
        <section className="hub-card-grid">
          {products.map((product) => (
            <article key={product.id} className="hub-album-card">
              <div className="hub-album-media" aria-hidden={!product.image_url}>
                {product.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={product.image_url}
                    alt=""
                    className="hub-album-img"
                  />
                ) : (
                  <span className="hub-album-placeholder">
                    {product.category}
                  </span>
                )}
                {product.image_ai_generated ? (
                  <span className="hub-album-ai-tag">AI 生成</span>
                ) : null}
              </div>
              <div className="hub-album-body">
                <div className="hub-row-between">
                  <h2 className="hub-block-title">{product.name_cn}</h2>
                  <Badge tone="ok">{product.status}</Badge>
                </div>
                <p className="hub-muted">{product.name_en}</p>
                <p className="hub-meta">
                  {product.sku} · {product.category}
                  {!product.image_url ? " · 图片待核实" : ""}
                </p>
                <dl className="hub-dl">
                  <div>
                    <dt>工艺</dt>
                    <dd>{product.craft_notes || "—"}</dd>
                  </div>
                  <div>
                    <dt>材料</dt>
                    <dd>{product.materials || "—"}</dd>
                  </div>
                  <div>
                    <dt>包装</dt>
                    <dd>{product.packaging || "—"}</dd>
                  </div>
                  <div>
                    <dt>定制</dt>
                    <dd>{product.customization || "—"}</dd>
                  </div>
                </dl>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
