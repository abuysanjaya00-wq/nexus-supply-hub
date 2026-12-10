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
 * Journey-first navigation. Secondary research tools stay reachable but
 * the primary path matches: Etsy类目 → 1688选品询盘 → 目录 → 广告 → CRM.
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
      { href: "/hub/sourcing", label: "1688选品记录" },
      { href: "/hub/sourcing/batch", label: "20链接批量询盘" },
      { href: "/hub/market", label: "类目研究(辅助)" },
    ],
  },
  {
    id: "supply",
    label: "② 询盘入库",
    children: [
      { href: "/hub/inquiries", label: "AI询盘工作台" },
      { href: "/hub/catalog-intake", label: "目录导入筛选" },
      { href: "/hub/suppliers", label: "供应商" },
      { href: "/hub/products", label: "产品核实" },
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
    title: "Etsy 全类目筛选",
    href: "/hub/market/etsy-1688",
    blurb: "选叶子类目，一键生成 1688 采购助手指令",
  },
  {
    step: 2,
    title: "粘贴约 20 条 1688 链接询盘",
    href: "/hub/sourcing/batch",
    blurb: "生成待审 AI 询盘正文，人工复制发送",
  },
  {
    step: 3,
    title: "导入目录并筛选可做款",
    href: "/hub/catalog-intake",
    blurb: "粘贴 CSV / 表格行 / 链接清单，标记可做并入库",
  },
  {
    step: 4,
    title: "上架合作目录 · 导出 PDF",
    href: "/hub/partner-catalog",
    blurb: "按类目筛选，导出可分享给客户的目录 PDF",
  },
  {
    step: 5,
    title: "生成 Facebook 广告图",
    href: "/hub/ads/facebook",
    blurb: "用已上架目录产品自动生成吸引 Etsy 卖家的素材",
  },
  {
    step: 6,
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
        pathname.startsWith("/hub/sourcing"))
    ) {
      return group.id;
    }
    if (
      group.id === "growth" &&
      (pathname.startsWith("/hub/ads") || pathname.startsWith("/hub/leads"))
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
