"use client";

import { useRef, useState, useTransition } from "react";
import {
  exportHubBackupJson,
  exportProductsCsv,
  importHubBackupAction,
  resetHubSeedAction,
} from "@/app/actions/hubActions";
import { HUB_LOCAL_STORAGE_KEY } from "@/lib/hub/browser-store";
import { useHubState } from "@/app/hub/use-hub-state";
import { PageHeader } from "../../ui";

function downloadText(filename: string, text: string, mime: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function DataSettingsPage() {
  const state = useHubState();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="hub-panel">
      <PageHeader
        title="数据管理"
        lede="业务数据保存在浏览器 localStorage。可导出/导入 JSON 备份，或导出产品 CSV。不连接外部数据库。"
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
        <div className="hub-btn-row">
          <button
            type="button"
            className="hub-btn"
            disabled={pending}
            onClick={() => {
              const json = exportHubBackupJson();
              downloadText(
                `chinasupply-hub-backup-${new Date().toISOString().slice(0, 10)}.json`,
                json,
                "application/json",
              );
              setMessage("已导出 JSON 备份到本机");
            }}
          >
            导出 JSON 备份
          </button>
          <button
            type="button"
            className="hub-btn hub-btn-ghost"
            disabled={pending}
            onClick={() => fileRef.current?.click()}
          >
            导入 JSON 恢复
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              startTransition(async () => {
                const text = await file.text();
                const res = importHubBackupAction(text);
                setMessage(res.ok ? "已从 JSON 备份恢复" : res.error);
              });
            }}
          />
          <button
            type="button"
            className="hub-btn hub-btn-ghost"
            disabled={pending}
            onClick={() => {
              const csv = exportProductsCsv();
              downloadText(
                `chinasupply-products-${new Date().toISOString().slice(0, 10)}.csv`,
                csv,
                "text/csv;charset=utf-8",
              );
              setMessage("已导出产品 CSV");
            }}
          >
            导出产品 CSV
          </button>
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
        </div>
        {message ? <p className="hub-toast">{message}</p> : null}
      </section>
    </div>
  );
}
