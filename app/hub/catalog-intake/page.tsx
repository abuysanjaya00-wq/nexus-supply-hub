"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  archiveCatalogSubmissionAction,
  importScreenedCatalogCandidatesAction,
} from "@/app/actions/hubActions";
import {
  CATALOG_FILE_ACCEPT,
  parseCatalogFile,
} from "@/lib/hub/catalog-file-parse";
import {
  parseCatalogIntake,
  type IntakeCandidate,
} from "@/lib/hub/catalog-intake";
import { useHubState } from "@/app/hub/use-hub-state";
import { PageHeader, Badge } from "../ui";

type FitFilter = "all" | "推荐" | "不推荐" | "待核实";

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("read failed"));
    reader.readAsDataURL(file);
  });
}

export default function CatalogIntakePage() {
  const state = useHubState();
  const [pending, startTransition] = useTransition();
  const [raw, setRaw] = useState("");
  const [parsed, setParsed] = useState<IntakeCandidate[]>([]);
  const [accepted, setAccepted] = useState<Record<string, boolean>>({});
  const [message, setMessage] = useState("");
  const [fitFilter, setFitFilter] = useState<FitFilter>("all");
  const [lastFilename, setLastFilename] = useState("paste.txt");
  const [lastFormat, setLastFormat] =
    useState<import("@/lib/hub/types").CatalogArchive["format"]>("text");

  const summary = useMemo(() => {
    const yes = parsed.filter((p) => accepted[p.key]).length;
    const rec = parsed.filter((p) => p.recommend === "推荐").length;
    const no = parsed.filter((p) => p.recommend === "不推荐").length;
    const pendingFit = parsed.filter((p) => p.recommend === "待核实").length;
    return { yes, rec, no, pendingFit, total: parsed.length };
  }, [parsed, accepted]);

  const visible = useMemo(() => {
    if (fitFilter === "all") return parsed;
    return parsed.filter((p) => p.recommend === fitFilter);
  }, [parsed, fitFilter]);

  const archives = state.catalog_archives ?? [];

  function applyCandidates(
    rows: IntakeCandidate[],
    meta: {
      filename: string;
      format: import("@/lib/hub/types").CatalogArchive["format"];
      text: string;
      mime?: string;
      size?: number;
      dataUrl?: string | null;
      warning?: string;
    },
  ) {
    setParsed(rows);
    setLastFilename(meta.filename);
    setLastFormat(meta.format);
    const next: Record<string, boolean> = {};
    for (const row of rows) {
      next[row.key] = row.recommend === "推荐";
    }
    setAccepted(next);

    const recommend_count = rows.filter((r) => r.recommend === "推荐").length;
    const reject_count = rows.filter((r) => r.recommend === "不推荐").length;
    const pending_count = rows.filter((r) => r.recommend === "待核实").length;

    startTransition(() => {
      archiveCatalogSubmissionAction({
        filename: meta.filename,
        mime: meta.mime || "text/plain",
        size_bytes: meta.size ?? new Blob([meta.text]).size,
        format: meta.format,
        extracted_text: meta.text,
        candidate_count: rows.length,
        recommend_count,
        reject_count,
        pending_count,
        file_data_url: meta.dataUrl ?? null,
        notes: meta.warning || "",
      });
    });

    setMessage(
      rows.length
        ? `已解析 ${rows.length} 条并自动存档「${meta.filename}」。推荐 ${recommend_count} · 不推荐 ${reject_count} · 待核实 ${pending_count}${
            meta.warning ? `。${meta.warning}` : ""
          }`
        : meta.warning || "未能解析出产品行，文件仍会尽量存档元数据。",
    );
  }

  function runParsePaste() {
    try {
      const rows = parseCatalogIntake(raw);
      applyCandidates(rows, {
        filename: `paste-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "")}.txt`,
        format: "text",
        text: raw,
        mime: "text/plain",
      });
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "解析失败，请检查表格列是否完整",
      );
    }
  }

  async function onPickFile(file: File | null) {
    if (!file) return;
    setMessage("正在解析目录文件…");
    try {
      const parsedFile = await parseCatalogFile(file);
      let dataUrl: string | null = null;
      if (file.size <= 1_200_000) {
        try {
          dataUrl = await fileToDataUrl(file);
        } catch {
          dataUrl = null;
        }
      }
      applyCandidates(parsedFile.candidates, {
        filename: file.name,
        format: parsedFile.format,
        text: parsedFile.text || raw,
        mime: file.type || "application/octet-stream",
        size: file.size,
        dataUrl,
        warning: parsedFile.warning,
      });
      if (parsedFile.text) setRaw(parsedFile.text.slice(0, 50_000));
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "文件解析失败，请换 Excel/CSV",
      );
    }
  }

  return (
    <div className="hub-panel">
      <PageHeader
        title="目录入库"
        lede="上传供应商目录（Excel / CSV / PDF / PPTX / JSON）或粘贴表格文本。系统自动存档提交内容，并按 Etsy 适合度标出「推荐 / 不推荐 / 待核实」。勾选后再写入产品库。"
        action={
          <Link href="/hub/partner-catalog" className="hub-btn hub-btn-ghost">
            去合作目录
          </Link>
        }
      />

      <section className="hub-block hub-stack">
        <label className="hub-field">
          <span>上传目录文件</span>
          <input
            type="file"
            accept={CATALOG_FILE_ACCEPT}
            disabled={pending}
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              void onPickFile(f);
              e.target.value = "";
            }}
          />
        </label>
        <label className="hub-field">
          <span>或粘贴目录文本（CSV / 表格 / JSON / 链接清单）</span>
          <textarea
            rows={8}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder={
              "name_cn,name_en,category,source_1688_url,image_url,notes\n木质席位卡,Wooden place card,Wedding,https://detail.1688.com/...,https://...,可定制激光"
            }
          />
        </label>
        <div className="hub-btn-row">
          <button
            type="button"
            className="hub-btn"
            disabled={pending || !raw.trim()}
            onClick={runParsePaste}
          >
            解析粘贴内容并存档
          </button>
          <button
            type="button"
            className="hub-btn hub-btn-ghost"
            disabled={pending || summary.yes === 0}
            onClick={() => {
              startTransition(() => {
                const res = importScreenedCatalogCandidatesAction({
                  rows: parsed.map((p) => ({
                    name_cn: p.name_cn,
                    name_en: p.name_en,
                    category: p.category,
                    source_1688_url: p.source_1688_url,
                    image_url: p.image_url,
                    notes: `${p.notes} | Etsy:${p.recommend} | ${p.reason}`,
                    accept: Boolean(accepted[p.key]),
                  })),
                });
                if (!res.ok) {
                  setMessage(res.error);
                  return;
                }
                setMessage(
                  `已从「${lastFilename}」入库 ${res.created} 条（跳过重复 ${res.skipped}）。格式 ${lastFormat}。可继续产品核实与合作目录上架。`,
                );
              });
            }}
          >
            将勾选款写入产品库
          </button>
        </div>
        <p className="hub-muted">
          共 {summary.total} · 推荐 {summary.rec} · 不推荐 {summary.no} · 待核实{" "}
          {summary.pendingFit} · 已勾选 {summary.yes}
        </p>
        {message ? <p className="hub-toast">{message}</p> : null}
      </section>

      {parsed.length > 0 ? (
        <section className="hub-block hub-stack">
          <div className="hub-btn-row" role="tablist" aria-label="适合度筛选">
            {(
              [
                ["all", "全部"],
                ["推荐", "推荐"],
                ["不推荐", "不推荐"],
                ["待核实", "待核实"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={fitFilter === id}
                className={`hub-btn hub-btn-ghost${fitFilter === id ? " is-active" : ""}`}
                onClick={() => setFitFilter(id)}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              className="hub-btn hub-btn-ghost"
              onClick={() => {
                const next: Record<string, boolean> = {};
                for (const row of parsed) {
                  next[row.key] = row.recommend === "推荐";
                }
                setAccepted(next);
              }}
            >
              只勾选推荐
            </button>
          </div>
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>入库</th>
                  <th>名称</th>
                  <th>类目</th>
                  <th>Etsy适合度</th>
                  <th>链接/图</th>
                  <th>原因</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => (
                  <tr key={row.key}>
                    <td>
                      <input
                        type="checkbox"
                        checked={Boolean(accepted[row.key])}
                        onChange={(e) =>
                          setAccepted((prev) => ({
                            ...prev,
                            [row.key]: e.target.checked,
                          }))
                        }
                      />
                    </td>
                    <td>
                      <strong>{row.name_cn}</strong>
                      {row.name_en ? (
                        <div className="hub-muted">{row.name_en}</div>
                      ) : null}
                    </td>
                    <td>{row.category}</td>
                    <td>
                      <Badge
                        tone={
                          row.recommend === "推荐"
                            ? "ok"
                            : row.recommend === "不推荐"
                              ? "warn"
                              : "neutral"
                        }
                      >
                        {row.recommend}
                      </Badge>
                    </td>
                    <td className="hub-muted">
                      {row.source_1688_url ? "有链接 " : "无链接 "}
                      {row.image_url ? "有图" : "无图"}
                    </td>
                    <td>{row.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <section className="hub-block">
        <h2 className="hub-block-title">已存档目录</h2>
        {archives.length === 0 ? (
          <p className="hub-muted">上传或解析后会自动出现在这里（保存在本机）。</p>
        ) : (
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>文件</th>
                  <th>格式</th>
                  <th>候选</th>
                  <th>推荐/不推荐</th>
                  <th>快照</th>
                </tr>
              </thead>
              <tbody>
                {archives.slice(0, 20).map((row) => (
                  <tr key={row.id}>
                    <td className="hub-muted">
                      {row.uploaded_at.replace("T", " ").slice(0, 19)}
                    </td>
                    <td>{row.filename}</td>
                    <td>{row.format}</td>
                    <td>{row.candidate_count}</td>
                    <td>
                      {row.recommend_count}/{row.reject_count}
                      {row.pending_count ? ` · 待核实${row.pending_count}` : ""}
                    </td>
                    <td>
                      {row.file_data_url ? (
                        <a
                          className="hub-link"
                          href={row.file_data_url}
                          download={row.filename}
                        >
                          下载存档
                        </a>
                      ) : (
                        <span className="hub-muted">仅文本元数据</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
