export const WORKBENCH_BRAND = {
  product: "出海电商工作台",
  line: "Women's Fashion-Global",
  short: "WFG",
} as const;

export const WORKBENCH_NAV = [
  { href: "/workbench", label: "销售汇总", hint: "Sales overview" },
  { href: "/workbench/research", label: "新品调研", hint: "New product research" },
  { href: "/workbench/selection", label: "选品分析", hint: "Selection analysis" },
  { href: "/workbench/competitors", label: "竞品分析", hint: "Competitor analysis" },
  { href: "/workbench/main-image", label: "电商主图生成", hint: "Main image studio" },
  { href: "/workbench/products", label: "商品管理", hint: "Catalog & SKUs" },
  { href: "/workbench/after-sales", label: "售后管理", hint: "After-sales desk" },
  { href: "/workbench/design", label: "设计款式", hint: "Style boards" },
  { href: "/workbench/cs-terms", label: "客服术语", hint: "CS glossary" },
] as const;

export type WorkbenchHref = (typeof WORKBENCH_NAV)[number]["href"];
