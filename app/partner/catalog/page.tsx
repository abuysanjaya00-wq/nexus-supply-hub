"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { SellerProductCard } from "@/lib/hub/partner-catalog";
import type { PublicUser } from "@/lib/hub/auth";

export default function PartnerCatalogPage() {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [products, setProducts] = useState<SellerProductCard[]>([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const me = await fetch("/api/hub/auth/me");
      if (me.status === 401) {
        router.replace("/partner/login?next=/partner/catalog");
        return;
      }
      const meJson = await me.json();
      const cat = await fetch("/api/hub/partner/catalog");
      const catJson = await cat.json();
      if (cancelled) return;
      if (!cat.ok) {
        setError(catJson.error || "Failed to load catalog");
        setLoading(false);
        return;
      }
      setUser(meJson.user);
      setProducts(catJson.products || []);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const filtered = products.filter((p) => {
    const qq = q.trim().toLowerCase();
    return (
      !qq ||
      p.name_en.toLowerCase().includes(qq) ||
      p.id.toLowerCase().includes(qq) ||
      p.sku.toLowerCase().includes(qq) ||
      p.category.toLowerCase().includes(qq)
    );
  });

  async function logout() {
    await fetch("/api/hub/auth/logout", { method: "POST" });
    router.push("/partner/login");
  }

  if (loading) {
    return (
      <div className="seller-shell">
        <p className="seller-meta">Loading server catalog…</p>
      </div>
    );
  }

  return (
    <div className="seller-shell">
      <header className="seller-top">
        <div>
          <p className="seller-pill">Server-authenticated partner catalog</p>
          <h1 className="seller-brand">Partner catalog</h1>
          <p className="seller-sub">
            Signed in as {user?.display_name} ({user?.role}
            {user?.customer_id ? ` · ${user.customer_id}` : ""}). Data from
            server APIs — not localStorage roles.
          </p>
        </div>
        <div className="seller-actions">
          <Link href="/hub/partner-catalog" className="seller-btn ghost">
            Admin UI
          </Link>
          <button type="button" className="seller-btn ghost" onClick={logout}>
            Sign out
          </button>
        </div>
      </header>

      <div className="seller-demo">
        Purchase costs, 1688 links, and supplier contacts are stripped by the
        API. Unlisted products return 404/403 from the server.
      </div>

      {error ? <p style={{ color: "#b45309" }}>{error}</p> : null}

      <label className="seller-field" style={{ marginBottom: "1rem" }}>
        <span>Search</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Name, SKU, category, Product ID"
        />
      </label>

      {filtered.length === 0 ? (
        <div className="seller-empty">No authorized listed products.</div>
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
              </div>
              <div className="seller-card-body">
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <span className="seller-pill">{p.category}</span>
                  <span className="seller-pill">{p.dev_type}</span>
                </div>
                <h2>{p.name_en}</h2>
                <p className="seller-meta">{p.short_description}</p>
                <p className="seller-meta">
                  {p.sku} · {p.id}
                </p>
                <div className="seller-actions">
                  <Link href={`/partner/catalog/${p.id}`} className="seller-btn">
                    View details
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
