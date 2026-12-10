"use client";

import { useRef, useState, useTransition } from "react";
import {
  exportHubBackupJson,
  exportPartnerCatalogCsv,
  exportProductsCsv,
  importHubBackupAction,
  importProductsCsvAction,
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
  const jsonRef = useRef<HTMLInputElement>(null);
  const csvRef = useRef<HTMLInputElement>(null);

  return (
    <div className="hub-panel">
      <PageHeader
        title="数据管理"
        lede="区分 JSON 全量备份/恢复 与 CSV 产品导出/导入。合作目录 CSV 仅含已批准产品且不含采购链接。本地 localStorage，无外部数据库。"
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
        <h2 className="hub-block-title">JSON 全量备份 / 恢复</h2>
        <p className="hub-muted">
          存储键：<code>{HUB_LOCAL_STORAGE_KEY}</code>
        </p>
        <div className="hub-btn-row">
          <button
            type="button"
            className="hub-btn"
            disabled={pending}
            onClick={() => {
              downloadText(
                `chinasupply-hub-backup-${new Date().toISOString().slice(0, 10)}.json`,
                exportHubBackupJson(),
                "application/json",
              );
              setMessage("已导出 JSON 全量备份");
            }}
          >
            导出 JSON 备份
          </button>
          <button
            type="button"
            className="hub-btn hub-btn-ghost"
            disabled={pending}
            onClick={() => jsonRef.current?.click()}
          >
            导入 JSON 恢复
          </button>
          <input
            ref={jsonRef}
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
        </div>
      </section>

      <section className="hub-block hub-stack">
        <h2 className="hub-block-title">CSV 产品导出 / 导入</h2>
        <p className="hub-muted">
          内部 CSV 可含未批准产品；导入时同名/同 ID 跳过且不覆盖；导入不会自动批准合作目录。
        </p>
        <div className="hub-btn-row">
          <button
            type="button"
            className="hub-btn hub-btn-ghost"
            disabled={pending}
            onClick={() => {
              downloadText(
                `chinasupply-products-${new Date().toISOString().slice(0, 10)}.csv`,
                exportProductsCsv(),
                "text/csv;charset=utf-8",
              );
              setMessage("已导出产品 CSV（内部全量）");
            }}
          >
            导出产品 CSV
          </button>
          <button
            type="button"
            className="hub-btn hub-btn-ghost"
            disabled={pending}
            onClick={() => csvRef.current?.click()}
          >
            导入产品 CSV
          </button>
          <input
            ref={csvRef}
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              startTransition(async () => {
                const text = await file.text();
                const res = importProductsCsvAction(text);
                if (!res.ok) {
                  setMessage(res.error);
                  return;
                }
                setMessage(
                  `CSV 导入完成：新建 ${res.created}，跳过 ${res.skipped}${
                    res.errors.length ? `；错误 ${res.errors.length}` : ""
                  }`,
                );
              });
            }}
          />
          <button
            type="button"
            className="hub-btn hub-btn-ghost"
            disabled={pending}
            onClick={() => {
              downloadText(
                `chinasupply-partner-catalog-${new Date().toISOString().slice(0, 10)}.csv`,
                exportPartnerCatalogCsv(),
                "text/csv;charset=utf-8",
              );
              setMessage("已导出合作目录 CSV（仅已批准，无采购链接）");
            }}
          >
            导出合作目录 CSV
          </button>
        </div>
      </section>

      <section className="hub-block hub-stack">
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
