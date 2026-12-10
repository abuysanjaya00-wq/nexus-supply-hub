import Link from "next/link";
import PageHeader from "../page-header";
import { PRODUCT_ROWS } from "@/lib/workbench/sample-data";

export default function WorkbenchProductsPage() {
  return (
    <div className="wb-panel">
      <PageHeader
        title="商品管理"
        lede="Women's Fashion-Global SKU 状态、库存与渠道铺货一览。可跳转供应链选品中心维护实库。"
        action={
          <Link href="/products" className="wb-primary-btn wb-link-btn">
            打开选品中心
          </Link>
        }
      />

      <section className="wb-block">
        <div className="wb-table-wrap">
          <table className="wb-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>标题</th>
                <th>状态</th>
                <th>库存</th>
                <th>渠道</th>
                <th>售价</th>
              </tr>
            </thead>
            <tbody>
              {PRODUCT_ROWS.map((row) => (
                <tr key={row.sku}>
                  <td className="mono">{row.sku}</td>
                  <td>{row.title}</td>
                  <td>
                    <span className={`wb-status is-${statusKey(row.status)}`}>
                      {row.status}
                    </span>
                  </td>
                  <td>{row.stock}</td>
                  <td>{row.channels.length ? row.channels.join(" · ") : "—"}</td>
                  <td>{row.price}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function statusKey(status: string) {
  if (status === "在售") return "live";
  if (status === "补货中") return "warn";
  return "draft";
}
