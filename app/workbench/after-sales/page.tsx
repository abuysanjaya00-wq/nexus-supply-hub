import PageHeader from "../page-header";
import { AFTER_SALES } from "@/lib/workbench/sample-data";

export default function AfterSalesPage() {
  return (
    <div className="wb-panel">
      <PageHeader
        title="售后管理"
        lede="跟进尺码、色差、物流与质检工单，优先处理高优先级客诉并沉淀话术。"
      />

      <section className="wb-block">
        <div className="wb-table-wrap">
          <table className="wb-table">
            <thead>
              <tr>
                <th>工单</th>
                <th>订单</th>
                <th>问题</th>
                <th>SKU</th>
                <th>优先级</th>
                <th>状态</th>
                <th>开启日</th>
              </tr>
            </thead>
            <tbody>
              {AFTER_SALES.map((row) => (
                <tr key={row.id}>
                  <td className="mono">{row.id}</td>
                  <td className="mono">{row.order}</td>
                  <td>{row.issue}</td>
                  <td className="mono">{row.sku}</td>
                  <td>
                    <span className={`wb-priority is-${priorityKey(row.priority)}`}>
                      {row.priority}
                    </span>
                  </td>
                  <td>{row.status}</td>
                  <td>{row.opened}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function priorityKey(priority: string) {
  if (priority === "高") return "high";
  if (priority === "中") return "mid";
  return "low";
}
