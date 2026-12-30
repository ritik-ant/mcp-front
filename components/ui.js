"use client";

import Link from "next/link";
import { formatMoney, signIn } from "../lib/api";
import { useApp } from "./AppContext";

export const Alert = ({ children }) => (children ? <p className="alert" role="alert">{children}</p> : null);

export function RequireAuth({ title, children }) {
  const { user, ready } = useApp();
  if (!ready) return <p className="muted">Loading…</p>;
  if (user) return children;
  return (
    <div className="panel center">
      <h1>{title}</h1>
      <p className="muted">Sign in to see this page.</p>
      <button className="btn primary" onClick={() => signIn()}>Sign in</button>
    </div>
  );
}

export function ProductImage({ product }) {
  if (product.imageUrl) return <img className="thumb" src={product.imageUrl} alt={product.name} referrerPolicy="no-referrer" />;
  const hue = [...product.category].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return <div className="thumb placeholder" style={{ "--hue": hue }} aria-hidden="true">{product.name[0].toUpperCase()}</div>;
}

export function ProductCard({ product }) {
  return (
    <Link href={`/products/${product.id}`} className="product">
      <ProductImage product={product} />
      <div className="product-body">
        <span className="muted small">{product.category}</span>
        <h3>{product.name}</h3>
        <div className="row between">
          <strong>{formatMoney(product.price, product.currency)}</strong>
          {!product.inStock && <span className="badge">Sold out</span>}
        </div>
      </div>
    </Link>
  );
}

const LABELS = { pending: "Awaiting payment", paid: "Paid", expired: "Expired", cancelled: "Cancelled", review: "Needs review" };
export const Status = ({ status }) => <span className={`badge ${status}`}>{LABELS[status] || status}</span>;

export function PaymentNote() {
  const { config } = useApp();
  if (!config) return null;
  const { enabled, provider, mode } = config.payments;
  if (!enabled) return <p className="note">Payments are off. Add Razorpay or Stripe keys to <code>backend/.env</code> and restart the API.</p>;
  const name = provider === "stripe" ? "Stripe" : "Razorpay";
  return <p className="muted small">Secure checkout with {name}{mode === "test" ? " (test mode, no real money moves)" : ""}.</p>;
}
