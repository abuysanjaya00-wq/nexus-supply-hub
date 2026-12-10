export const HUB_BRAND = {
  product: "ChinaSupply Hub",
  line: "中国供应链开发与 Etsy 卖家合作平台",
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
 * 7 top-level groups. Leaf hrefs keep existing module routes where possible;
 * new entries map to thin pages that reuse the same local business data.
 */
export const HUB_NAV: HubNavGroup[] = [
  {
    id: "overview",
    label: "经营总览",
    href: "/hub",
  },
  {
    id: "market",
    label: "市场选品",
    children: [
      { href: "/hub/market", label: "类目研究" },
      { href: "/hub/market/etsy-1688", label: "Etsy类目·1688指令" },
      { href: "/hub/competitors", label: "爆款竞品" },
      { href: "/hub/opportunities", label: "产品机会" },
      { href: "/hub/craft", label: "工艺拆解" },
    ],
  },
  {
    id: "supply",
    label: "供应链开发",
    children: [
      { href: "/hub/sourcing", label: "1688选品" },
      { href: "/hub/inquiries", label: "AI批量询盘" },
      { href: "/hub/suppliers", label: "供应商管理" },
      { href: "/hub/quotes", label: "报价管理" },
    ],
  },
  {
    id: "product",
    label: "产品中心",
    children: [
      { href: "/hub/products", label: "产品核实" },
      { href: "/hub/costs", label: "成本利润" },
      { href: "/hub/albums", label: "产品图册" },
      { href: "/hub/partner-catalog", label: "合作产品目录" },
      { href: "/seller", label: "卖家目录(本地演示)" },
    ],
  },
  {
    id: "marketing",
    label: "营销获客",
    children: [
      { href: "/hub/ads/etsy", label: "Etsy卖家合作广告" },
      { href: "/hub/ads/facebook", label: "Facebook广告素材" },
      { href: "/hub/leads", label: "客户线索" },
    ],
  },
  {
    id: "crm",
    label: "客户管理",
    children: [
      { href: "/hub/customers/whatsapp", label: "WhatsApp客户" },
      { href: "/hub/customers/email", label: "邮箱客户" },
      { href: "/hub/follow-ups", label: "客户跟进" },
      { href: "/hub/pushes", label: "产品目录推送" },
    ],
  },
  {
    id: "system",
    label: "系统设置",
    children: [
      { href: "/hub/settings/access", label: "账号权限" },
      { href: "/hub/settings/data", label: "数据管理" },
      { href: "/hub/settings/evidence", label: "证据审核" },
      { href: "/hub/settings/audit", label: "操作日志" },
    ],
  },
];

/** Flat leaf links for home grids / active matching helpers. */
export const HUB_NAV_LEAVES: HubNavChild[] = HUB_NAV.flatMap((group) => {
  if (group.href) return [{ href: group.href, label: group.label }];
  return group.children ?? [];
});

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
    // /hub/settings exact → system
    if (
      group.id === "system" &&
      (pathname === "/hub/settings" || pathname.startsWith("/hub/settings/"))
    ) {
      return group.id;
    }
  }
  return null;
}

export function isHubLeafActive(pathname: string, href: string) {
  if (href === "/hub") return pathname === "/hub";
  return pathname === href || pathname.startsWith(`${href}/`);
}
