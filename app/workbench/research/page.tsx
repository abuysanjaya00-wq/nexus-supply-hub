import PageHeader from "../page-header";
import { RESEARCH_TRENDS } from "@/lib/workbench/sample-data";

export default function ResearchPage() {
  return (
    <div className="wb-panel">
      <PageHeader
        title="新品调研"
        lede="跟踪女装跨境趋势信号：需求热度、竞争密度与目标市场，辅助下一波测款。"
      />

      <section className="wb-trend-grid">
        {RESEARCH_TRENDS.map((trend) => (
          <article key={trend.tag} className="wb-trend">
            <div className="wb-trend-top">
              <h2>{trend.tag}</h2>
              <div className="wb-markets">
                {trend.markets.map((m) => (
                  <span key={m}>{m}</span>
                ))}
              </div>
            </div>
            <p>{trend.note}</p>
            <div className="wb-meters">
              <label>
                需求
                <meter min={0} max={100} value={trend.demand} />
                <em>{trend.demand}</em>
              </label>
              <label>
                竞争
                <meter min={0} max={100} value={trend.competition} />
                <em>{trend.competition}</em>
              </label>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
