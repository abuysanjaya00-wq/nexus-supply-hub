import type { Metadata } from "next";
import WorkbenchShell from "./workbench-shell";

export const metadata: Metadata = {
  title: "出海电商工作台 · Women's Fashion-Global",
  description:
    "Women's Fashion-Global 出海电商工作台：销售汇总、新品调研、选品与竞品分析、主图生成、商品与售后、设计款式与客服术语。",
};

export default function WorkbenchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WorkbenchShell>{children}</WorkbenchShell>;
}
