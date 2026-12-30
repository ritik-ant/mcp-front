"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "../../../components/AppContext";
import { ProductForm } from "../../../components/ProductForm";
import { Alert, PaymentNote, ProductImage } from "../../../components/ui";
import { api, formatMoney, signIn } from "../../../lib/api";

export default function ProductPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user, ready, config } = useApp();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!ready) return;
    api(`/api/products/${encodeURIComponent(id)}`).then((r) => {
      setProduct(r.product);
      document.title = `${r.product.name} · Northline Market`;
    }, (e) => setError(e.message));
  }, [id, ready, user?.id]);

  async function run(fn) {
    setBusy(true);
    setError("");
    try { await fn(); } catch (e) { setError(e.message); setBusy(false); }
  }
  const buy = () => run(async () => {
    const { order } = await api("/api/checkout", { method: "POST", body: { productId: id, quantity } });
    window.location.assign(order.checkoutUrl);
  });
  const remove = () => run(async () => {
    await api(`/api/products/${id}`, { method: "DELETE" });
    router.push("/sell");
  });

  if (!product) return error ? <div className="stack"><Alert>{error}</Alert><Link href="/">Back to shop</Link></div> : <p className="muted">Loading…</p>;
  if (editing) return <div className="narrow"><ProductForm product={product} onCancel={() => setEditing(false)} onSaved={(p) => { setProduct(p); setEditing(false); }} /></div>;

  const max = Math.min(product.stock, 100);
  const valid = Number.isInteger(quantity) && quantity >= 1 && quantity <= max;

  return (
    <>
      <Link href="/" className="back">← All products</Link>
      <div className="detail">
        <ProductImage product={product} />
        <div className="stack">
          <span className="muted">{product.category} · Sold by {product.mine ? "you" : product.seller}</span>
          <h1>{product.name}</h1>
          <p className="price">{formatMoney(product.price, product.currency)}</p>
          {product.description && <p className="prewrap">{product.description}</p>}
          {product.tags.length > 0 && <div className="row">{product.tags.map((t) => <span className="badge" key={t}>{t}</span>)}</div>}
          <div className="panel stack">
            <span className={product.inStock ? "ok" : "muted"}>{product.inStock ? `${product.stock} in stock` : "Sold out"}</span>
            {product.inStock && (
              <>
                <label className="qty">Quantity<input type="number" min="1" max={max} value={quantity} onChange={(e) => setQuantity(e.target.value === "" ? "" : Number(e.target.value))} /></label>
                {user ? (
                  <button className="btn primary" disabled={busy || !valid || !config?.payments.enabled} onClick={buy}>
                    {busy ? "Opening checkout…" : valid ? `Buy now · ${formatMoney(product.price * quantity, product.currency)}` : "Buy now"}
                  </button>
                ) : <button className="btn primary" onClick={() => signIn()}>Sign in to buy</button>}
                <PaymentNote />
              </>
            )}
            <Alert>{error}</Alert>
          </div>
          {product.mine && (confirming ? (
            <div className="row"><span>Delete this product?</span><button className="btn danger" disabled={busy} onClick={remove}>Yes, delete</button><button className="btn" onClick={() => setConfirming(false)}>Keep</button></div>
          ) : (
            <div className="row"><button className="btn" onClick={() => setEditing(true)}>Edit</button><button className="btn danger" onClick={() => setConfirming(true)}>Delete</button></div>
          ))}
        </div>
      </div>
    </>
  );
}
