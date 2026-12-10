import PageHeader from "../page-header";
import { DESIGN_BOARDS } from "@/lib/workbench/sample-data";

export default function DesignPage() {
  return (
    <div className="wb-panel">
      <PageHeader
        title="设计款式"
        lede="季节主题板：色盘、面料与剪裁方向，服务选品与主图统一视觉。"
      />

      <section className="wb-board-grid">
        {DESIGN_BOARDS.map((board) => (
          <article key={board.name} className="wb-board">
            <div className="wb-board-swatches" aria-hidden>
              {board.palette.map((color) => (
                <span key={color} style={{ background: color }} />
              ))}
            </div>
            <div className="wb-board-body">
              <p className="wb-board-season">{board.season}</p>
              <h2>{board.name}</h2>
              <p>{board.notes}</p>
              <ul>
                {board.fabrics.map((fabric) => (
                  <li key={fabric}>{fabric}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
