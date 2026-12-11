"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { upsertPortfolioStoreAction } from "@/app/actions/portfolioActions";
import { useHubState } from "@/app/hub/use-hub-state";
import { EmptyState } from "@/app/hub/ui";
import { PortfolioShell } from "../portfolio-shell";

export default function PortfolioBrandPage() {
  const state = useHubState();
  const [pending, start] = useTransition();
  const stores = state.portfolio_stores ?? [];
  const [storeId, setStoreId] = useState(stores[0]?.store_id || "");
  const store = useMemo(
    () => stores.find((s) => s.store_id === storeId) || stores[0] || null,
    [stores, storeId],
  );
  const [about, setAbout] = useState("");
  const [story, setStory] = useState("");
  const [color, setColor] = useState("#2F4F4F");
  const [font, setFont] = useState("serif");
  const [logoNote, setLogoNote] = useState("");
  const [bannerNote, setBannerNote] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!store) return;
    setAbout(store.about_en);
    setStory(store.brand_story);
    setColor(store.brand_color || "#2F4F4F");
    setFont(store.font_style || "serif");
    setLogoNote(store.logo_note);
    setBannerNote(store.banner_note);
  }, [store?.store_id]);

  return (
    <PortfolioShell
      title="品牌视觉工作室"
      lede="每店独立管理 Logo / Banner / 品牌色 / 字体 / 英文介绍。生成服务未连接时仅支持人工上传备注与预览占位，不伪造生成结果。"
    >
      <div className="hub-warn-banner" role="status">
        <strong>生成服务未连接</strong>
        <p>无 Logo/Banner AI 生成服务。请本地设计后登记文件名备注；二进制文件待对象存储接入。</p>
      </div>

      {stores.length === 0 ? (
        <EmptyState>请先在「店铺规划」创建店铺。</EmptyState>
      ) : (
        <>
          <label className="hub-field">
            <span>店铺</span>
            <select
              value={store?.store_id || ""}
              onChange={(e) => setStoreId(e.target.value)}
            >
              {stores.map((s) => (
                <option key={s.store_id} value={s.store_id}>
                  {s.name_en}
                </option>
              ))}
            </select>
          </label>

          {store ? (
            <div className="portfolio-split">
              <section className="hub-block">
                <h2 className="hub-block-title">品牌资料</h2>
                <div className="hub-form-grid">
                  <label className="hub-field">
                    <span>品牌色</span>
                    <input
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                    />
                  </label>
                  <label className="hub-field">
                    <span>字体风格</span>
                    <input
                      value={font}
                      onChange={(e) => setFont(e.target.value)}
                    />
                  </label>
                  <label className="hub-field">
                    <span>Logo 备注 / 文件名</span>
                    <input
                      value={logoNote}
                      onChange={(e) => setLogoNote(e.target.value)}
                    />
                  </label>
                  <label className="hub-field">
                    <span>Banner 备注 / 文件名</span>
                    <input
                      value={bannerNote}
                      onChange={(e) => setBannerNote(e.target.value)}
                    />
                  </label>
                </div>
                <label className="hub-field">
                  <span>英文店铺简介</span>
                  <textarea
                    rows={4}
                    value={about}
                    onChange={(e) => setAbout(e.target.value)}
                  />
                </label>
                <label className="hub-field">
                  <span>品牌故事</span>
                  <textarea
                    rows={4}
                    value={story}
                    onChange={(e) => setStory(e.target.value)}
                  />
                </label>
                <label className="hub-field">
                  <span>本地 Logo / Banner（仅记录文件名）</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setLogoNote(`本地待上传：${f.name}`);
                    }}
                  />
                </label>
                <div className="hub-inline-actions">
                  <button
                    type="button"
                    className="hub-btn hub-btn-sm"
                    disabled={pending}
                    onClick={() =>
                      start(() => {
                        upsertPortfolioStoreAction({
                          ...store,
                          name_en: store.name_en,
                          about_en: about,
                          brand_story: story,
                          brand_color: color,
                          font_style: font,
                          logo_note: logoNote || "未上传 · 生成服务未连接",
                          banner_note: bannerNote || "未上传 · 生成服务未连接",
                        });
                        setMessage("品牌资料已保存（元数据）");
                      })
                    }
                  >
                    保存品牌资料
                  </button>
                </div>
                {message ? <p className="hub-note">{message}</p> : null}
              </section>

              <section className="hub-block">
                <h2 className="hub-block-title">预览占位</h2>
                <div
                  className="portfolio-brand-preview"
                  style={{ borderColor: color }}
                >
                  <div
                    className="portfolio-brand-banner"
                    style={{ background: color }}
                  >
                    Banner 占位 · {bannerNote || "未上传"}
                  </div>
                  <div className="portfolio-brand-body">
                    <p
                      className="portfolio-brand-logo"
                      style={{ fontFamily: font === "serif" ? "Georgia, serif" : "system-ui" }}
                    >
                      {store.name_en}
                    </p>
                    <p className="hub-meta">Logo：{logoNote || "未上传"}</p>
                    <p>{about || "（尚无英文简介）"}</p>
                    <p className="hub-note">{story || "（尚无品牌故事）"}</p>
                  </div>
                </div>
              </section>
            </div>
          ) : null}
        </>
      )}
    </PortfolioShell>
  );
}
