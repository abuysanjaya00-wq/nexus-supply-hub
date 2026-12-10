import PageHeader from "../page-header";
import { SELECTION_MATRIX } from "@/lib/workbench/sample-data";

export default function SelectionPage() {
  return (
    <div className="wb-panel">
      <PageHeader
        title="选品分析"
        lede="按需求、毛利、供应稳定与风险综合打分，给出上架优先级建议。"
      />

      <section className="wb-block">
        <div className="wb-table-wrap">
          <table className="wb-table">
            <thead>
              <tr>
                <th>候选款</th>
                <th>综合分</th>
                <th>需求</th>
                <th>毛利</th>
                <th>供应</th>
                <th>风险</th>
                <th>建议</th>
              </tr>
            </thead>
            <tbody>
              {SELECTION_MATRIX.map((row) => (
                <tr key={row.name}>
                  <td>{row.name}</td>
                  <td>
                    <span className="wb-score">{row.score}</span>
                  </td>
                  <td>{row.demand}</td>
                  <td>{row.margin}</td>
                  <td>{row.supply}</td>
                  <td>{row.risk}</td>
                  <td>
                    <span className="wb-verdict">{row.verdict}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
