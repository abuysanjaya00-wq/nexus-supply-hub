"use client";

import { useMemo, useState, useTransition } from "react";
import {
  ensureClassificationShellAction,
  updateProductClassificationAction,
} from "@/app/actions/portfolioActions";
import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, EmptyState } from "@/app/hub/ui";
import type { ClassificationReviewStatus } from "@/lib/hub/types";
import { PortfolioShell } from "../portfolio-shell";

const STATUSES: ClassificationReviewStatus[] = [
  "未分类",
  "待分析",
  "待审核",
  "已确认",
  "需修正",
  "已淘汰",
];

export default function PortfolioClassifyPage() {
  const state = useHubState();
  const [pending, start] = useTransition();
  const [filter, setFilter] = useState<string>("all");
  const [q, setQ] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const products = state.products;
  const visible = useMemo(() => {
    return products.filter((p) => {
      const st = p.classification?.review_status || "未分类";
      if (filter !== "all" && st !== filter) return false;
      if (!q.trim()) return true;
      const blob = `${p.name_cn} ${p.name_en} ${p.source_raw?.offer_id || ""} ${p.classification?.l3 || ""}`.toLowerCase();
      return blob.includes(q.trim().toLowerCase());
    });
  }, [products, filter, q]);

  const active = products.find((p) => p.id === activeId) || visible[0] || null;

  return (
    <PortfolioShell
      title="产品分类池"
      lede="复用 Hub 正式产品库。原始导入字段与分类结果分开保存。本轮为人工编辑/审核框架；未接通模型时不做「AI 自动识别」宣称。"
    >
      <div className="hub-inline-actions">
        <label className="hub-field">
          <span>审核状态</span>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">全部</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="hub-field">
          <span>搜索</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="名称 / 宝贝ID / L3"
          />
        </label>
      </div>
      {message ? <p className="hub-note">{message}</p> : null}

      <div className="portfolio-split">
        <section className="hub-block">
          <h2 className="hub-block-title">产品（{visible.length}）</h2>
          {visible.length === 0 ? (
            <EmptyState>正式库暂无产品，或筛选为空。</EmptyState>
          ) : (
            <ul className="hub-list">
              {visible.slice(0, 80).map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    className="product-list-l3-btn"
                    onClick={() => {
                      setActiveId(p.id);
                      start(() => {
                        ensureClassificationShellAction(p.id);
                      });
                    }}
                  >
                    <strong>{p.name_cn}</strong>
                    <span>
                      {p.classification?.review_status || "未分类"}
                      {p.source_raw?.offer_id
                        ? ` · ${p.source_raw.offer_id}`
                        : ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="hub-block">
          <h2 className="hub-block-title">分类编辑</h2>
          {!active ? (
            <EmptyState>选择左侧产品。</EmptyState>
          ) : (
            <ClassificationForm
              key={active.id}
              productId={active.id}
              name={active.name_cn}
              raw={active.source_raw}
              initial={active.classification}
              pending={pending}
              onSaved={(msg) => setMessage(msg)}
              start={start}
            />
          )}
        </section>
      </div>
    </PortfolioShell>
  );
}

function ClassificationForm({
  productId,
  name,
  raw,
  initial,
  pending,
  onSaved,
  start,
}: {
  productId: string;
  name: string;
  raw: import("@/lib/hub/types").ProductSourceRaw | undefined;
  initial: import("@/lib/hub/types").ProductClassification | undefined;
  pending: boolean;
  onSaved: (msg: string) => void;
  start: (fn: () => void) => void;
}) {
  const [form, setForm] = useState({
    l1: initial?.l1 || "",
    l2: initial?.l2 || "",
    l3: initial?.l3 || "",
    use_case: initial?.use_case || "",
    scene: initial?.scene || "",
    audience: initial?.audience || "",
    style: initial?.style || "",
    material: initial?.material || "",
    craft: initial?.craft || "",
    personalized: initial?.personalized || "未核实",
    customizable: initial?.customizable || "未核实",
    bundle_fit: initial?.bundle_fit || "未核实",
    logistics: initial?.logistics || "",
    confidence: initial?.confidence || "",
    rationale: initial?.rationale || "",
    review_status: initial?.review_status || "未分类",
  });

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  return (
    <div>
      <p>
        <strong>{name}</strong>{" "}
        <Badge tone="neutral">{productId}</Badge>
      </p>
      <p className="hub-note">
        引擎标注：manual / rules — 非 AI 自动识别。材料/工艺未核实不得当作已确认。
      </p>
      {raw ? (
        <details className="hub-note">
          <summary>原始导入字段（只读）</summary>
          <pre className="product-list-about">
            {JSON.stringify(raw, null, 2)}
          </pre>
        </details>
      ) : (
        <p className="hub-note">尚无 source_raw；可在素材/导入流程中附加。</p>
      )}

      <div className="hub-form-grid">
        {(
          [
            ["l1", "L1 一级行业"],
            ["l2", "L2 二级类别"],
            ["l3", "L3 细分类目"],
            ["use_case", "产品用途"],
            ["scene", "消费场景"],
            ["audience", "目标客户"],
            ["style", "风格"],
            ["material", "材料（未知留空）"],
            ["craft", "工艺（未知留空）"],
            ["logistics", "物流适配"],
            ["rationale", "分类依据"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="hub-field">
            <span>{label}</span>
            <input
              value={form[key]}
              onChange={(e) => set(key, e.target.value)}
            />
          </label>
        ))}
        <label className="hub-field">
          <span>审核状态</span>
          <select
            value={form.review_status}
            onChange={(e) =>
              set("review_status", e.target.value as ClassificationReviewStatus)
            }
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="hub-field">
          <span>置信度</span>
          <select
            value={form.confidence}
            onChange={(e) =>
              set(
                "confidence",
                e.target.value as "" | "high" | "medium" | "low",
              )
            }
          >
            <option value="">未评</option>
            <option value="high">high</option>
            <option value="medium">medium</option>
            <option value="low">low</option>
          </select>
        </label>
      </div>

      <div className="hub-inline-actions">
        <button
          type="button"
          className="hub-btn hub-btn-sm"
          disabled={pending}
          onClick={() =>
            start(() => {
              const pending_fields: string[] = [];
              if (!form.material) pending_fields.push("材料");
              if (!form.craft) pending_fields.push("工艺");
              updateProductClassificationAction({
                product_id: productId,
                note: "人工分类审核",
                classification: {
                  ...form,
                  personalized: form.personalized as "是" | "否" | "未核实",
                  customizable: form.customizable as "是" | "否" | "未核实",
                  bundle_fit: form.bundle_fit as "是" | "否" | "未核实",
                  confidence: form.confidence as "" | "high" | "medium" | "low",
                  review_status: form.review_status as ClassificationReviewStatus,
                  pending_fields,
                  engine: "manual",
                  engine_version: "portfolio-framework-v0",
                },
              });
              onSaved(`已保存分类：${name}`);
            })
          }
        >
          保存分类（人工）
        </button>
      </div>
    </div>
  );
}
