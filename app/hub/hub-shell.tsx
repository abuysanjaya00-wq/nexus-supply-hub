"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import {
  findHubGroupId,
  HUB_BRAND,
  HUB_NAV,
  isHubLeafActive,
} from "@/lib/hub/nav";
import { getHubStorageHealth } from "@/lib/hub/browser-store";

export default function HubShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [storageCorrupt, setStorageCorrupt] = useState(false);

  useEffect(() => {
    const refresh = () => {
      const health = getHubStorageHealth();
      setStorageCorrupt(health.status === "corrupt");
    };
    refresh();
    window.addEventListener("chinasupply-hub-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("chinasupply-hub-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [pathname]);

  const activeGroupId = findHubGroupId(pathname);
  const [expandOverride, setExpandOverride] = useState<{
    path: string;
    id: string | null;
  } | null>(null);

  const expandedId =
    expandOverride && expandOverride.path === pathname
      ? expandOverride.id
      : activeGroupId;

  function toggleGroup(id: string) {
    setExpandOverride({
      path: pathname,
      id: expandedId === id ? null : id,
    });
  }

  return (
    <div className="hub-root">
      <div className="hub-atmosphere" aria-hidden />
      <aside className={`hub-sidebar ${drawerOpen ? "is-open" : ""}`}>
        <div className="hub-brand">
          <Link
            href="/hub"
            className="hub-brand-mark"
            onClick={() => setDrawerOpen(false)}
          >
            {HUB_BRAND.short}
          </Link>
          <div>
            <p className="hub-brand-kicker">{HUB_BRAND.product}</p>
            <p className="hub-brand-title">{HUB_BRAND.line}</p>
          </div>
        </div>

        <nav className="hub-nav" aria-label="ChinaSupply Hub 导航">
          {HUB_NAV.map((group) => {
            if (group.href) {
              const active = isHubLeafActive(pathname, group.href);
              return (
                <Link
                  key={group.id}
                  href={group.href}
                  className={`hub-nav-top ${active ? "is-active" : ""}`}
                  onClick={() => setDrawerOpen(false)}
                >
                  {group.label}
                </Link>
              );
            }

            const expanded = expandedId === group.id;
            const groupActive = activeGroupId === group.id;

            return (
              <div
                key={group.id}
                className={`hub-nav-group ${groupActive ? "is-current" : ""} ${expanded ? "is-open" : ""}`}
              >
                <button
                  type="button"
                  className="hub-nav-top hub-nav-toggle"
                  aria-expanded={expanded}
                  onClick={() => toggleGroup(group.id)}
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`hub-nav-chevron ${expanded ? "is-open" : ""}`}
                    aria-hidden
                  />
                </button>
                {expanded ? (
                  <div className="hub-nav-children" role="group">
                    {(group.children ?? []).map((child) => {
                      const active = isHubLeafActive(pathname, child.href);
                      return (
                        <Link
                          key={child.href}
                          href={child.href}
                          className={`hub-nav-child ${active ? "is-active" : ""}`}
                          onClick={() => setDrawerOpen(false)}
                        >
                          {child.label}
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>

        <div className="hub-sidebar-foot">
          <Link
            href="/"
            className="hub-foot-link"
            onClick={() => setDrawerOpen(false)}
          >
            返回首页
          </Link>
          <Link
            href="/products"
            className="hub-foot-link"
            onClick={() => setDrawerOpen(false)}
          >
            原选品中心
          </Link>
          <Link
            href="/workbench"
            className="hub-foot-link"
            onClick={() => setDrawerOpen(false)}
          >
            Fashion 工作台
          </Link>
        </div>
      </aside>

      {drawerOpen ? (
        <button
          type="button"
          className="hub-scrim"
          aria-label="关闭菜单"
          onClick={() => setDrawerOpen(false)}
        />
      ) : null}

      <div className="hub-main">
        <header className="hub-topbar">
          <button
            type="button"
            className="hub-menu-btn"
            aria-label="打开菜单"
            onClick={() => setDrawerOpen(true)}
          >
            {drawerOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
          <div>
            <p className="hub-topbar-product">{HUB_BRAND.product}</p>
            <p className="hub-topbar-line">闭环运营中枢</p>
          </div>
          <span className="hub-pill">浏览器 localStorage · 无自动外发</span>
        </header>
        <div className="hub-content">
          {storageCorrupt ? (
            <div className="hub-warn-banner" role="alert">
              <strong>localStorage 数据损坏或版本不匹配</strong>
              <p>
                已禁止自动写入种子与业务写入。请前往
                <Link href="/hub/settings/data"> 数据管理 </Link>
                导入有效 JSON 备份恢复。
              </p>
            </div>
          ) : null}
          {children}
        </div>
      </div>
    </div>
  );
}
