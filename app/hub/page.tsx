"use client";

import Link from "next/link";
import { useHubState } from "@/app/hub/use-hub-state";
import { PageHeader, Badge } from "./ui";

export default function HubOverviewPage() {
  const state = useHubState();
  const openInquiries = state.inquiries.filter((i) =>
    ["草稿", "待审核", "已批准", "已发送"].includes(i.status),
  ).length;
  const partnerReady = state.products.filter((p) => p.approved_for_partner_catalog)
    .length;
  const consentCustomers = state.customers.filter(
    (c) => c.marketing_consent && !c.unsubscribed,
  ).length;
  const pendingLeads = state.leads.filter((l) => !l.customer_id).length;

  const pipeline = [
    { label: "待研究", href: "/hub/products" },
    { label: "询盘中", href: "/hub/inquiries" },
    { label: "待核实", href: "/hub/products" },
    { label: "已核价", href: "/hub/costs" },
    { label: "可上架", href: "/hub/partner-catalog" },
  ].map((step) => ({
    ...step,
    count: state.products.filter((p) => p.status === step.label).length,
  }));

  return (
    <div className="hub-panel">
      <PageHeader
        title="01 经营总览"
        lede="中国供应链开发 → Etsy 卖家合作获客 → 同意后的目录转化。所有外发动作需人工审核，本地先跑通闭环。"
      />

      <section className="hub-kpi-grid">
        <article className="hub-kpi">
          <p className="hub-kpi-label">内部产品</p>
          <p className="hub-kpi-value">{state.products.length}</p>
          <p className="hub-kpi-meta">合作目录已批 {partnerReady}</p>
        </article>
        <article className="hub-kpi">
          <p className="hub-kpi-label">进行中询盘</p>
          <p className="hub-kpi-value">{openInquiries}</p>
          <p className="hub-kpi-meta">供应商 {state.suppliers.length}</p>
        </article>
        <article className="hub-kpi">
          <p className="hub-kpi-label">客户档案</p>
          <p className="hub-kpi-value">{state.customers.length}</p>
          <p className="hub-kpi-meta">可营销推送 {consentCustomers}</p>
        </article>
        <article className="hub-kpi">
          <p className="hub-kpi-label">待转化线索</p>
          <p className="hub-kpi-value">{pendingLeads}</p>
          <p className="hub-kpi-meta">推送记录 {state.pushes.length}</p>
        </article>
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">产品状态漏斗</h2>
        <div className="hub-funnel">
          {pipeline.map((step) => (
            <Link key={step.label} href={step.href} className="hub-funnel-item">
              <strong>{step.count}</strong>
              <span>{step.label}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="hub-split">
        <section className="hub-block">
          <h2 className="hub-block-title">业务闭环</h2>
          <ol className="hub-steps">
            <li>市场发现产品 → 拆解工艺</li>
            <li>1688 寻找工厂 → AI 批量询盘（待审）</li>
            <li>回复入库 → 核实 → 成本利润（缺数不计利润）</li>
            <li>图册 / 合作目录（隐藏内部成本与采购链）</li>
            <li>广告获客 → CRM → 同意后目录推送</li>
          </ol>
        </section>
        <section className="hub-block">
          <h2 className="hub-block-title">最近操作审计</h2>
          <ul className="hub-audit">
            {state.audit.slice(0, 8).map((row) => (
              <li key={row.id}>
                <Badge tone="accent">{row.action}</Badge>
                <span>{row.detail}</span>
                <time>{new Date(row.at).toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" })}</time>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
