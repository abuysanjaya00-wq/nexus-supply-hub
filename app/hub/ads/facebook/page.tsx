"use client";

import { useHubState } from "@/app/hub/use-hub-state";
import type { ProductLifecycleStatus } from "@/lib/hub/types";
import { Badge, EmptyState, PageHeader } from "../../ui";
import AdCreateForm from "../ad-create-form";

const VERIFIED: ProductLifecycleStatus[] = ["已核价", "已自测", "可上架"];

export default function FacebookAdsPage() {
  const state = useHubState();
  const ads = state.ads.filter((a) => a.platform === "Facebook");
  const verifiedProducts = state.products
    .filter((p) => VERIFIED.includes(p.status))
    .map((p) => ({
      id: p.id,
      name_cn: p.name_cn,
      sku: p.sku,
      category: p.category,
      status: p.status,
    }));
  const leads = state.leads.filter((l) => l.channel === "Facebook广告");
  const productName = (id: string) =>
    state.products.find((p) => p.id === id)?.name_cn ?? id;

  return (
    <div className="hub-panel">
      <PageHeader
        title="11 Facebook广告素材"
        lede="管理 Facebook 获客素材。仅绑定已核实产品，不生成虚构评价或未核能力文案。"
      />

      <div className="hub-split">
        <AdCreateForm platform="Facebook" verifiedProducts={verifiedProducts} />

        <section className="hub-block">
          <h2 className="hub-block-title">相关线索</h2>
          {leads.length === 0 ? (
            <EmptyState>暂无 Facebook 广告线索。</EmptyState>
          ) : (
            <ul className="hub-list">
              {leads.map((lead) => (
                <li key={lead.id} className="hub-list-item">
                  <div className="hub-row-between">
                    <strong>{lead.name}</strong>
                    <Badge tone={lead.customer_id ? "ok" : "warn"}>
                      {lead.customer_id ? "已关联客户" : "未转化"}
                    </Badge>
                  </div>
                  <p className="hub-meta">
                    {lead.contact} · {lead.campaign}
                  </p>
                  <p className="hub-muted">{lead.message}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="hub-block">
        <h2 className="hub-block-title">素材列表</h2>
        {ads.length === 0 ? (
          <EmptyState>尚无 Facebook 素材。</EmptyState>
        ) : (
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>标题</th>
                  <th>活动</th>
                  <th>类目</th>
                  <th>关联产品</th>
                  <th>状态</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                {ads.map((ad) => (
                  <tr key={ad.id}>
                    <td>{ad.title}</td>
                    <td>{ad.campaign}</td>
                    <td>{ad.category}</td>
                    <td>
                      {ad.product_ids.map(productName).join("、") || "—"}
                    </td>
                    <td>
                      <Badge
                        tone={ad.status === "可用" ? "ok" : "neutral"}
                      >
                        {ad.status}
                      </Badge>
                    </td>
                    <td>{ad.brief}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
