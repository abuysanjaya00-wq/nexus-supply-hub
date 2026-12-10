"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  buildSellerAssetPackAction,
  getSellerProductDetailAction,
  readSellerSession,
  submitQuoteRequestAction,
} from "@/app/actions/partnerCatalogActions";
import { useHubState } from "@/app/hub/use-hub-state";
import type { SellerSession } from "@/lib/hub/partner-catalog";
import SellerSessionBar from "../seller-session-bar";

export default function SellerDetailClient({ productId }: { productId: string }) {
  const state = useHubState();
  const [session, setSession] = useState<SellerSession>(() => readSellerSession());
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [qty, setQty] = useState(50);
  const [contact, setContact] = useState("");
  const [customization, setCustomization] = useState("");
  const [market, setMarket] = useState("United States");
  const [notes, setNotes] = useState("");

  const { result, demo_notice } = useMemo(() => {
    void state.products;
    void state.catalog_grants;
    return getSellerProductDetailAction(productId, session);
  }, [state.products, state.catalog_grants, productId, session]);

  const detail = result.ok
    ? result.detail
    : "teaser" in result
      ? result.teaser
      : null;

  function download(file_type: "images" | "description" | "specs" | "etsy_pack") {
    startTransition(() => {
      const res = buildSellerAssetPackAction({
        product_id: productId,
        file_type,
        customer_id: session.customer_id,
      });
      if (!res.ok) {
        setMessage(res.error);
        return;
      }
      const blob = new Blob([JSON.stringify(res.pack, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${productId}-${file_type}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage(`Downloaded ${file_type} · log ${res.download_id}`);
    });
  }

  return (
    <div className="seller-shell">
      <div className="seller-top">
        <div>
          <Link href="/seller" className="seller-btn ghost">
            ← Catalog
          </Link>
          <h1 className="seller-brand" style={{ marginTop: "0.85rem" }}>
            {detail?.name_en ?? "Product"}
          </h1>
          <p className="seller-sub">
            {detail?.sku} · {productId}
          </p>
        </div>
      </div>

      <div className="seller-demo">{demo_notice}</div>
      <SellerSessionBar onChange={setSession} />

      {!detail ? (
        <div className="seller-empty" style={{ marginTop: "1rem" }}>
          {result.ok ? "Unavailable" : result.error}
        </div>
      ) : (
        <div className="seller-detail" style={{ marginTop: "1.25rem" }}>
          <section className="seller-panel seller-gallery">
            <div className="seller-gallery-main">
              {detail.gallery_urls[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={detail.gallery_urls[0]} alt="" />
              ) : (
                <span className="seller-meta">{detail.category}</span>
              )}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <span className="seller-pill">{detail.dev_type}</span>
              <span className="seller-pill">{detail.catalog_status}</span>
              {detail.image_ai_generated ? (
                <span className="seller-pill ai">AI image</span>
              ) : null}
              {detail.access_level === "teaser" ? (
                <span className="seller-pill">Limited preview</span>
              ) : null}
            </div>
            {!result.ok ? (
              <p className="seller-meta">{result.error}</p>
            ) : null}
          </section>

          <section className="seller-panel">
            <p>{detail.short_description}</p>
            <dl className="seller-dl">
              <div>
                <dt>Materials & craft</dt>
                <dd>
                  {detail.materials} · {detail.craft_notes}
                </dd>
              </div>
              <div>
                <dt>Specs & weight</dt>
                <dd>
                  {detail.specs}
                  {detail.weight_g != null ? ` · ${detail.weight_g}g` : ""}
                </dd>
              </div>
              <div>
                <dt>Customization</dt>
                <dd>{detail.customization}</dd>
              </div>
              <div>
                <dt>Packaging</dt>
                <dd>
                  {detail.packaging} · {detail.packaging_dims}
                </dd>
              </div>
              <div>
                <dt>Production & shipping</dt>
                <dd>
                  MOQ {detail.moq ?? "Pending verification"} · Lead{" "}
                  {detail.lead_days != null
                    ? `${detail.lead_days} days`
                    : "Pending verification"}{" "}
                  · {detail.shipping_methods}
                </dd>
              </div>
              <div>
                <dt>Etsy use cases</dt>
                <dd>{detail.etsy_use_cases}</dd>
              </div>
              <div>
                <dt>Listing tips</dt>
                <dd>{detail.etsy_listing_tips}</dd>
              </div>
              <div>
                <dt>Description</dt>
                <dd>{detail.description_en}</dd>
              </div>
              <div>
                <dt>Image source</dt>
                <dd>{detail.image_source_note || "—"}</dd>
              </div>
            </dl>

            <div className="seller-actions" style={{ marginTop: "1rem" }}>
              <a href="#quote" className="seller-btn">
                Request a Quote
              </a>
              <button
                type="button"
                className="seller-btn ghost"
                disabled={!detail.can_download_assets || pending}
                onClick={() => download("etsy_pack")}
              >
                Download Product Assets
              </button>
            </div>
            {detail.can_download_assets ? (
              <div className="seller-actions">
                <button
                  type="button"
                  className="seller-btn ghost"
                  disabled={pending}
                  onClick={() => download("images")}
                >
                  Images
                </button>
                <button
                  type="button"
                  className="seller-btn ghost"
                  disabled={pending}
                  onClick={() => download("description")}
                >
                  Description
                </button>
                <button
                  type="button"
                  className="seller-btn ghost"
                  disabled={pending}
                  onClick={() => download("specs")}
                >
                  Specs
                </button>
              </div>
            ) : (
              <p className="seller-meta">
                Full asset download requires an approved partner grant.
              </p>
            )}
          </section>
        </div>
      )}

      <section
        id="quote"
        className="seller-panel"
        style={{ marginTop: "1.25rem" }}
      >
        <h2 style={{ marginTop: 0 }}>Request a Quote</h2>
        <p className="seller-meta">
          Submits a local Quote_Request_ID for admin follow-up. No email or
          WhatsApp is sent automatically.
        </p>
        <div className="seller-toolbar" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <label className="seller-field">
            <span>Product ID</span>
            <input value={productId} readOnly />
          </label>
          <label className="seller-field">
            <span>Estimated qty</span>
            <input
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
            />
          </label>
          <label className="seller-field">
            <span>Contact</span>
            <input
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Email or WhatsApp"
            />
          </label>
          <label className="seller-field">
            <span>Target market</span>
            <input
              value={market}
              onChange={(e) => setMarket(e.target.value)}
            />
          </label>
        </div>
        <label className="seller-field" style={{ marginTop: "0.75rem" }}>
          <span>Customization needs</span>
          <textarea
            rows={3}
            value={customization}
            onChange={(e) => setCustomization(e.target.value)}
          />
        </label>
        <label className="seller-field" style={{ marginTop: "0.75rem" }}>
          <span>Notes</span>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
        <div className="seller-actions" style={{ marginTop: "0.85rem" }}>
          <button
            type="button"
            className="seller-btn"
            disabled={pending || !detail?.can_request_quote}
            onClick={() =>
              startTransition(async () => {
                const res = await submitQuoteRequestAction({
                  product_id: productId,
                  customer_id: session.customer_id,
                  contact,
                  qty,
                  customization,
                  market,
                  notes,
                });
                if (!res.ok) {
                  setMessage(res.error);
                  return;
                }
                setMessage(`Quote request saved: ${res.id}`);
              })
            }
          >
            Submit quote request
          </button>
        </div>
        {!detail?.can_request_quote ? (
          <p className="seller-meta">
            Quote requests require full partner access to a listed product.
          </p>
        ) : null}
        {message ? <p className="seller-meta">{message}</p> : null}
      </section>
    </div>
  );
}
