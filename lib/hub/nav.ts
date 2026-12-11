export const HUB_BRAND = {
  product: "ChinaSupply Hub",
  line: "选品 → 询盘 → 目录 → 广告 → 获客",
  short: "CSH",
} as const;

export type HubNavChild = {
  href: string;
  label: string;
};

export type HubNavGroup = {
  id: string;
  label: string;
  /** Leaf link for groups without children (经营总览). */
  href?: string;
  children?: HubNavChild[];
};

/**
 * Journey-first navigation. Primary path:
 * Etsy类目 → 目录导入 → 合作目录 → 广告 → CRM.
 */
export const HUB_NAV: HubNavGroup[] = [
  {
    id: "overview",
    label: "工作台",
    href: "/hub",
  },
  {
    id: "select",
    label: "① 选品",
    children: [
      { href: "/hub/market/etsy-1688", label: "Etsy全类目·1688指令" },
      { href: "/hub/product-list", label: "产品列表" },
      { href: "/hub/market", label: "类目研究(辅助)" },
    ],
  },
  {
    id: "supply",
    label: "② 目录入库",
    children: [
      { href: "/hub/catalog-intake", label: "目录入库" },
      { href: "/hub/products", label: "产品核实" },
      { href: "/hub/suppliers", label: "供应商" },
      { href: "/hub/inquiries", label: "询盘工作台" },
      { href: "/hub/quotes", label: "报价" },
      { href: "/hub/costs", label: "成本利润" },
    ],
  },
  {
    id: "catalog",
    label: "③ 合作目录",
    children: [
      { href: "/hub/partner-catalog", label: "产品目录管理" },
      { href: "/hub/albums", label: "产品图册" },
      { href: "/seller", label: "卖家预览" },
    ],
  },
  {
    id: "growth",
    label: "④ 广告获客",
    children: [
      { href: "/hub/ads/facebook", label: "Facebook广告图" },
      { href: "/hub/ads/etsy", label: "Etsy合作广告" },
      { href: "/hub/leads", label: "广告线索" },
      { href: "/hub/leads/survey", label: "合作问卷登记" },
    ],
  },
  {
    id: "crm",
    label: "⑤ 客户",
    children: [
      { href: "/hub/customers/whatsapp", label: "WhatsApp客户" },
      { href: "/hub/customers/email", label: "邮箱客户" },
      { href: "/hub/pushes", label: "目录推送" },
      { href: "/hub/follow-ups", label: "跟进" },
    ],
  },
  {
    id: "portfolio",
    label: "Etsy 多店铺规划",
    children: [
      { href: "/hub/portfolio", label: "多店铺总览" },
      { href: "/hub/portfolio/classify", label: "产品分类池" },
      { href: "/hub/portfolio/markets", label: "细分市场分析" },
      { href: "/hub/portfolio/stores", label: "店铺规划" },
      { href: "/hub/portfolio/assign", label: "产品唯一分配" },
      { href: "/hub/portfolio/media", label: "产品图片素材中心" },
      { href: "/hub/portfolio/brand", label: "品牌视觉工作室" },
    ],
  },
  {
    id: "system",
    label: "设置",
    children: [
      { href: "/hub/settings/data", label: "数据备份" },
      { href: "/hub/settings/access", label: "本机设置" },
      { href: "/hub/settings/evidence", label: "证据审核" },
      { href: "/hub/settings/audit", label: "操作日志" },
      { href: "/hub/competitors", label: "竞品(辅助)" },
      { href: "/hub/opportunities", label: "机会(辅助)" },
      { href: "/hub/craft", label: "工艺(辅助)" },
    ],
  },
];

/** Flat leaf links for home grids / active matching helpers. */
export const HUB_NAV_LEAVES: HubNavChild[] = HUB_NAV.flatMap((group) => {
  if (group.href) return [{ href: group.href, label: group.label }];
  return group.children ?? [];
});

/** Primary journey steps shown on the hub home. */
export const HUB_JOURNEY = [
  {
    step: 1,
    title: "选品 · 类目指令与产品列表",
    href: "/hub/product-list",
    blurb: "导入供应链店铺全量产品，归入 Etsy 三级类目并生成开店模板",
  },
  {
    step: 2,
    title: "目录入库 · Etsy 适合度筛选",
    href: "/hub/catalog-intake",
    blurb: "上传 PDF/PPT/Excel 等目录，自动存档并区分推荐与不推荐",
  },
  {
    step: 3,
    title: "上架合作目录 · 导出 PDF",
    href: "/hub/partner-catalog",
    blurb: "按类目筛选，导出可分享给客户的目录 PDF",
  },
  {
    step: 4,
    title: "生成 Facebook 广告图",
    href: "/hub/ads/facebook",
    blurb: "用已上架目录产品自动生成吸引 Etsy 卖家的素材",
  },
  {
    step: 5,
    title: "问卷获客 · WhatsApp CRM",
    href: "/hub/leads/survey",
    blurb: "登记国家/邮箱/WhatsApp，转入客户管理",
  },
] as const;

export function findHubGroupId(pathname: string): string | null {
  for (const group of HUB_NAV) {
    if (group.href) {
      if (pathname === group.href) return group.id;
      continue;
    }
    for (const child of group.children ?? []) {
      if (
        pathname === child.href ||
        pathname.startsWith(`${child.href}/`)
      ) {
        return group.id;
      }
    }
    if (
      group.id === "system" &&
      (pathname === "/hub/settings" || pathname.startsWith("/hub/settings/"))
    ) {
      return group.id;
    }
    if (
      group.id === "select" &&
      (pathname.startsWith("/hub/market") ||
        pathname.startsWith("/hub/product-list"))
    ) {
      return group.id;
    }
    if (
      group.id === "growth" &&
      (pathname.startsWith("/hub/ads") || pathname.startsWith("/hub/leads"))
    ) {
      return group.id;
    }
    if (group.id === "portfolio" && pathname.startsWith("/hub/portfolio")) {
      return group.id;
    }
  }
  return null;
}

export function isHubLeafActive(pathname: string, href: string) {
  if (href === "/hub") return pathname === "/hub";
  return pathname === href || pathname.startsWith(`${href}/`);
}
