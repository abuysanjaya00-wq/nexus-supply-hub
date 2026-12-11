"use client";

import { useMemo, useState, useTransition } from "react";
import {
  clearSupplyProductsAction,
  importSupplyProductsAction,
  rebuildShopTemplatesAction,
} from "@/app/actions/hubActions";
import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, EmptyState, PageHeader } from "@/app/hub/ui";
import {
  SHOP_READY_MIN,
  parseSupplyProductTable,
  parseSupplyProductWorkbook,
  summarizeByL3,
} from "@/lib/hub/supply-product-list";
import type { EtsyShopTemplate, SupplyListProduct } from "@/lib/hub/types";
import { getEtsyChildren } from "@/lib/etsy/catalog";

const FILE_ACCEPT =
  ".xlsx,.xls,.csv,.tsv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/plain";

function pathLabel(pathZh: string[], pathEn: string[]) {
  if (pathZh.filter(Boolean).length) return pathZh.join(" › ");
  return pathEn.join(" › ") || "未归类";
}

export default function ProductListPage() {
  const state = useHubState();
  const [pending, startTransition] = useTransition();
  const [shopLabel, setShopLabel] = useState("");
  const [paste, setPaste] = useState("");
  const [message, setMessage] = useState("");
  const [l1, setL1] = useState<number | null>(null);
  const [l2, setL2] = useState<number | null>(null);
  const [l3, setL3] = useState<number | null>(null);
  const [craft, setCraft] = useState<string>("all");
  const [q, setQ] = useState("");
  const [uncatOnly, setUncatOnly] = useState(false);
  const [activeShopId, setActiveShopId] = useState<string | null>(null);

  const products = state.supply_products ?? [];
  const templates = state.shop_templates ?? [];

  const l3Summary = useMemo(() => summarizeByL3(products), [products]);

  const crafts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      map.set(p.craft, (map.get(p.craft) || 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [products]);

  const l1Options = useMemo(() => getEtsyChildren(null), []);
  const l2Options = useMemo(
    () => (l1 == null ? [] : getEtsyChildren(l1)),
    [l1],
  );
  const l3Options = useMemo(
    () => (l2 == null ? [] : getEtsyChildren(l2).filter((n) => n.level === 3 || n.level >= 3)),
    [l2],
  );

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return products.filter((p) => {
      if (uncatOnly && p.etsy_l3_id) return false;
      if (l1 != null && p.etsy_l1_id !== l1) return false;
      if (l2 != null && p.etsy_l2_id !== l2) return false;
      if (l3 != null && p.etsy_l3_id !== l3) return false;
      if (craft !== "all" && p.craft !== craft) return false;
      if (!query) return true;
      const blob = `${p.title} ${p.tags} ${p.source_category} ${p.offer_id}`.toLowerCase();
      return blob.includes(query);
    });
  }, [products, l1, l2, l3, craft, q, uncatOnly]);

  const readyShops = templates.filter((t) => t.ready);
  const activeShop: EtsyShopTemplate | null =
    templates.find((t) => t.id === activeShopId) ||
    readyShops[0] ||
    templates[0] ||
    null;

  function persist(rows: SupplyListProduct[], label: string) {
    startTransition(() => {
      const res = importSupplyProductsAction({
        products: rows,
        mode: "append",
        shop_label: label,
      });
      if (!res.ok) {
        setMessage(res.error);
        return;
      }
      setMessage(
        `已导入 ${res.saved} 条（提交 ${res.total}）。已按 Etsy 三级类目归类，并按工艺生成店铺模板。`,
      );
    });
  }

  async function onFile(file: File | null) {
    if (!file) return;
    const label = shopLabel.trim() || file.name.replace(/\.[^.]+$/, "");
    try {
      const lower = file.name.toLowerCase();
      let rows: SupplyListProduct[] = [];
      if (/\.(xlsx|xls)$/.test(lower)) {
        const buf = await file.arrayBuffer();
        rows = parseSupplyProductWorkbook(buf, {
          shop_label: label,
          filename: file.name,
        });
      } else {
        const text = await file.text();
        rows = parseSupplyProductTable(text, { shop_label: label });
      }
      if (!rows.length) {
        setMessage("未能解析到产品行。请确认表头含：商品标题、宝贝链接、类目、标签等。");
        return;
      }
      persist(rows, label);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "文件解析失败");
    }
  }

  function onPaste() {
    const label = shopLabel.trim() || "粘贴导入";
    try {
      const rows = parseSupplyProductTable(paste, { shop_label: label });
      if (!rows.length) {
        setMessage("粘贴内容无法识别为表格。请包含表头行。");
        return;
      }
      persist(rows, label);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "解析失败");
    }
  }

  return (
    <div className="hub-panel product-list-page">
      <PageHeader
        title="产品列表"
        lede="导入供应链店铺导出的全量产品（序号/标题/宝贝ID/链接/图片/价格/代发价/销量等），自动归入 Etsy 三级类目；同工艺且数量达标的细分类目会生成开店与上架模板。"
      />

      <section className="hub-block">
        <h2 className="hub-block-title">导入店铺产品</h2>
        <div className="hub-form-grid">
          <label className="hub-field">
            <span>店铺备注名</span>
            <input
              value={shopLabel}
              onChange={(e) => setShopLabel(e.target.value)}
              placeholder="例如：义乌亚克力厂 A 店"
            />
          </label>
          <label className="hub-field">
            <span>上传 Excel / CSV</span>
            <input
              type="file"
              accept={FILE_ACCEPT}
              onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>
        <label className="hub-field" style={{ marginTop: "0.75rem" }}>
          <span>或粘贴表格（含表头）</span>
          <textarea
            rows={5}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder={
              "序号,商品标题,宝贝ID,宝贝链接,图片地址,价格,代发价,销量,评论数,月成交笔数,月代销,发货时间,上架时间,类目,标签"
            }
          />
        </label>
        <div className="hub-inline-actions">
          <button
            type="button"
            className="hub-btn hub-btn-sm"
            disabled={pending || !paste.trim()}
            onClick={onPaste}
          >
            解析粘贴并入库
          </button>
          <button
            type="button"
            className="hub-btn hub-btn-sm"
            disabled={pending || products.length === 0}
            onClick={() =>
              startTransition(() => {
                const res = rebuildShopTemplatesAction();
                setMessage(`已重建 ${res.count} 个店铺模板`);
              })
            }
          >
            重建店铺模板
          </button>
          <button
            type="button"
            className="hub-btn hub-btn-sm"
            disabled={pending || products.length === 0}
            onClick={() => {
              if (!window.confirm("确认清空全部产品列表与店铺模板？")) return;
              startTransition(() => {
                clearSupplyProductsAction();
                setMessage("已清空产品列表");
                setL1(null);
                setL2(null);
                setL3(null);
              });
            }}
          >
            清空列表
          </button>
        </div>
        {message ? <p className="hub-note">{message}</p> : null}
        <p className="hub-note">
          当前库存 {products.length} 款 · 店铺模板 {templates.length} 个 · 其中适合开店{" "}
          {readyShops.length} 个（同三级类目同工艺 ≥ {SHOP_READY_MIN} 款）
        </p>
      </section>

      <div className="product-list-layout">
        <aside className="hub-block product-list-filters">
          <h2 className="hub-block-title">Etsy 类目筛选</h2>
          <label className="hub-field">
            <span>一级</span>
            <select
              value={l1 ?? ""}
              onChange={(e) => {
                const v = e.target.value ? Number(e.target.value) : null;
                setL1(v);
                setL2(null);
                setL3(null);
                setUncatOnly(false);
              }}
            >
              <option value="">全部</option>
              {l1Options.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name_zh?.replace(/^待核实[：:]/, "") || n.name_en}
                </option>
              ))}
            </select>
          </label>
          <label className="hub-field">
            <span>二级</span>
            <select
              value={l2 ?? ""}
              disabled={l1 == null}
              onChange={(e) => {
                const v = e.target.value ? Number(e.target.value) : null;
                setL2(v);
                setL3(null);
              }}
            >
              <option value="">全部</option>
              {l2Options.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name_zh?.replace(/^待核实[：:]/, "") || n.name_en}
                </option>
              ))}
            </select>
          </label>
          <label className="hub-field">
            <span>三级</span>
            <select
              value={l3 ?? ""}
              disabled={l2 == null}
              onChange={(e) => {
                const v = e.target.value ? Number(e.target.value) : null;
                setL3(v);
              }}
            >
              <option value="">全部</option>
              {l3Options.map((n) => {
                const count =
                  l3Summary.find((s) => s.etsy_l3_id === n.id)?.count ?? 0;
                return (
                  <option key={n.id} value={n.id}>
                    {(n.name_zh?.replace(/^待核实[：:]/, "") || n.name_en) +
                      (count ? ` (${count})` : "")}
                  </option>
                );
              })}
            </select>
          </label>
          <label className="hub-field">
            <span>工艺</span>
            <select value={craft} onChange={(e) => setCraft(e.target.value)}>
              <option value="all">全部工艺</option>
              {crafts.map(([name, count]) => (
                <option key={name} value={name}>
                  {name} ({count})
                </option>
              ))}
            </select>
          </label>
          <label className="hub-field">
            <span>关键词</span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="标题 / 标签 / 类目"
            />
          </label>
          <label className="hub-check-list">
            <label>
              <input
                type="checkbox"
                checked={uncatOnly}
                onChange={(e) => {
                  setUncatOnly(e.target.checked);
                  if (e.target.checked) {
                    setL1(null);
                    setL2(null);
                    setL3(null);
                  }
                }}
              />{" "}
              仅看未归入三级类目
            </label>
          </label>

          <h3 className="hub-subtitle">库存最多的三级类目</h3>
          {l3Summary.length === 0 ? (
            <EmptyState>导入后这里会列出各三级类目数量。</EmptyState>
          ) : (
            <ul className="hub-list">
              {l3Summary.slice(0, 12).map((s) => (
                <li key={s.etsy_l3_id} className="hub-list-item">
                  <button
                    type="button"
                    className="product-list-l3-btn"
                    onClick={() => {
                      setUncatOnly(false);
                      const sample = products.find(
                        (p) => p.etsy_l3_id === s.etsy_l3_id,
                      );
                      setL1(sample?.etsy_l1_id ?? null);
                      setL2(sample?.etsy_l2_id ?? null);
                      setL3(s.etsy_l3_id);
                    }}
                  >
                    <strong>{pathLabel(s.path_zh, s.path_en)}</strong>
                    <span>
                      {s.count} 款
                      {s.ready ? " · 可开店" : ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className="hub-block">
          <div className="hub-row-between">
            <h2 className="hub-block-title">产品明细</h2>
            <span className="hub-meta">显示 {filtered.length} / {products.length}</span>
          </div>
          {filtered.length === 0 ? (
            <EmptyState>
              暂无产品。请上传供应链店铺导出表（含商品标题、宝贝链接、类目、标签等列）。
            </EmptyState>
          ) : (
            <div className="hub-table-wrap">
              <table className="hub-table">
                <thead>
                  <tr>
                    <th>图</th>
                    <th>标题</th>
                    <th>Etsy 三级类目</th>
                    <th>工艺</th>
                    <th>代发价</th>
                    <th>销量</th>
                    <th>置信</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.slice(0, 200).map((p) => (
                    <tr key={p.id}>
                      <td>
                        {p.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.image_url}
                            alt=""
                            className="product-list-thumb"
                            loading="lazy"
                          />
                        ) : (
                          <span className="hub-muted">—</span>
                        )}
                      </td>
                      <td>
                        <div className="product-list-title">
                          {p.offer_url ? (
                            <a href={p.offer_url} target="_blank" rel="noreferrer">
                              {p.title}
                            </a>
                          ) : (
                            p.title
                          )}
                        </div>
                        <div className="hub-meta">
                          {p.shop_label}
                          {p.source_category ? ` · ${p.source_category}` : ""}
                        </div>
                      </td>
                      <td>
                        {p.etsy_l3_id
                          ? pathLabel(p.etsy_path_zh, p.etsy_path_en)
                          : "未归类"}
                      </td>
                      <td>{p.craft}</td>
                      <td>{p.dropship_price || p.price || "—"}</td>
                      <td>{p.sales || p.monthly_orders || "—"}</td>
                      <td>
                        <Badge
                          tone={
                            p.confidence === "high"
                              ? "ok"
                              : p.confidence === "medium"
                                ? "accent"
                                : "warn"
                          }
                        >
                          {p.confidence === "high"
                            ? "高"
                            : p.confidence === "medium"
                              ? "中"
                              : "低"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {filtered.length > 200 ? (
            <p className="hub-note">仅展示前 200 条，请用左侧筛选缩小范围。</p>
          ) : null}
        </section>
      </div>

      <section className="hub-block">
        <h2 className="hub-block-title">Etsy 店铺模板</h2>
        <p className="hub-page-lede" style={{ marginTop: 0 }}>
          按「三级类目 + 工艺」分桶；达到 {SHOP_READY_MIN}{" "}
          款的桶标记为适合开店，并生成店铺介绍与上架产品模板。
        </p>
        {templates.length === 0 ? (
          <EmptyState>导入并成功归类后，这里会自动生成店铺模板。</EmptyState>
        ) : (
          <div className="product-list-shop-grid">
            <div className="product-list-shop-nav">
              {templates.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`product-list-shop-chip${activeShop?.id === t.id ? " is-active" : ""}`}
                  onClick={() => setActiveShopId(t.id)}
                >
                  <span>{t.shop_name}</span>
                  <Badge tone={t.ready ? "ok" : "warn"}>
                    {t.ready ? `可开店 · ${t.product_count}` : `差 ${SHOP_READY_MIN - t.product_count}`}
                  </Badge>
                </button>
              ))}
            </div>

            {activeShop ? (
              <div className="product-list-shop-detail">
                <div className="hub-row-between">
                  <div>
                    <h3 className="hub-subtitle" style={{ fontSize: "1.05rem" }}>
                      {activeShop.shop_name}
                    </h3>
                    <p className="hub-meta">{activeShop.shop_tagline}</p>
                    <p className="hub-meta">
                      {pathLabel(activeShop.etsy_path_zh, activeShop.etsy_path_en)} ·{" "}
                      {activeShop.craft}
                    </p>
                  </div>
                  <Badge tone={activeShop.ready ? "ok" : "warn"}>
                    {activeShop.ready ? "适合开店" : "需补货"}
                  </Badge>
                </div>
                <p className="hub-note">{activeShop.reason}</p>
                <pre className="product-list-about">{activeShop.about}</pre>

                <h3 className="hub-subtitle">上架产品模板（{activeShop.listing_templates.length}）</h3>
                <div className="product-list-listing-grid">
                  {activeShop.listing_templates.slice(0, 12).map((listing) => (
                    <article key={listing.product_id} className="product-list-listing">
                      {listing.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={listing.image_url}
                          alt=""
                          className="product-list-listing-img"
                          loading="lazy"
                        />
                      ) : (
                        <div className="product-list-listing-img is-empty">无图</div>
                      )}
                      <div className="product-list-listing-body">
                        <h4>{listing.title}</h4>
                        <p className="hub-meta">{listing.category_path}</p>
                        <p className="product-list-listing-desc">
                          {listing.description.split("\n").slice(0, 4).join(" ")}
                        </p>
                        <div className="product-list-tags">
                          {listing.tags.slice(0, 8).map((tag) => (
                            <span key={tag}>{tag}</span>
                          ))}
                        </div>
                        <div className="hub-inline-actions">
                          <button
                            type="button"
                            className="hub-btn hub-btn-sm"
                            onClick={() => {
                              void navigator.clipboard.writeText(
                                [
                                  listing.title,
                                  "",
                                  listing.description,
                                  "",
                                  `Tags: ${listing.tags.join(", ")}`,
                                  `Materials: ${listing.materials.join(", ")}`,
                                  listing.price_note
                                    ? `Price note: ${listing.price_note}`
                                    : "",
                                ]
                                  .filter(Boolean)
                                  .join("\n"),
                              );
                              setMessage("已复制该上架模板到剪贴板");
                            }}
                          >
                            复制上架文案
                          </button>
                          {listing.offer_url ? (
                            <a
                              className="hub-btn hub-btn-sm"
                              href={listing.offer_url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              货源链接
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
