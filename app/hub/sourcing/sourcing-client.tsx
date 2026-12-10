"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useHubState } from "@/app/hub/use-hub-state";
import type { ProductCategoryTag } from "@/lib/hub/types";
import { Badge, EmptyState, PageHeader, PRODUCT_CATEGORIES } from "../ui";
import BookmarkForm from "./bookmark-form";

export default function SourcingClient() {
  const searchParams = useSearchParams();
  const state = useHubState();
  const selected =
    PRODUCT_CATEGORIES.find((c) => c === searchParams.get("category")) ?? null;

  const suppliers = selected
    ? state.suppliers.filter((s) => s.categories.includes(selected))
    : state.suppliers;

  return (
    <div className="hub-panel">
      <PageHeader
        title="04 1688供应链开发"
        lede="人工检索书签 + 按类目筛选供应商。系统只记录线索，从不自动访问 1688。"
      />

      <div className="hub-grid-2">
        <BookmarkForm />

        <section className="hub-block">
          <h2 className="hub-block-title">搜索书签</h2>
          {state.searches.length === 0 ? (
            <EmptyState>暂无检索记录，请先添加关键词书签。</EmptyState>
          ) : (
            <div className="hub-table-wrap">
              <table className="hub-table">
                <thead>
                  <tr>
                    <th>关键词</th>
                    <th>类目</th>
                    <th>备注</th>
                    <th>时间</th>
                  </tr>
                </thead>
                <tbody>
                  {state.searches.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <Link
                          href={`/hub/sourcing?category=${encodeURIComponent(row.category)}`}
                         
                        >
                          {row.keyword}
                        </Link>
                      </td>
                      <td>
                        <Badge tone="accent">{row.category}</Badge>
                      </td>
                      <td>{row.notes}</td>
                      <td>
                        {new Date(row.created_at).toLocaleString("zh-CN", {
                          timeZone: "Asia/Shanghai",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section className="hub-block">
        <div className="hub-row-between">
          <h2 className="hub-block-title">
            供应商筛选
            {selected ? ` · ${selected}` : " · 全部"}
          </h2>
          <div className="hub-chip-list">
            <Link href="/hub/sourcing">
              <Badge tone={!selected ? "accent" : "neutral"}>全部</Badge>
            </Link>
            {PRODUCT_CATEGORIES.map((category: ProductCategoryTag) => (
              <Link
                key={category}
                href={`/hub/sourcing?category=${encodeURIComponent(category)}`}
              >
                <Badge tone={selected === category ? "accent" : "neutral"}>
                  {category}
                </Badge>
              </Link>
            ))}
          </div>
        </div>

        {suppliers.length === 0 ? (
          <EmptyState>该类目暂无供应商，可前往供应商资料库建档。</EmptyState>
        ) : (
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>名称</th>
                  <th>地区</th>
                  <th>类目</th>
                  <th>工艺</th>
                  <th>MOQ</th>
                  <th>交期</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.name}</strong>
                      <div className="hub-meta">{s.contact || "—"}</div>
                    </td>
                    <td>{s.region || "—"}</td>
                    <td>{s.categories.join(" · ")}</td>
                    <td>{s.crafts.join(" · ") || "—"}</td>
                    <td>{s.moq_typical}</td>
                    <td>{s.lead_days_typical} 天</td>
                    <td>
                      <Badge tone={s.verified ? "ok" : "warn"}>
                        {s.verified ? "已核实" : "待核实"}
                      </Badge>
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
