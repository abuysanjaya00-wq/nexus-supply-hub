export const HUB_BRAND = {
  product: "ChinaSupply Hub",
  line: "中国供应链开发与 Etsy 卖家合作平台",
  short: "CSH",
} as const;

export const HUB_NAV = [
  { href: "/hub", label: "01 经营总览", group: "overview" },
  { href: "/hub/market", label: "02 市场与类目研究", group: "research" },
  { href: "/hub/competitors", label: "03 爆款与竞品分析", group: "research" },
  { href: "/hub/sourcing", label: "04 1688供应链开发", group: "supply" },
  { href: "/hub/inquiries", label: "05 AI批量询盘", group: "supply" },
  { href: "/hub/suppliers", label: "06 供应商资料库", group: "supply" },
  { href: "/hub/products", label: "07 产品核实与开发", group: "product" },
  { href: "/hub/costs", label: "08 成本与利润计算", group: "product" },
  { href: "/hub/albums", label: "09 产品图册", group: "product" },
  { href: "/hub/partner-catalog", label: "10 合作产品目录", group: "product" },
  { href: "/hub/ads/facebook", label: "11 Facebook广告素材", group: "marketing" },
  { href: "/hub/ads/etsy", label: "12 Etsy卖家合作管理", group: "marketing" },
  { href: "/hub/customers/whatsapp", label: "13 WhatsApp客户管理", group: "crm" },
  { href: "/hub/customers/email", label: "14 邮箱客户管理", group: "crm" },
  { href: "/hub/pushes", label: "15 客户目录推送", group: "crm" },
  { href: "/hub/settings", label: "16 系统设置", group: "system" },
] as const;

export type HubHref = (typeof HUB_NAV)[number]["href"];
