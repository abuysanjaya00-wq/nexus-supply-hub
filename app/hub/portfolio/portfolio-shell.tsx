"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS: Array<{ href: string; label: string; exact?: boolean }> = [
  { href: "/hub/portfolio", label: "多店铺总览", exact: true },
  { href: "/hub/portfolio/classify", label: "产品分类池" },
  { href: "/hub/portfolio/markets", label: "细分市场分析" },
  { href: "/hub/portfolio/stores", label: "店铺规划" },
  { href: "/hub/portfolio/assign", label: "产品唯一分配" },
  { href: "/hub/portfolio/media", label: "产品图片素材中心" },
  { href: "/hub/portfolio/brand", label: "品牌视觉工作室" },
];

export function PortfolioShell({
  children,
  title,
  lede,
}: {
  children: React.ReactNode;
  title: string;
  lede: string;
}) {
  const pathname = usePathname();
  return (
    <div className="hub-panel portfolio-page">
      <header className="hub-page-header">
        <div>
          <p className="hub-meta">Etsy 多店铺规划 · 模式 A 独立细分店铺</p>
          <h1 className="hub-page-title">{title}</h1>
          <p className="hub-page-lede">{lede}</p>
        </div>
      </header>
      <nav className="portfolio-tabs" aria-label="多店铺规划子页">
        {TABS.map((tab) => {
          const active = tab.exact
            ? pathname === tab.href
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`portfolio-tab${active ? " is-active" : ""}`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
      {children}
    </div>
  );
}
