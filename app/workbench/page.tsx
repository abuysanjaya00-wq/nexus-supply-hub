import PageHeader from "./page-header";
import {
  CHANNEL_SPLIT,
  SALES_KPIS,
  SALES_SERIES,
  TOP_SKUS,
} from "@/lib/workbench/sample-data";

export default function SalesOverviewPage() {
  const maxGmv = Math.max(...SALES_SERIES.map((d) => d.gmv));

  return (
    <div className="wb-panel">
      <PageHeader
        title="销售汇总"
        lede="Women's Fashion-Global 近六周跨境女装表现：GMV、订单、渠道结构与头部 SKU。"
      />

      <section className="wb-kpi-grid">
        {SALES_KPIS.map((kpi) => (
          <article key={kpi.label} className="wb-kpi">
            <p className="wb-kpi-label">{kpi.label}</p>
            <p className="wb-kpi-value">{kpi.value}</p>
            <p className={`wb-kpi-delta is-${kpi.tone}`}>{kpi.delta}</p>
          </article>
        ))}
      </section>

      <div className="wb-split">
        <section className="wb-block">
          <h2 className="wb-block-title">周度 GMV 走势</h2>
          <div className="wb-bars" role="img" aria-label="周度 GMV 柱状图">
            {SALES_SERIES.map((point) => (
              <div key={point.week} className="wb-bar-col">
                <div
                  className="wb-bar"
                  style={{ height: `${(point.gmv / maxGmv) * 100}%` }}
                  title={`$${point.gmv}K · ${point.orders} 单`}
                />
                <span>{point.week}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="wb-block">
          <h2 className="wb-block-title">渠道占比</h2>
          <ul className="wb-channel-list">
            {CHANNEL_SPLIT.map((row) => (
              <li key={row.channel}>
                <div className="wb-channel-meta">
                  <span>{row.channel}</span>
                  <strong>{row.share}%</strong>
                </div>
                <div className="wb-channel-track">
                  <span
                    style={{
                      width: `${row.share}%`,
                      background: row.color,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="wb-block">
        <h2 className="wb-block-title">头部 SKU</h2>
        <div className="wb-table-wrap">
          <table className="wb-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>款式</th>
                <th>销量</th>
                <th>GMV</th>
                <th>毛利率</th>
              </tr>
            </thead>
            <tbody>
              {TOP_SKUS.map((row) => (
                <tr key={row.sku}>
                  <td className="mono">{row.sku}</td>
                  <td>{row.name}</td>
                  <td>{row.units}</td>
                  <td>{row.gmv}</td>
                  <td>{row.margin}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
