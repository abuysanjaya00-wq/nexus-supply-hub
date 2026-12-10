"use client";

import { useState, useTransition } from "react";
import { resetHubSeedAction } from "@/app/actions/hubActions";
import { HUB_LOCAL_STORAGE_KEY } from "@/lib/hub/browser-store";
import { useHubState } from "@/app/hub/use-hub-state";
import { PageHeader } from "../../ui";

export default function DataSettingsPage() {
  const state = useHubState();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  return (
    <div className="hub-panel">
      <PageHeader
        title="数据管理"
        lede="业务数据保存在浏览器 localStorage。可查看规模并重置为示例种子数据。"
      />
      <section className="hub-kpi-grid">
        <article className="hub-kpi">
          <p className="hub-kpi-label">产品</p>
          <p className="hub-kpi-value">{state.products.length}</p>
        </article>
        <article className="hub-kpi">
          <p className="hub-kpi-label">供应商</p>
          <p className="hub-kpi-value">{state.suppliers.length}</p>
        </article>
        <article className="hub-kpi">
          <p className="hub-kpi-label">客户</p>
          <p className="hub-kpi-value">{state.customers.length}</p>
        </article>
        <article className="hub-kpi">
          <p className="hub-kpi-label">审计条数</p>
          <p className="hub-kpi-value">{state.audit.length}</p>
        </article>
      </section>
      <section className="hub-block hub-stack">
        <p className="hub-muted">
          存储键：<code>{HUB_LOCAL_STORAGE_KEY}</code>
        </p>
        <button
          type="button"
          className="hub-btn hub-btn-ghost"
          disabled={pending}
          onClick={() => {
            startTransition(() => {
              resetHubSeedAction();
              setMessage("已重置为示例种子数据");
            });
          }}
        >
          重置示例数据
        </button>
        {message ? <p className="hub-toast">{message}</p> : null}
      </section>
    </div>
  );
}
