"use client";

import { useState } from "react";
import { api } from "../lib/api";
import { useApp } from "./AppContext";
import { Alert } from "./ui";

const BLANK = { name: "", description: "", category: "", price: "", stock: "1", tags: "", imageUrl: "" };

export function ProductForm({ product, onSaved, onCancel }) {
  const { config } = useApp();
  const [form, setForm] = useState(product ? { ...product, tags: product.tags.join(", ") } : BLANK);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const bind = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });
  const currency = product?.currency || config?.payments.currency || "";

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const body = Object.fromEntries(Object.keys(BLANK).map((k) => [k, form[k]]));
    body.price = Number(form.price);
    body.stock = Number(form.stock);
    try {
      const r = await api(product ? `/api/products/${product.id}` : "/api/products", { method: product ? "PATCH" : "POST", body });
      if (!product) setForm(BLANK);
      onSaved(r.product);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel stack" onSubmit={submit}>
      <h2>{product ? "Edit product" : "Add a product"}</h2>
      <label>Name<input required minLength={2} maxLength={120} {...bind("name")} /></label>
      <label>Description<textarea rows={4} maxLength={2000} {...bind("description")} /></label>
      <div className="two">
        <label>Price {currency && `(${currency})`}<input type="number" required min="1" max="500000" step="0.01" {...bind("price")} /></label>
        <label>Stock<input type="number" required min="0" max="100000" step="1" {...bind("stock")} /></label>
      </div>
      <div className="two">
        <label>Category<input placeholder="General" maxLength={60} {...bind("category")} /></label>
        <label>Tags<input placeholder="comma, separated" {...bind("tags")} /></label>
      </div>
      <label>Image URL (optional)<input type="url" placeholder="https://" pattern="https://.*" {...bind("imageUrl")} /></label>
      <Alert>{error}</Alert>
      <div className="row">
        <button className="btn primary" disabled={busy}>{busy ? "Saving…" : product ? "Save changes" : "Add product"}</button>
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
