"use client";

import { useState, useTransition } from "react";
import { getHubSnapshot, saveCostAction } from "@/app/actions/hubActions";
import type { CostBreakdown } from "@/lib/hub/types";

const FIELDS: Array<{
  key: keyof Omit<
    CostBreakdown,
    "product_id" | "currency_note" | "updated_at" | "purchase_cost_history"
  >;
  label: string;
  step?: string;
}> = [
  { key: "purchase_cost_cny", label: "产品采购成本 (CNY)", step: "0.01" },
  { key: "domestic_shipping_cny", label: "国内运输 (CNY)", step: "0.01" },
  { key: "packaging_cny", label: "包装成本 (CNY)", step: "0.01" },
  { key: "international_shipping_usd", label: "国际物流 (USD)", step: "0.01" },
  { key: "other_fulfillment_usd", label: "其他履约费用 (USD)", step: "0.01" },
  { key: "platform_fees_usd", label: "平台相关费用 (USD)", step: "0.01" },
  { key: "reseller_target_margin_pct", label: "Etsy卖家目标利润%", step: "0.1" },
  { key: "china_supply_margin_pct", label: "中国供应链合作利润%", step: "0.1" },
  { key: "target_retail_usd", label: "目标零售价格 (USD)", step: "0.01" },
];

function emptyCost(productId: string): CostBreakdown {
  return {
    product_id: productId,
    purchase_cost_cny: null,
    domestic_shipping_cny: null,
    packaging_cny: null,
    international_shipping_usd: null,
    other_fulfillment_usd: null,
    platform_fees_usd: null,
    reseller_target_margin_pct: null,
    china_supply_margin_pct: null,
    target_retail_usd: null,
    currency_note: "",
    updated_at: new Date().toISOString(),
  };
}

export default function CostEditor({
  productId,
  initial,
}: {
  productId: string;
  initial: CostBreakdown | undefined;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [form, setForm] = useState<CostBreakdown>(
    initial ? { ...initial } : emptyCost(productId),
  );

  function setNum(
    key: (typeof FIELDS)[number]["key"],
    raw: string,
  ) {
    const value = raw.trim() === "" ? null : Number(raw);
    setForm((f) => ({ ...f, [key]: value }));
  }

  return (
    <form
      className="hub-form hub-cost-form"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          await saveCostAction({
            ...form,
            product_id: productId,
          });
          const latest = getHubSnapshot().costs.find(
            (c) => c.product_id === productId,
          );
          if (latest) setForm({ ...latest });
          setMessage("成本已保存");
        });
      }}
    >
      <div className="hub-form-grid">
        {FIELDS.map((field) => (
          <label key={field.key} className="hub-field">
            <span>{field.label}</span>
            <input
              type="number"
              step={field.step ?? "0.01"}
              value={form[field.key] ?? ""}
              onChange={(e) => setNum(field.key, e.target.value)}
            />
          </label>
        ))}
      </div>
      <label className="hub-field">
        <span>币种备注</span>
        <input
          value={form.currency_note}
          onChange={(e) =>
            setForm((f) => ({ ...f, currency_note: e.target.value }))
          }
        />
      </label>
      {(form.purchase_cost_history?.length ?? 0) > 0 ? (
        <div className="hub-block">
          <h3 className="hub-block-title">采购价修改记录</h3>
          <ul className="hub-meta">
            {form.purchase_cost_history!.map((h, i) => (
              <li key={`${h.at}-${i}`}>
                {h.value_cny} CNY · {new Date(h.at).toLocaleString("zh-CN")} ·{" "}
                {h.source}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <button type="submit" className="hub-btn" disabled={pending}>
        {pending ? "保存中…" : "保存成本"}
      </button>
      {message ? <p className="hub-toast">{message}</p> : null}
    </form>
  );
}
