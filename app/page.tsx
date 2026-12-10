import Link from "next/link";
import { ArrowRight, Boxes, LayoutDashboard } from "lucide-react";
import { HUB_BRAND, HUB_NAV } from "@/lib/hub/nav";

export default function Home() {
  return (
    <div className="relative isolate min-h-screen overflow-hidden text-[var(--ink)]">
      <section className="relative min-h-[100svh] overflow-hidden">
        <div
          className="absolute inset-0 scale-105 bg-cover bg-center animate-[rise-in_1.1s_ease_both]"
          style={{
            backgroundImage:
              "url(https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=2400&q=80)",
          }}
          aria-hidden
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(105deg, rgba(242,246,244,0.95) 0%, rgba(242,246,244,0.84) 46%, rgba(20,32,28,0.35) 100%)",
          }}
          aria-hidden
        />

        <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 pb-2 pt-5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--ink)] font-[family-name:var(--font-display)] text-xs font-bold tracking-wide text-[#eef6f2]">
              {HUB_BRAND.short}
            </span>
            <span className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight">
              {HUB_BRAND.product}
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden text-sm font-semibold text-[var(--ink-soft)] transition hover:text-[var(--accent)] sm:inline"
            >
              登录
            </Link>
            <Link
              href="/hub"
              className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[#f4faf8] shadow-[0_10px_24px_rgba(15,107,92,0.25)] transition hover:bg-[var(--accent-deep)]"
            >
              进入平台
            </Link>
          </div>
        </header>

        <div className="relative z-10 mx-auto flex min-h-[calc(100svh-5rem)] w-full max-w-6xl flex-col justify-center px-4 pb-16 pt-10 sm:px-6">
          <div className="max-w-2xl animate-[rise-in_0.7s_ease_both]">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
              {HUB_BRAND.line}
            </p>
            <h1 className="mt-4 font-[family-name:var(--font-display)] text-5xl font-semibold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
              ChinaSupply Hub
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--ink-soft)] sm:text-lg">
              市场发现 → 工艺拆解 → 1688 开发 → AI 询盘审核 → 核价图册 →
              广告获客 → WhatsApp/邮箱 CRM → 同意后的目录转化。本地可跑通闭环，不自动外发。
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/hub"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-7 py-3.5 text-sm font-semibold text-[#f4faf8] shadow-[0_12px_28px_rgba(15,107,92,0.28)] transition hover:bg-[var(--accent-deep)]"
              >
                <LayoutDashboard className="h-4 w-4" />
                打开经营总览
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/products"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-white/70 px-7 py-3.5 text-sm font-semibold text-[var(--ink-soft)] backdrop-blur transition hover:bg-white"
              >
                <Boxes className="h-4 w-4 text-[var(--accent)]" />
                保留的原选品中心
              </Link>
            </div>
          </div>
        </div>
      </section>

      <main className="relative z-10 border-t border-[var(--line)] bg-[rgba(242,246,244,0.94)]">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
            Final architecture
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight">
            七大后台模块
          </h2>
          <ul className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {HUB_NAV.map((group) => (
              <li key={group.id}>
                <Link
                  href={group.href ?? group.children?.[0]?.href ?? "/hub"}
                  className="group flex flex-col gap-2 rounded-2xl border border-[var(--line)] bg-white/65 px-4 py-3.5 backdrop-blur transition hover:-translate-y-0.5 hover:border-[rgba(15,107,92,0.28)] hover:bg-white/90"
                >
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-sm font-bold text-[var(--ink)]">
                      {group.label}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[var(--accent)] opacity-0 transition group-hover:opacity-100" />
                  </span>
                  {group.children?.length ? (
                    <span className="text-xs font-medium text-[var(--muted)]">
                      {group.children.map((c) => c.label).join(" · ")}
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  );
}
