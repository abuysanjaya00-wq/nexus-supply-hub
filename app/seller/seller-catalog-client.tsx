"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { getSellerCatalogAction } from "@/app/actions/partnerCatalogActions";
import { useHubState } from "@/app/hub/use-hub-state";
import {
  PARTNER_DEV_TYPES,
  type SellerSession,
} from "@/lib/hub/partner-catalog";
import type { ProductCategoryTag } from "@/lib/hub/types";
import { PRODUCT_CATEGORIES } from "@/app/hub/ui";
import SellerSessionBar from "./seller-session-bar";

export default function SellerCatalogClient() {
  const state = useHubState();
  const [session, setSession] = useState<SellerSession>({
    role: "public",
    customer_id: null,
  });
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<ProductCategoryTag | "all">("all");
  const [devType, setDevType] = useState<string>("all");

  // Re-read catalog whenever hub state or session changes
  const { products, demo_notice } = useMemo(() => {
    void state.products;
    void state.catalog_grants;
    return getSellerCatalogAction(session);
  }, [state.products, state.catalog_grants, session]);

  const filtered = products.filter((p) => {
    const qq = q.trim().toLowerCase();
    const matchQ =
      !qq ||
      p.name_en.toLowerCase().includes(qq) ||
      p.id.toLowerCase().includes(qq) ||
      p.sku.toLowerCase().includes(qq);
    const matchC = category === "all" || p.category === category;
    const matchD = devType === "all" || p.dev_type === devType;
    return matchQ && matchC && matchD;
  });

  return (
    <div className="seller-shell">
      <header className="seller-top">
        <div>
          <p className="seller-pill">ChinaSupply · Partner Catalog</p>
          <h1 className="seller-brand">Wholesale partners for Etsy sellers</h1>
          <p className="seller-sub">
            Browse approved products, request a quote, and download listing
            assets. No public price list — every order is quoted to your MOQ and
            customization.
          </p>
        </div>
        <Link href="/hub/partner-catalog" className="seller-btn ghost">
          Admin catalog
        </Link>
      </header>

      <div className="seller-demo" role="note">
        {demo_notice}
      </div>

      <SellerSessionBar onChange={setSession} />

      <div className="seller-toolbar" style={{ marginTop: "1rem" }}>
        <label className="seller-field">
          <span>Search</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Name, SKU, or Product ID"
          />
        </label>
        <label className="seller-field">
          <span>Category</span>
          <select
            value={category}
            onChange={(e) =>
              setCategory(e.target.value as ProductCategoryTag | "all")
            }
          >
            <option value="all">All</option>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="seller-field">
          <span>Dev type</span>
          <select value={devType} onChange={(e) => setDevType(e.target.value)}>
            <option value="all">All</option>
            {PARTNER_DEV_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <div className="seller-field">
          <span>Results</span>
          <div className="seller-meta" style={{ paddingTop: "0.65rem" }}>
            {filtered.length} products
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="seller-empty">
          No products visible for this access level. Switch to an approved
          partner or ask admin for a grant.
        </div>
      ) : (
        <section className="seller-grid">
          {filtered.map((p) => (
            <article key={p.id} className="seller-card">
              <div className="seller-card-media">
                {p.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image_url} alt="" />
                ) : (
                  <span className="seller-meta">{p.category}</span>
                )}
                {p.image_ai_generated ? (
                  <span
                    className="seller-pill ai"
                    style={{ position: "absolute", right: 10, bottom: 10 }}
                  >
                    AI image
                  </span>
                ) : null}
              </div>
              <div className="seller-card-body">
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <span className="seller-pill">{p.category}</span>
                  <span className="seller-pill">{p.dev_type}</span>
                  <span className="seller-pill">{p.catalog_status}</span>
                  {p.access_level === "teaser" ? (
                    <span className="seller-pill">Preview</span>
                  ) : null}
                </div>
                <h2>{p.name_en}</h2>
                <p className="seller-meta">{p.short_description || "—"}</p>
                <p className="seller-meta">
                  Customization: {p.customization}
                </p>
                <p className="seller-meta">
                  {p.sku} · {p.id}
                </p>
                <div className="seller-actions">
                  <Link href={`/seller/${p.id}`} className="seller-btn">
                    View details
                  </Link>
                  <Link
                    href={`/seller/${p.id}#quote`}
                    className="seller-btn ghost"
                  >
                    Request a Quote
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
