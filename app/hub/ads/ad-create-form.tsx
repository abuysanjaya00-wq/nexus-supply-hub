"use client";

import { useState, useTransition } from "react";
import { createAdAssetAction } from "@/app/actions/hubActions";
import type { HubProduct, ProductCategoryTag } from "@/lib/hub/types";

const CATEGORIES: ProductCategoryTag[] = [
  "Wedding",
  "Home Decor",
  "Pet Memorial",
  "Jewelry",
  "Baby",
  "Wood Craft",
  "Other",
];

export default function AdCreateForm({
  platform,
  verifiedProducts,
}: {
  platform: "Facebook" | "Etsy合作";
  verifiedProducts: Pick<
    HubProduct,
    "id" | "name_cn" | "sku" | "category" | "status"
  >[];
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ProductCategoryTag>("Wedding");
  const [campaign, setCampaign] = useState("");
  const [brief, setBrief] = useState("");
  const [productIds, setProductIds] = useState<string[]>([]);

  function toggleProduct(id: string) {
    setProductIds((ids) =>
      ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
    );
  }

  return (
    <form
      className="hub-block hub-form"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          try {
            const res = await createAdAssetAction({
              platform,
              title,
              category,
              product_ids: productIds,
              brief,
              campaign,
            });
            if (!res.ok) {
              setMessage(res.error);
              return;
            }
            setMessage("广告素材草稿已创建（不含虚构评价）");
            setTitle("");
            setBrief("");
            setCampaign("");
            setProductIds([]);
          } catch (err) {
            setMessage(err instanceof Error ? err.message : "创建失败");
          }
        });
      }}
    >
      <h2 className="hub-block-title">新建 {platform} 素材</h2>
      <p className="hub-muted">
        仅可关联已核价 / 已自测 / 可上架产品。禁止编造评价或未核实宣传文案。
      </p>
      <label className="hub-field">
        <span>标题</span>
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label className="hub-field">
        <span>活动名称</span>
        <input
          value={campaign}
          onChange={(e) => setCampaign(e.target.value)}
        />
      </label>
      <label className="hub-field">
        <span>类目</span>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as ProductCategoryTag)}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <label className="hub-field">
        <span>素材说明</span>
        <textarea
          rows={3}
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          placeholder="基于已核实产品能力撰写，勿添加虚构评价"
        />
      </label>
      <fieldset className="hub-fieldset">
        <legend>关联已核实产品</legend>
        {verifiedProducts.length === 0 ? (
          <p className="hub-muted">暂无已核实产品可选。</p>
        ) : (
          <div className="hub-check-list">
            {verifiedProducts.map((p) => (
              <label key={p.id} className="hub-check">
                <input
                  type="checkbox"
                  checked={productIds.includes(p.id)}
                  onChange={() => toggleProduct(p.id)}
                />
                {p.name_cn}（{p.sku} · {p.status}）
              </label>
            ))}
          </div>
        )}
      </fieldset>
      <button type="submit" className="hub-btn" disabled={pending}>
        {pending ? "创建中…" : "创建素材草稿"}
      </button>
      {message ? <p className="hub-toast">{message}</p> : null}
    </form>
  );
}
