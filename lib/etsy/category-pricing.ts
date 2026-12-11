import type { EtsyCategoryNode } from "@/lib/etsy/types";

export type MoneyRange = {
  min: number;
  max: number;
  currency: "CNY" | "USD";
};

export type CategoryPriceOption = {
  id: "volume" | "standard" | "premium";
  label_zh: string;
  /** 1688 参考采购单价（人民币） */
  wholesale_cny: MoneyRange;
  /** 给 Etsy 卖家的参考合作/零售价带（美元） */
  partner_usd: MoneyRange;
  note_zh: string;
};

export type CategoryPricingGuide = {
  matched_rule: string;
  root_en: string;
  /** 该类目整体大概采购价区间 */
  wholesale_range_cny: MoneyRange;
  options: CategoryPriceOption[];
  disclaimer_zh: string;
};

function band(
  min: number,
  max: number,
  currency: MoneyRange["currency"],
): MoneyRange {
  return { min, max, currency };
}

function tiers(
  volume: [number, number, number, number],
  standard: [number, number, number, number],
  premium: [number, number, number, number],
  notes?: [string, string, string],
): CategoryPriceOption[] {
  const [vW0, vW1, vP0, vP1] = volume;
  const [sW0, sW1, sP0, sP1] = standard;
  const [pW0, pW1, pP0, pP1] = premium;
  return [
    {
      id: "volume",
      label_zh: "走量款",
      wholesale_cny: band(vW0, vW1, "CNY"),
      partner_usd: band(vP0, vP1, "USD"),
      note_zh: notes?.[0] ?? "低价带，适合测款与广告引流",
    },
    {
      id: "standard",
      label_zh: "常规款",
      wholesale_cny: band(sW0, sW1, "CNY"),
      partner_usd: band(sP0, sP1, "USD"),
      note_zh: notes?.[1] ?? "主力合作价带，性价比优先",
    },
    {
      id: "premium",
      label_zh: "精品款",
      wholesale_cny: band(pW0, pW1, "CNY"),
      partner_usd: band(pP0, pP1, "USD"),
      note_zh: notes?.[2] ?? "材质/工艺升级，适合高客单店铺",
    },
  ];
}

/**
 * Approximate guide only — not live 1688 quotes.
 * Longer path_prefix_en wins when multiple match.
 */
const RULES: Array<{
  path_prefix_en: string;
  wholesale_range_cny: MoneyRange;
  options: CategoryPriceOption[];
}> = [
  {
    path_prefix_en: "Jewelry",
    wholesale_range_cny: band(8, 180, "CNY"),
    options: tiers(
      [8, 25, 12, 28],
      [26, 80, 29, 65],
      [81, 180, 66, 150],
      ["镀层基础款", "925/石材常规款", "高定或厚镀/设计款"],
    ),
  },
  {
    path_prefix_en: "Weddings",
    wholesale_range_cny: band(5, 220, "CNY"),
    options: tiers(
      [5, 28, 10, 35],
      [29, 90, 36, 85],
      [91, 220, 86, 200],
      ["纸品/小物件", "亚克力/木质欢迎类", "大幅定制装置"],
    ),
  },
  {
    path_prefix_en: "Clothing",
    wholesale_range_cny: band(15, 260, "CNY"),
    options: tiers(
      [15, 45, 18, 45],
      [46, 120, 46, 95],
      [121, 260, 96, 220],
      ["基础针织/印花", "常规成衣", "礼服/重工刺绣"],
    ),
  },
  {
    path_prefix_en: "Shoes",
    wholesale_range_cny: band(25, 320, "CNY"),
    options: tiers(
      [25, 70, 25, 55],
      [71, 160, 56, 120],
      [161, 320, 121, 280],
    ),
  },
  {
    path_prefix_en: "Bags & Purses",
    wholesale_range_cny: band(18, 280, "CNY"),
    options: tiers(
      [18, 55, 22, 55],
      [56, 140, 56, 120],
      [141, 280, 121, 250],
    ),
  },
  {
    path_prefix_en: "Home & Living",
    wholesale_range_cny: band(12, 300, "CNY"),
    options: tiers(
      [12, 45, 15, 48],
      [46, 140, 49, 110],
      [141, 300, 111, 280],
      ["小家居饰品", "中件装饰/器皿", "大家具向或重工艺"],
    ),
  },
  {
    path_prefix_en: "Paper & Party Supplies",
    wholesale_range_cny: band(2, 80, "CNY"),
    options: tiers(
      [2, 12, 5, 18],
      [13, 35, 19, 40],
      [36, 80, 41, 90],
    ),
  },
  {
    path_prefix_en: "Pet Supplies",
    wholesale_range_cny: band(8, 160, "CNY"),
    options: tiers(
      [8, 30, 12, 35],
      [31, 80, 36, 75],
      [81, 160, 76, 140],
    ),
  },
  {
    path_prefix_en: "Toys & Games",
    wholesale_range_cny: band(6, 180, "CNY"),
    options: tiers(
      [6, 28, 10, 32],
      [29, 85, 33, 75],
      [86, 180, 76, 160],
    ),
  },
  {
    path_prefix_en: "Bath & Beauty",
    wholesale_range_cny: band(5, 120, "CNY"),
    options: tiers(
      [5, 22, 10, 28],
      [23, 60, 29, 55],
      [61, 120, 56, 110],
    ),
  },
  {
    path_prefix_en: "Accessories",
    wholesale_range_cny: band(4, 140, "CNY"),
    options: tiers(
      [4, 20, 8, 25],
      [21, 60, 26, 55],
      [61, 140, 56, 120],
    ),
  },
  {
    path_prefix_en: "Art & Collectibles",
    wholesale_range_cny: band(10, 400, "CNY"),
    options: tiers(
      [10, 40, 15, 45],
      [41, 150, 46, 130],
      [151, 400, 131, 350],
    ),
  },
  {
    path_prefix_en: "Craft Supplies & Tools",
    wholesale_range_cny: band(3, 150, "CNY"),
    options: tiers(
      [3, 18, 6, 22],
      [19, 55, 23, 50],
      [56, 150, 51, 130],
    ),
  },
  {
    path_prefix_en: "Electronics & Accessories",
    wholesale_range_cny: band(8, 220, "CNY"),
    options: tiers(
      [8, 35, 12, 40],
      [36, 100, 41, 90],
      [101, 220, 91, 200],
    ),
  },
  {
    path_prefix_en: "Books, Movies & Music",
    wholesale_range_cny: band(5, 100, "CNY"),
    options: tiers(
      [5, 20, 8, 25],
      [21, 50, 26, 45],
      [51, 100, 46, 90],
    ),
  },
];

const DEFAULT_RULE = {
  path_prefix_en: "(default)",
  wholesale_range_cny: band(10, 150, "CNY"),
  options: tiers(
    [10, 35, 12, 40],
    [36, 90, 41, 80],
    [91, 150, 81, 140],
  ),
};

function pathKey(path_en: string[]): string {
  return path_en.join(" > ");
}

function findRule(path_en: string[]) {
  const key = pathKey(path_en);
  let best = DEFAULT_RULE;
  let bestLen = -1;
  for (const rule of RULES) {
    if (
      key === rule.path_prefix_en ||
      key.startsWith(`${rule.path_prefix_en} > `)
    ) {
      if (rule.path_prefix_en.length > bestLen) {
        best = rule;
        bestLen = rule.path_prefix_en.length;
      }
    }
  }
  // also match root-only when path starts with root name
  if (best === DEFAULT_RULE && path_en[0]) {
    const root = RULES.find((r) => r.path_prefix_en === path_en[0]);
    if (root) best = root;
  }
  return best;
}

export function formatMoneyRange(range: MoneyRange): string {
  const unit = range.currency === "CNY" ? "¥" : "$";
  if (range.min === range.max) return `${unit}${range.min}`;
  return `${unit}${range.min}–${unit}${range.max}`;
}

/**
 * Approximate wholesale + partner price options for a selected Etsy category.
 * Heuristic by top-level (and path) — not live market quotes.
 */
export function getCategoryPricingGuide(
  node: EtsyCategoryNode,
): CategoryPricingGuide {
  const rule = findRule(node.path_en);
  return {
    matched_rule: rule.path_prefix_en,
    root_en: node.path_en[0] || node.name_en,
    wholesale_range_cny: rule.wholesale_range_cny,
    options: rule.options,
    disclaimer_zh:
      "参考区间，非实时行情；以询盘报价与样品核价为准。数字商品/受限类目仅作对照。",
  };
}

/** Compact line for 1688 brief (keep short). */
export function formatPricingBriefLine(
  guide: CategoryPricingGuide,
  optionId?: CategoryPriceOption["id"],
): string {
  const opt =
    guide.options.find((o) => o.id === optionId) ??
    guide.options.find((o) => o.id === "standard") ??
    guide.options[1];
  return `价：采购${formatMoneyRange(guide.wholesale_range_cny)}；${opt.label_zh}${formatMoneyRange(opt.wholesale_cny)}→卖家约${formatMoneyRange(opt.partner_usd)}`;
}
