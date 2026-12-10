"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useParams, useRouter } from "next/navigation";
import type { SellerProductDetail } from "@/lib/hub/partner-catalog";

export default function PartnerProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [detail, setDetail] = useState<SellerProductDetail | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const [contact, setContact] = useState("");
  const [qty, setQty] = useState(50);
  const [customization, setCustomization] = useState("");
  const [market, setMarket] = useState("United States");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const me = await fetch("/api/hub/auth/me");
      if (me.status === 401) {
        router.replace(`/partner/login?next=/partner/catalog/${id}`);
        return;
      }
      const res = await fetch(`/api/hub/partner/catalog/${id}`);
      const data = await res.json();
      if (cancelled) return;
      if (!res.ok) {
        setError(data.error || "Unavailable");
        return;
      }
      setDetail(data.detail);
    })();
    return () => {
      cancelled = true;
    };
  }, [id, router]);

  if (error) {
    return (
      <div className="seller-shell">
        <Link href="/partner/catalog" className="seller-btn ghost">
          ← Catalog
        </Link>
        <div className="seller-empty" style={{ marginTop: "1rem" }}>
          {error}
        </div>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="seller-shell">
        <p className="seller-meta">Loading…</p>
      </div>
    );
  }

  return (
    <div className="seller-shell">
      <Link href="/partner/catalog" className="seller-btn ghost">
        ← Catalog
      </Link>
      <h1 className="seller-brand" style={{ marginTop: "1rem" }}>
        {detail.name_en}
      </h1>
      <p className="seller-sub">
        {detail.sku} · {detail.id}
      </p>

      <div className="seller-detail" style={{ marginTop: "1.25rem" }}>
        <section className="seller-panel">
          <div className="seller-gallery-main">
            {detail.gallery_urls[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={detail.gallery_urls[0]} alt="" />
            ) : (
              <span className="seller-meta">{detail.category}</span>
            )}
          </div>
        </section>
        <section className="seller-panel">
          <dl className="seller-dl">
            <div>
              <dt>Materials & craft</dt>
              <dd>
                {detail.materials} · {detail.craft_notes}
              </dd>
            </div>
            <div>
              <dt>Specs</dt>
              <dd>{detail.specs}</dd>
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
              <dt>MOQ / lead / shipping</dt>
              <dd>
                {detail.moq ?? "Pending verification"} ·{" "}
                {detail.lead_days != null
                  ? `${detail.lead_days} days`
                  : "Pending verification"}{" "}
                · {detail.shipping_methods}
              </dd>
            </div>
            <div>
              <dt>Description</dt>
              <dd>{detail.description_en}</dd>
            </div>
          </dl>
          <div className="seller-actions" style={{ marginTop: "1rem" }}>
            <button
              type="button"
              className="seller-btn ghost"
              disabled={!detail.can_download_assets || pending}
              onClick={() =>
                startTransition(async () => {
                  const res = await fetch("/api/hub/partner/download", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      product_id: id,
                      file_type: "etsy_pack",
                    }),
                  });
                  const data = await res.json();
                  if (!res.ok) {
                    setMessage(data.error || "Download failed");
                    return;
                  }
                  const blob = new Blob([JSON.stringify(data.pack, null, 2)], {
                    type: "application/json",
                  });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `${id}-etsy_pack.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                  setMessage(`Downloaded · ${data.download_id}`);
                })
              }
            >
              Download Product Assets
            </button>
          </div>
        </section>
      </div>

      <section className="seller-panel" style={{ marginTop: "1.25rem" }}>
        <h2 style={{ marginTop: 0 }}>Request a Quote</h2>
        <div className="seller-toolbar" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <label className="seller-field">
            <span>Contact</span>
            <input value={contact} onChange={(e) => setContact(e.target.value)} />
          </label>
          <label className="seller-field">
            <span>Qty</span>
            <input
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
            />
          </label>
          <label className="seller-field">
            <span>Market</span>
            <input value={market} onChange={(e) => setMarket(e.target.value)} />
          </label>
          <label className="seller-field">
            <span>Customization</span>
            <input
              value={customization}
              onChange={(e) => setCustomization(e.target.value)}
            />
          </label>
        </div>
        <label className="seller-field" style={{ marginTop: "0.75rem" }}>
          <span>Notes</span>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="seller-btn"
          style={{ marginTop: "0.85rem" }}
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const res = await fetch("/api/hub/partner/quote", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  product_id: id,
                  contact,
                  qty,
                  customization,
                  market,
                  notes,
                }),
              });
              const data = await res.json();
              setMessage(
                res.ok ? `Quote request ${data.id}` : data.error || "Failed",
              );
            })
          }
        >
          Submit quote request
        </button>
        {message ? <p className="seller-meta">{message}</p> : null}
      </section>
    </div>
  );
}
