"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ProductForm } from "../../components/ProductForm";
import { Alert, RequireAuth } from "../../components/ui";
import { api, formatMoney } from "../../lib/api";

function Sell() {
  const [products, setProducts] = useState(null);
  const [added, setAdded] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api("/api/products?mine=true&sort=newest&limit=50").then((r) => setProducts(r.products), (e) => setError(e.message));
  }, []);
  return (
    <>
      <h1>Sell</h1>
      <div className="cols">
        <div className="stack">
          {added && <p className="success" role="status">Added <Link href={`/products/${added.id}`}>{added.name}</Link>. It now appears in search.</p>}
          <ProductForm onSaved={(p) => { setAdded(p); setProducts((list) => [p, ...(list || [])]); }} />
        </div>
        <section className="panel">
          <h2>Your products</h2>
          <Alert>{error}</Alert>
          {!products ? !error && <p className="muted">Loading…</p> : products.length === 0 ? <p className="muted">You haven't listed anything yet.</p> : (
            <ul className="list">
              {products.map((p) => (
                <li key={p.id}><Link href={`/products/${p.id}`}>{p.name}</Link><span className="muted">{formatMoney(p.price, p.currency)} · {p.stock} left</span></li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

export default function SellPage() {
  return <RequireAuth title="Sell on Northline Market"><Sell /></RequireAuth>;
}
