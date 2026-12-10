import PageHeader from "../page-header";
import { COMPETITORS } from "@/lib/workbench/sample-data";

export default function CompetitorsPage() {
  return (
    <div className="wb-panel">
      <PageHeader
        title="竞品分析"
        lede="对标女装出海品牌的价格带、投放强度与可切入缺口，修正自家选品与主图策略。"
      />

      <section className="wb-block">
        <div className="wb-table-wrap">
          <table className="wb-table">
            <thead>
              <tr>
                <th>品牌</th>
                <th>主攻品类</th>
                <th>价格带</th>
                <th>广告强度</th>
                <th>评分</th>
                <th>可切入缺口</th>
              </tr>
            </thead>
            <tbody>
              {COMPETITORS.map((row) => (
                <tr key={row.brand}>
                  <td className="font-semibold">{row.brand}</td>
                  <td>{row.focus}</td>
                  <td>{row.price}</td>
                  <td>{row.ads}</td>
                  <td>{row.review}</td>
                  <td>{row.gap}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
