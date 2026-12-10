"use client";

import Link from "next/link";
import { compareInquiries } from "@/lib/hub/inquiry";
import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, EmptyState, PageHeader } from "../ui";

export default function QuotesPage() {
  const state = useHubState();
  const quoted = compareInquiries(
    state.inquiries.filter(
      (i) =>
        i.extracted.quote_cny !== null ||
        i.status === "已回复" ||
        i.status === "已入库",
    ),
  );

  return (
    <div className="hub-panel">
      <PageHeader
        title="报价管理"
        lede="汇总询盘回复中的报价、MOQ、交期，横向比较供应商。数据来自 AI 批量询盘模块。"
        action={
          <Link href="/hub/inquiries" className="hub-btn hub-link-btn">
            询盘与回复
          </Link>
        }
      />
      {quoted.length === 0 ? (
        <EmptyState>
          尚无报价提取结果。请在「AI批量询盘」中粘贴供应商回复。
        </EmptyState>
      ) : (
        <section className="hub-block">
          <div className="hub-table-wrap">
            <table className="hub-table">
              <thead>
                <tr>
                  <th>询盘</th>
                  <th>产品</th>
                  <th>供应商</th>
                  <th>报价 CNY</th>
                  <th>MOQ</th>
                  <th>交期</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {quoted.map((row) => {
                  const product = state.products.find(
                    (p) => p.id === row.product_id,
                  );
                  const supplier = state.suppliers.find(
                    (s) => s.id === row.supplier_id,
                  );
                  return (
                    <tr key={row.id}>
                      <td className="mono">{row.id}</td>
                      <td>{product?.name_cn ?? row.product_id}</td>
                      <td>{supplier?.name ?? row.supplier_id}</td>
                      <td>
                        {row.extracted.quote_cny !== null
                          ? row.extracted.quote_cny
                          : "—"}
                      </td>
                      <td>{row.extracted.moq ?? "—"}</td>
                      <td>
                        {row.extracted.lead_days !== null
                          ? `${row.extracted.lead_days} 天`
                          : "—"}
                      </td>
                      <td>
                        <Badge>{row.status}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
