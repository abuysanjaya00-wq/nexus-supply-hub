import type { CostBreakdown, CostComputation } from "@/lib/hub/types";

const LABELS: Record<
  keyof Omit<
    CostBreakdown,
    "product_id" | "currency_note" | "updated_at" | "purchase_cost_history"
  >,
  string
> = {
  purchase_cost_cny: "产品采购成本",
  domestic_shipping_cny: "国内运输",
  packaging_cny: "包装成本",
  international_shipping_usd: "国际物流",
  other_fulfillment_usd: "其他履约费用",
  platform_fees_usd: "平台相关费用",
  reseller_target_margin_pct: "Etsy卖家目标利润%",
  china_supply_margin_pct: "中国供应链合作利润%",
  target_retail_usd: "目标零售价格",
};

export function missingCostFields(cost: CostBreakdown | undefined): string[] {
  if (!cost) {
    return Object.values(LABELS);
  }
  const missing: string[] = [];
  (Object.keys(LABELS) as Array<keyof typeof LABELS>).forEach((key) => {
    const value = cost[key];
    if (value === null || value === undefined || Number.isNaN(Number(value))) {
      missing.push(LABELS[key]);
    }
  });
  return missing;
}

/** Never invent profit when cost data is incomplete. */
export function computeCostProfit(
  cost: CostBreakdown | undefined,
  fxCnyToUsd: number,
): CostComputation {
  const missing = missingCostFields(cost);
  if (!cost || missing.length > 0) {
    return {
      complete: false,
      missing,
      message: "成本数据不完整，禁止计算利润。请补齐全部成本字段后再试。",
    };
  }

  const landedCny =
    Number(cost.purchase_cost_cny) +
    Number(cost.domestic_shipping_cny) +
    Number(cost.packaging_cny);
  const landedUsd =
    landedCny * fxCnyToUsd +
    Number(cost.international_shipping_usd) +
    Number(cost.other_fulfillment_usd) +
    Number(cost.platform_fees_usd);

  const chinaPct = Number(cost.china_supply_margin_pct) / 100;
  const resellerPct = Number(cost.reseller_target_margin_pct) / 100;
  const suggestedWholesale = landedUsd * (1 + chinaPct);
  const suggestedRetail = suggestedWholesale * (1 + resellerPct);
  const targetRetail = Number(cost.target_retail_usd);

  return {
    complete: true,
    unit_landed_usd: round2(landedUsd),
    suggested_wholesale_usd: round2(suggestedWholesale),
    suggested_retail_usd: round2(suggestedRetail),
    china_supply_profit_usd: round2(suggestedWholesale - landedUsd),
    reseller_profit_usd: round2(targetRetail - suggestedWholesale),
  };
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

/** Strip internal procurement fields before partner-facing views/exports. */
export function partnerSafeProduct<
  T extends {
    purchase_link_internal?: string;
    source_1688_url?: string;
  },
>(
  product: T,
): Omit<T, "purchase_link_internal" | "source_1688_url"> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { purchase_link_internal, source_1688_url, ...rest } = product;
  return rest;
}

export function exportPartnerCatalogCsvRows(
  products: Array<{
    id: string;
    sku: string;
    name_cn: string;
    name_en: string;
    category: string;
    status: string;
    craft_notes: string;
    materials: string;
    customization: string;
    packaging: string;
    image_url: string;
    image_ai_generated?: boolean;
    approved_for_partner_catalog: boolean;
    purchase_link_internal?: string;
    source_1688_url?: string;
  }>,
): string {
  const approved = products.filter((p) => p.approved_for_partner_catalog);
  const header = [
    "id",
    "sku",
    "name_cn",
    "name_en",
    "category",
    "status",
    "craft_notes",
    "materials",
    "customization",
    "packaging",
    "image_url",
    "image_ai_generated",
  ];
  const escape = (v: string | boolean) => {
    const s = String(v);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const rows = approved.map((p) => {
    const safe = partnerSafeProduct(p);
    return [
      safe.id,
      safe.sku,
      safe.name_cn,
      safe.name_en,
      safe.category,
      safe.status,
      safe.craft_notes,
      safe.materials,
      safe.customization,
      safe.packaging,
      safe.image_url,
      Boolean(safe.image_ai_generated),
    ]
      .map(escape)
      .join(",");
  });
  return [header.join(","), ...rows].join("\n");
}
