"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { HUB_BRAND, HUB_NAV } from "@/lib/hub/nav";

export default function HubShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="hub-root">
      <div className="hub-atmosphere" aria-hidden />
      <aside className={`hub-sidebar ${open ? "is-open" : ""}`}>
        <div className="hub-brand">
          <Link
            href="/hub"
            className="hub-brand-mark"
            onClick={() => setOpen(false)}
          >
            {HUB_BRAND.short}
          </Link>
          <div>
            <p className="hub-brand-kicker">{HUB_BRAND.product}</p>
            <p className="hub-brand-title">{HUB_BRAND.line}</p>
          </div>
        </div>

        <nav className="hub-nav" aria-label="ChinaSupply Hub 导航">
          {HUB_NAV.map((item) => {
            const active =
              item.href === "/hub"
                ? pathname === "/hub"
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`hub-nav-link ${active ? "is-active" : ""}`}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hub-sidebar-foot">
          <Link href="/" className="hub-foot-link" onClick={() => setOpen(false)}>
            返回首页
          </Link>
          <Link
            href="/products"
            className="hub-foot-link"
            onClick={() => setOpen(false)}
          >
            原选品中心
          </Link>
          <Link
            href="/workbench"
            className="hub-foot-link"
            onClick={() => setOpen(false)}
          >
            Fashion 工作台
          </Link>
        </div>
      </aside>

      {open ? (
        <button
          type="button"
          className="hub-scrim"
          aria-label="关闭菜单"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <div className="hub-main">
        <header className="hub-topbar">
          <button
            type="button"
            className="hub-menu-btn"
            aria-label="打开菜单"
            onClick={() => setOpen(true)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div>
            <p className="hub-topbar-product">{HUB_BRAND.product}</p>
            <p className="hub-topbar-line">闭环运营中枢</p>
          </div>
          <span className="hub-pill">浏览器 localStorage · 无自动外发</span>
        </header>
        <div className="hub-content">{children}</div>
      </div>
    </div>
  );
}
