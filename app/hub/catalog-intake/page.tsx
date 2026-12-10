"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { importScreenedCatalogCandidatesAction } from "@/app/actions/hubActions";
import {
  parseCatalogIntake,
  type IntakeCandidate,
} from "@/lib/hub/catalog-intake";
import { PageHeader, Badge } from "../ui";

export default function CatalogIntakePage() {
  const [pending, startTransition] = useTransition();
  const [raw, setRaw] = useState("");
  const [parsed, setParsed] = useState<IntakeCandidate[]>([]);
  const [accepted, setAccepted] = useState<Record<string, boolean>>({});
  const [message, setMessage] = useState("");

  const summary = useMemo(() => {
    const yes = parsed.filter((p) => accepted[p.key]).length;
    const rec = parsed.filter((p) => p.recommend === "可做").length;
    return { yes, rec, total: parsed.length };
  }, [parsed, accepted]);

  function runParse() {
    const rows = parseCatalogIntake(raw);
    setParsed(rows);
    const next: Record<string, boolean> = {};
    for (const row of rows) {
      next[row.key] = row.recommend === "可做";
    }
    setAccepted(next);
    setMessage(
      rows.length
        ? `已解析 ${rows.length} 条。PPT 请先另存为表格/CSV 再粘贴；图片请填图片 URL 列。`
        : "未能解析内容，请粘贴 CSV/TSV/JSON 或链接清单。",
    );
  }

  return (
    <div className="hub-panel">
      <PageHeader
        title="目录导入筛选"
        lede="粘贴供应商目录（CSV / 表格行 / JSON / 1688 链接清单）。系统先筛「可做 / 待核实 / 不建议」，你勾选后再写入产品库。不自动爬取 1688 店铺。"
        action={
          <Link href="/hub/partner-catalog" className="hub-btn hub-btn-ghost">
            去合作目录
          </Link>
        }
      />

      <section className="hub-block hub-stack">
        <label className="hub-field">
          <span>粘贴目录内容</span>
          <textarea
            rows={10}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder={
              "name_cn,name_en,category,source_1688_url,image_url,notes\n木质席位卡,Wooden place card,Wedding,https://detail.1688.com/...,https://...,POD样册"
            }
          />
        </label>
        <div className="hub-btn-row">
          <button type="button" className="hub-btn" onClick={runParse}>
            解析并预筛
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
                    notes: `${p.notes} | ${p.reason}`,
                    accept: Boolean(accepted[p.key]),
                  })),
                });
                if (!res.ok) {
                  setMessage(res.error);
                  return;
                }
                setMessage(
                  `已入库 ${res.created} 条（跳过重复 ${res.skipped}）。可继续到产品核实与合作目录上架。`,
                );
              });
            }}
          >
            将勾选款写入产品库
          </button>
        </div>
        <p className="hub-muted">
          共 {summary.total} · 建议可做 {summary.rec} · 已勾选 {summary.yes}
        </p>
        {message ? <p className="hub-toast">{message}</p> : null}
      </section>

      {parsed.length > 0 ? (
        <section className="hub-block">
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>入库</th>
                  <th>名称</th>
                  <th>类目</th>
                  <th>预筛</th>
                  <th>链接/图</th>
                  <th>原因</th>
                </tr>
              </thead>
              <tbody>
                {parsed.map((row) => (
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
                          row.recommend === "可做"
                            ? "ok"
                            : row.recommend === "不建议"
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
    </div>
  );
}
