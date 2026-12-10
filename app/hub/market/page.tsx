"use client";

import { useHubState } from "@/app/hub/use-hub-state";
import { PageHeader, Badge } from "../ui";

const CATEGORY_NOTES = [
  {
    category: "Wedding",
    signal: "婚礼定制木制品与欢迎立牌需求稳定，英文个性化是转化关键。",
  },
  {
    category: "Home Decor",
    signal: "北欧墙饰与节日系列适合 Etsy 季节性铺货。",
  },
  {
    category: "Pet Memorial",
    signal: "情绪价值高，合规文案与包装体验决定复购。",
  },
  {
    category: "Jewelry",
    signal: "姓名项链竞争激烈，需掉色测试与清晰交期承诺。",
  },
];

export default function MarketPage() {
  const state = useHubState();
  const byCategory = CATEGORY_NOTES.map((row) => ({
    ...row,
    products: state.products.filter((p) => p.category === row.category).length,
    searches: state.searches.filter((s) => s.category === row.category).length,
  }));

  return (
    <div className="hub-panel">
      <PageHeader
        title="02 市场与类目研究"
        lede="沉淀类目信号与人工检索记录，为后续拆解工艺和 1688 开发提供依据。"
      />

      <section className="hub-grid-2">
        {byCategory.map((row) => (
          <article key={row.category} className="hub-block">
            <div className="hub-row-between">
              <h2 className="hub-block-title">{row.category}</h2>
              <Badge tone="accent">{row.products} 个内部产品</Badge>
            </div>
            <p className="hub-muted">{row.signal}</p>
            <p className="hub-meta">相关搜索记录 {row.searches}</p>
          </article>
        ))}
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">最近类目搜索</h2>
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
                  <td>{row.keyword}</td>
                  <td>{row.category}</td>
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
      </section>
    </div>
  );
}
