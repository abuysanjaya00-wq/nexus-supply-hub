"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { WORKBENCH_BRAND, WORKBENCH_NAV } from "@/lib/workbench/nav";

export default function WorkbenchShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="wb-root">
      <div className="wb-atmosphere" aria-hidden />

      <aside className={`wb-sidebar ${open ? "is-open" : ""}`}>
        <div className="wb-brand">
          <Link
            href="/workbench"
            className="wb-brand-mark"
            onClick={() => setOpen(false)}
          >
            {WORKBENCH_BRAND.short}
          </Link>
          <div className="wb-brand-copy">
            <p className="wb-brand-kicker">{WORKBENCH_BRAND.product}</p>
            <p className="wb-brand-title">{WORKBENCH_BRAND.line}</p>
          </div>
        </div>

        <nav className="wb-nav" aria-label="工作台模块">
          {WORKBENCH_NAV.map((item, index) => {
            const active =
              item.href === "/workbench"
                ? pathname === "/workbench"
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`wb-nav-link ${active ? "is-active" : ""}`}
                style={{ animationDelay: `${index * 35}ms` }}
                onClick={() => setOpen(false)}
              >
                <span className="wb-nav-label">{item.label}</span>
                <span className="wb-nav-hint">{item.hint}</span>
              </Link>
            );
          })}
        </nav>

        <div className="wb-sidebar-foot">
          <Link
            href="/"
            className="wb-foot-link"
            onClick={() => setOpen(false)}
          >
            返回首页
          </Link>
          <Link
            href="/products"
            className="wb-foot-link"
            onClick={() => setOpen(false)}
          >
            供应链选品
          </Link>
        </div>
      </aside>

      {open ? (
        <button
          type="button"
          className="wb-scrim"
          aria-label="关闭菜单"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <div className="wb-main">
        <header className="wb-topbar">
          <button
            type="button"
            className="wb-menu-btn"
            aria-label="打开菜单"
            onClick={() => setOpen(true)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="wb-topbar-brand">
            <span className="wb-topbar-product">{WORKBENCH_BRAND.product}</span>
            <span className="wb-topbar-line">{WORKBENCH_BRAND.line}</span>
          </div>
          <span className="wb-sample-pill">示例数据</span>
        </header>
        <div className="wb-content">{children}</div>
      </div>
    </div>
  );
}
