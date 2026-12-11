"use client";

import { useState, useTransition } from "react";
import { upsertPortfolioStoreAction } from "@/app/actions/portfolioActions";
import { useHubState } from "@/app/hub/use-hub-state";
import { Badge, EmptyState } from "@/app/hub/ui";
import {
  DEFAULT_TARGET_LISTINGS,
  storeAssignedCount,
  storeGap,
} from "@/lib/hub/portfolio";
import { newId } from "@/lib/hub/ids";
import { PortfolioShell } from "../portfolio-shell";

export default function PortfolioStoresPage() {
  const state = useHubState();
  const [pending, start] = useTransition();
  const [nameEn, setNameEn] = useState("");
  const [nameZh, setNameZh] = useState("");
  const [marketLabel, setMarketLabel] = useState("");
  const [target, setTarget] = useState(DEFAULT_TARGET_LISTINGS);
  const [sectionsText, setSectionsText] = useState(
    "Wooden House Signs\nFamily Name Signs\nCustom Wall Signs",
  );
  const [message, setMessage] = useState("");
  const stores = state.portfolio_stores ?? [];

  return (
    <PortfolioShell
      title="店铺规划"
      lede="每家店铺独立 Store_ID 与经营档案。目标 Listing 默认 100，可人工修改。名称/Logo/Banner 仅人工编辑；生成服务未连接。"
    >
      <section className="hub-block">
        <h2 className="hub-block-title">新建候选店铺</h2>
        <div className="hub-form-grid">
          <label className="hub-field">
            <span>英文店铺名称</span>
            <input value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
          </label>
          <label className="hub-field">
            <span>中文内部名称</span>
            <input value={nameZh} onChange={(e) => setNameZh(e.target.value)} />
          </label>
          <label className="hub-field">
            <span>细分市场标签</span>
            <input
              value={marketLabel}
              onChange={(e) => setMarketLabel(e.target.value)}
            />
          </label>
          <label className="hub-field">
            <span>目标 Listing 数</span>
            <input
              type="number"
              min={1}
              value={target}
              onChange={(e) => setTarget(Number(e.target.value) || 100)}
            />
          </label>
        </div>
        <label className="hub-field">
          <span>Section（每行一个，≤ Etsy 平台限制，上线前复核）</span>
          <textarea
            rows={4}
            value={sectionsText}
            onChange={(e) => setSectionsText(e.target.value)}
          />
        </label>
        <div className="hub-inline-actions">
          <button
            type="button"
            className="hub-btn hub-btn-sm"
            disabled={pending || !nameEn.trim()}
            onClick={() =>
              start(() => {
                const sections = sectionsText
                  .split(/\n/)
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .map((name) => ({
                    section_id: newId("sec"),
                    name,
                    notes: "",
                  }));
                const res = upsertPortfolioStoreAction({
                  name_en: nameEn,
                  name_zh: nameZh,
                  market_label: marketLabel,
                  target_listings: target,
                  sections,
                  status: "候选",
                  logo_note: "未上传 · 生成服务未连接",
                  banner_note: "未上传 · 生成服务未连接",
                });
                setMessage(`已创建店铺 ${res.store_id}`);
                setNameEn("");
              })
            }
          >
            创建店铺
          </button>
        </div>
        {message ? <p className="hub-note">{message}</p> : null}
      </section>

      <section className="hub-block">
        <h2 className="hub-block-title">店铺档案</h2>
        {stores.length === 0 ? (
          <EmptyState>暂无店铺。</EmptyState>
        ) : (
          <div className="hub-card-grid">
            {stores.map((store) => {
              const assigned = storeAssignedCount(
                state.products,
                store.store_id,
              );
              const gap = storeGap(store, assigned);
              return (
                <article key={store.store_id} className="hub-partner-card">
                  <div className="hub-row-between">
                    <strong>{store.name_en}</strong>
                    <Badge tone="accent">{store.status}</Badge>
                  </div>
                  <p className="hub-meta">{store.name_zh}</p>
                  <p className="hub-meta">
                    市场：{store.market_label || "—"} · 目标{" "}
                    {store.target_listings} · 已分配 {assigned} · 缺口 {gap}
                  </p>
                  <p className="hub-note">
                    Sections：{store.sections.map((s) => s.name).join(" · ") || "—"}
                  </p>
                  <p className="hub-note">
                    Logo：{store.logo_note} · Banner：{store.banner_note}
                  </p>
                  <button
                    type="button"
                    className="hub-btn hub-btn-sm"
                    disabled={pending}
                    onClick={() =>
                      start(() => {
                        upsertPortfolioStoreAction({
                          ...store,
                          status: "已暂停",
                          name_en: store.name_en,
                        });
                        setMessage(`已暂停 ${store.name_en}`);
                      })
                    }
                  >
                    暂停规划
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </PortfolioShell>
  );
}
