"use client";

import Link from "next/link";
import { useHubState } from "@/app/hub/use-hub-state";
import { HUB_JOURNEY } from "@/lib/hub/nav";
import { PageHeader, Badge } from "./ui";

export default function HubOverviewPage() {
  const state = useHubState();
  const listed = state.products.filter(
    (p) =>
      p.catalog_status === "已上架" ||
      p.catalog_status === "已批准" ||
      p.approved_for_partner_catalog,
  ).length;
  const pendingInq = state.inquiries.filter((i) =>
    ["草稿", "待审核", "已批准", "已发送"].includes(i.status),
  ).length;
  const waCustomers = state.customers.filter((c) => c.whatsapp.trim()).length;
  const surveyLeads = state.leads.filter((l) => l.campaign === "合作问卷").length;

  return (
    <div className="hub-panel">
      <PageHeader
        title="ChinaSupply 工作台"
        lede="一条线做完：Etsy 全类目 → 1688 指令选品 → 约 20 链接询盘 → 目录筛选入库 → PDF 分享 → Facebook 广告 → WhatsApp 问卷客户。"
      />

      <section className="hub-kpi-grid">
        <article className="hub-kpi">
          <p className="hub-kpi-label">产品</p>
          <p className="hub-kpi-value">{state.products.length}</p>
          <p className="hub-kpi-meta">目录可推 {listed}</p>
        </article>
        <article className="hub-kpi">
          <p className="hub-kpi-label">进行中询盘</p>
          <p className="hub-kpi-value">{pendingInq}</p>
          <p className="hub-kpi-meta">供应商 {state.suppliers.length}</p>
        </article>
        <article className="hub-kpi">
          <p className="hub-kpi-label">WhatsApp 客户</p>
          <p className="hub-kpi-value">{waCustomers}</p>
          <p className="hub-kpi-meta">问卷线索 {surveyLeads}</p>
        </article>
        <article className="hub-kpi">
          <p className="hub-kpi-label">广告素材</p>
          <p className="hub-kpi-value">
            {state.ads.filter((a) => a.platform === "Facebook").length}
          </p>
          <p className="hub-kpi-meta">Facebook</p>
        </article>
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">主流程（按顺序点）</h2>
        <div className="hub-journey">
          {HUB_JOURNEY.map((step) => (
            <Link key={step.step} href={step.href} className="hub-journey-card">
              <span className="hub-journey-step">{step.step}</span>
              <strong>{step.title}</strong>
              <p>{step.blurb}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="hub-split">
        <section className="hub-block">
          <h2 className="hub-block-title">使用说明</h2>
          <ol className="hub-steps">
            <li>在「Etsy全类目」筛选叶子类目，复制 1688 采购助手指令去选品。</li>
            <li>把约 20 条 1688 链接贴进「批量询盘」，系统生成待审询盘正文（不自动外发）。</li>
            <li>供应商回目录（图/表格）后，在「目录导入筛选」粘贴并勾选可做款入库。</li>
            <li>「合作目录」上架后按类目导出 PDF，分享给 Etsy 卖家。</li>
            <li>用上架产品一键生成 Facebook 广告图草稿，吸引卖家合作。</li>
            <li>卖家填合作问卷 → 自动登记国家/邮箱/WhatsApp 到客户管理。</li>
          </ol>
          <p className="hub-muted">
            系统不会自动登录或爬取 1688；所有外发须你人工复制发送。
          </p>
        </section>
        <section className="hub-block">
          <h2 className="hub-block-title">最近操作</h2>
          <ul className="hub-audit">
            {state.audit.slice(0, 8).map((row) => (
              <li key={row.id}>
                <Badge tone="accent">{row.action}</Badge>
                <span>{row.detail}</span>
                <time>
                  {new Date(row.at).toLocaleString("zh-CN", {
                    timeZone: "Asia/Shanghai",
                  })}
                </time>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
