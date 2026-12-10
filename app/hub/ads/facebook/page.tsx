"use client";

import { useMemo, useState, useTransition } from "react";
import {
  createFacebookAdFromCatalogAction,
} from "@/app/actions/hubActions";
import { useHubState } from "@/app/hub/use-hub-state";
import type { ProductCategoryTag } from "@/lib/hub/types";
import { Badge, EmptyState, PageHeader, PRODUCT_CATEGORIES } from "../../ui";
import AdCreateForm from "../ad-create-form";

export default function FacebookAdsPage() {
  const state = useHubState();
  const [pending, startTransition] = useTransition();
  const [category, setCategory] = useState<ProductCategoryTag | "全部">("全部");
  const [message, setMessage] = useState("");
  const [previewAdId, setPreviewAdId] = useState<string | null>(null);

  const ads = state.ads.filter((a) => a.platform === "Facebook");
  const catalogProducts = useMemo(
    () =>
      state.products.filter((p) => {
        const st =
          p.catalog_status ??
          (p.approved_for_partner_catalog ? "已上架" : "未提交");
        const listed =
          st === "已上架" || st === "已批准" || p.status === "可上架";
        return (
          listed && (category === "全部" || p.category === category)
        );
      }),
    [state.products, category],
  );

  const verifiedProducts = catalogProducts.map((p) => ({
    id: p.id,
    name_cn: p.name_cn,
    sku: p.sku,
    category: p.category,
    status: p.status,
  }));

  const leads = state.leads.filter((l) => l.channel === "Facebook广告");
  const productName = (id: string) =>
    state.products.find((p) => p.id === id)?.name_cn ?? id;

  const previewAd = ads.find((a) => a.id === previewAdId) || ads[0];
  const previewProducts = previewAd
    ? previewAd.product_ids
        .map((id) => state.products.find((p) => p.id === id))
        .filter(Boolean)
        .slice(0, 4)
    : [];

  return (
    <div className="hub-panel">
      <PageHeader
        title="Facebook 广告图"
        lede="用已上架合作目录产品，一键生成吸引 Etsy 卖家合作的素材草稿，并预览广告构图。不含虚构评价。"
      />

      <section className="hub-block hub-stack">
        <h2 className="hub-block-title">从目录一键生成</h2>
        <div className="hub-grid-2">
          <label className="hub-field">
            <span>目录类目</span>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as ProductCategoryTag | "全部")
              }
            >
              <option value="全部">全部已上架/已批准</option>
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <p className="hub-muted" style={{ alignSelf: "end" }}>
            可用产品 {catalogProducts.length}（最多取 6 款进素材）
          </p>
        </div>
        <button
          type="button"
          className="hub-btn"
          disabled={pending || catalogProducts.length === 0}
          onClick={() => {
            startTransition(async () => {
              try {
                const res = await createFacebookAdFromCatalogAction({
                  category,
                });
                if (!res.ok) {
                  setMessage(res.error);
                  return;
                }
                setMessage("已生成 Facebook 广告草稿，可在下方预览。");
                setPreviewAdId(null);
              } catch (err) {
                setMessage(err instanceof Error ? err.message : "生成失败");
              }
            });
          }}
        >
          用当前目录生成广告素材
        </button>
        {message ? <p className="hub-toast">{message}</p> : null}
      </section>

      {previewAd ? (
        <section className="hub-block">
          <h2 className="hub-block-title">广告图预览（本地示意）</h2>
          <div className="fb-ad-preview">
            <div className="fb-ad-preview-frame">
              <p className="fb-ad-kicker">ChinaSupply · for Etsy sellers</p>
              <h3>{previewAd.title}</h3>
              <div className="fb-ad-mosaic">
                {previewProducts.map((p) =>
                  p ? (
                    <figure key={p.id}>
                      {p.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.image_url} alt={p.name_cn} />
                      ) : (
                        <div className="fb-ad-ph">{p.name_cn.slice(0, 8)}</div>
                      )}
                      <figcaption>{p.name_en || p.name_cn}</figcaption>
                    </figure>
                  ) : null,
                )}
              </div>
              <p className="fb-ad-cta">
                WhatsApp 合作问卷 · 查看批发目录
              </p>
            </div>
            <p className="hub-muted">{previewAd.brief}</p>
          </div>
        </section>
      ) : null}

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
                  <th></th>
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
                    <td>
                      <button
                        type="button"
                        className="hub-btn hub-btn-ghost"
                        onClick={() => setPreviewAdId(ad.id)}
                      >
                        预览
                      </button>
                    </td>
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
