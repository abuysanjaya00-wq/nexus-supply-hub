"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  confirmHubRestoreAction,
  exportPartnerCatalogCsv,
  exportProductsCsv,
  exportSafetyBackupAction,
  getHubStorageHealthAction,
  importProductsCsvAction,
  prepareHubRestoreAction,
  resetHubSeedAction,
} from "@/app/actions/hubActions";
import {
  HUB_CORRUPT_RAW_KEY,
  HUB_LOCAL_STORAGE_KEY,
  type HubRecordCounts,
  type HubStorageHealth,
} from "@/lib/hub/browser-store";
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

function formatCounts(c: HubRecordCounts | null | undefined) {
  if (!c) return "（无法解析计数，可能为损坏原始备份）";
  return `产品 ${c.products} · 供应商 ${c.suppliers} · 询盘 ${c.inquiries} · 客户 ${c.customers} · 审计 ${c.audits}`;
}

type RestoreDraft = {
  raw: string;
  backupJson: string;
  backupFilename: string;
  backupSource: "live" | "corrupt_raw";
  currentCounts: HubRecordCounts | null;
  incomingCounts: HubRecordCounts;
  backupDownloaded: boolean;
};

export default function DataSettingsPage() {
  const state = useHubState();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [health, setHealth] = useState<HubStorageHealth | null>(null);
  const [restoreDraft, setRestoreDraft] = useState<RestoreDraft | null>(null);
  const [resetStep, setResetStep] = useState<0 | 1 | 2>(0);
  const [resetBackupOk, setResetBackupOk] = useState(false);
  const [resetPhrase, setResetPhrase] = useState("");
  const jsonRef = useRef<HTMLInputElement>(null);
  const csvRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setHealth(getHubStorageHealthAction());
  }, [state.products.length, state.audit.length, message]);

  const liveCounts: HubRecordCounts = {
    products: state.products.length,
    suppliers: state.suppliers.length,
    inquiries: state.inquiries.length,
    customers: state.customers.length,
    audits: state.audit.length,
  };

  return (
    <div className="hub-panel">
      <PageHeader
        title="数据管理"
        lede="正式数据源仅为浏览器 localStorage。JSON 全量备份/恢复带恢复前强制备份与对账；CSV 产品导入导出独立。无外部数据库。"
      />

      <div className="hub-warn-banner" role="status">
        <strong>正式数据源 · 方案 A</strong>
        <p>
          唯一正式业务库：<code>{HUB_LOCAL_STORAGE_KEY}</code>。
          <code>.data/chinasupply-hub.json</code>{" "}
          为历史归档只读文件，业务代码禁止写入或自动 reseeding。损坏备份键：
          <code>{HUB_CORRUPT_RAW_KEY}</code>。
        </p>
      </div>

      {health?.status === "corrupt" ? (
        <div className="hub-warn-banner" role="alert">
          <strong>数据损坏 / 版本不匹配 — 已禁止自动写入种子</strong>
          <p>
            {health.message}
            {health.rawPreserved
              ? " 原始内容已保留。请导入有效 JSON 备份恢复（恢复前仍会强制下载当前备份）。"
              : " 未找到保留的原始内容，请尽快导入已知良好备份。"}
          </p>
        </div>
      ) : null}

      <section className="hub-kpi-grid">
        <article className="hub-kpi">
          <p className="hub-kpi-label">产品</p>
          <p className="hub-kpi-value">{liveCounts.products}</p>
        </article>
        <article className="hub-kpi">
          <p className="hub-kpi-label">供应商</p>
          <p className="hub-kpi-value">{liveCounts.suppliers}</p>
        </article>
        <article className="hub-kpi">
          <p className="hub-kpi-label">客户</p>
          <p className="hub-kpi-value">{liveCounts.customers}</p>
        </article>
        <article className="hub-kpi">
          <p className="hub-kpi-label">审计条数</p>
          <p className="hub-kpi-value">{liveCounts.audits}</p>
        </article>
      </section>

      <section className="hub-block hub-stack">
        <h2 className="hub-block-title">JSON 全量备份 / 恢复</h2>
        <p className="hub-muted">
          恢复流程：选择文件 → 系统强制生成并下载当前备份 → 展示数量对账 →
          你确认后才覆盖写入。损坏时禁止静默 seed。
        </p>
        <div className="hub-btn-row">
          <button
            type="button"
            className="hub-btn"
            disabled={pending}
            onClick={() => {
              const safety = exportSafetyBackupAction();
              if (!safety.ok) {
                setMessage(`导出失败：${safety.error}`);
                return;
              }
              downloadText(
                `chinasupply-hub-backup-${new Date().toISOString().slice(0, 10)}.json`,
                safety.json,
                "application/json",
              );
              setMessage(
                `已导出 JSON 全量备份（来源 ${safety.source}；${formatCounts(safety.counts)}）`,
              );
            }}
          >
            导出 JSON 备份
          </button>
          <button
            type="button"
            className="hub-btn hub-btn-ghost"
            disabled={pending || Boolean(restoreDraft)}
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
                const prepared = prepareHubRestoreAction(text);
                if (!prepared.ok) {
                  setMessage(prepared.error);
                  setRestoreDraft(null);
                  return;
                }
                downloadText(
                  prepared.backupFilename,
                  prepared.backupJson,
                  "application/json",
                );
                setRestoreDraft({
                  raw: text,
                  backupJson: prepared.backupJson,
                  backupFilename: prepared.backupFilename,
                  backupSource: prepared.backupSource,
                  currentCounts: prepared.currentCounts,
                  incomingCounts: prepared.incomingCounts,
                  backupDownloaded: true,
                });
                setMessage(
                  `已强制下载恢复前备份（${prepared.backupFilename}，来源 ${prepared.backupSource}）。请核对数量后确认恢复。`,
                );
              });
            }}
          />
        </div>

        {restoreDraft ? (
          <div className="hub-block hub-stack" role="region" aria-label="恢复确认">
            <h3 className="hub-block-title">恢复前确认</h3>
            <p className="hub-muted">
              恢复前备份已下载：<code>{restoreDraft.backupFilename}</code>（
              {restoreDraft.backupSource}）
            </p>
            <p>
              <strong>当前</strong>：{formatCounts(restoreDraft.currentCounts)}
            </p>
            <p>
              <strong>备份文件</strong>：
              {formatCounts(restoreDraft.incomingCounts)}
            </p>
            <div className="hub-btn-row">
              <button
                type="button"
                className="hub-btn"
                disabled={pending || !restoreDraft.backupDownloaded}
                onClick={() => {
                  const ok = window.confirm(
                    [
                      "确认用所选 JSON 覆盖当前 localStorage 正式数据？",
                      `当前：${formatCounts(restoreDraft.currentCounts)}`,
                      `备份：${formatCounts(restoreDraft.incomingCounts)}`,
                      "此操作不可撤销（除已下载的恢复前备份外）。",
                    ].join("\n"),
                  );
                  if (!ok) return;
                  startTransition(() => {
                    const res = confirmHubRestoreAction(restoreDraft.raw, {
                      backupDownloaded: restoreDraft.backupDownloaded,
                      overwriteConfirmed: true,
                    });
                    if (!res.ok) {
                      setMessage(res.error);
                      return;
                    }
                    setMessage(
                      `恢复成功。对账：${formatCounts(res.counts)}`,
                    );
                    setRestoreDraft(null);
                    setHealth(getHubStorageHealthAction());
                  });
                }}
              >
                确认恢复并覆盖
              </button>
              <button
                type="button"
                className="hub-btn hub-btn-ghost"
                disabled={pending}
                onClick={() => {
                  setRestoreDraft(null);
                  setMessage("已取消恢复，未写入数据");
                }}
              >
                取消
              </button>
            </div>
          </div>
        ) : null}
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
            disabled={pending || health?.status === "corrupt"}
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
            disabled={pending || health?.status === "corrupt"}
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
            disabled={pending || health?.status === "corrupt"}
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
        <h2 className="hub-block-title">重置示例数据</h2>
        <p className="hub-muted">
          须先下载当前备份，再两次确认。损坏恢复模式下禁止重置。
        </p>
        {resetStep === 0 ? (
          <button
            type="button"
            className="hub-btn hub-btn-ghost"
            disabled={pending || health?.status === "corrupt"}
            onClick={() => {
              const safety = exportSafetyBackupAction();
              if (!safety.ok) {
                setMessage(`重置前备份失败：${safety.error}`);
                setResetBackupOk(false);
                return;
              }
              downloadText(
                `chinasupply-hub-pre-reset-${new Date()
                  .toISOString()
                  .replace(/[:.]/g, "-")}.json`,
                safety.json,
                "application/json",
              );
              setResetBackupOk(true);
              setResetStep(1);
              setMessage(
                `已下载重置前备份（${formatCounts(safety.counts)}）。请完成第一次确认。`,
              );
            }}
          >
            开始重置（先备份）
          </button>
        ) : null}
        {resetStep === 1 ? (
          <div className="hub-btn-row">
            <button
              type="button"
              className="hub-btn"
              disabled={pending || !resetBackupOk}
              onClick={() => {
                const ok = window.confirm(
                  "第一次确认：将丢弃当前 localStorage 业务数据并写入示例种子。已下载备份了吗？",
                );
                if (!ok) {
                  setResetStep(0);
                  setResetBackupOk(false);
                  setMessage("已取消重置");
                  return;
                }
                setResetStep(2);
                setResetPhrase("");
              }}
            >
              第一次确认
            </button>
            <button
              type="button"
              className="hub-btn hub-btn-ghost"
              onClick={() => {
                setResetStep(0);
                setResetBackupOk(false);
                setMessage("已取消重置");
              }}
            >
              取消
            </button>
          </div>
        ) : null}
        {resetStep === 2 ? (
          <div className="hub-stack">
            <label className="hub-field">
              <span>第二次确认：请输入「重置示例数据」</span>
              <input
                className="hub-input"
                value={resetPhrase}
                onChange={(e) => setResetPhrase(e.target.value)}
                placeholder="重置示例数据"
                autoComplete="off"
              />
            </label>
            <div className="hub-btn-row">
              <button
                type="button"
                className="hub-btn"
                disabled={pending || resetPhrase.trim() !== "重置示例数据"}
                onClick={() => {
                  startTransition(() => {
                    const res = resetHubSeedAction({
                      backupDownloaded: resetBackupOk,
                      firstConfirm: true,
                      secondConfirmPhrase: resetPhrase,
                    });
                    if (!res.ok) {
                      setMessage(res.error);
                      return;
                    }
                    setMessage("已重置为示例种子数据");
                    setResetStep(0);
                    setResetBackupOk(false);
                    setResetPhrase("");
                    setHealth(getHubStorageHealthAction());
                  });
                }}
              >
                最终重置
              </button>
              <button
                type="button"
                className="hub-btn hub-btn-ghost"
                onClick={() => {
                  setResetStep(0);
                  setResetBackupOk(false);
                  setResetPhrase("");
                  setMessage("已取消重置");
                }}
              >
                取消
              </button>
            </div>
          </div>
        ) : null}
        {message ? <p className="hub-toast">{message}</p> : null}
      </section>
    </div>
  );
}
