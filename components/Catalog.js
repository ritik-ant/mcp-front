"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { useWebMcpTool } from "../lib/webmcp";
import { Alert, ProductCard } from "./ui";

const EMPTY = { query: "", category: "", maxPrice: "", sort: "relevance", inStock: false };
const PAGE = 12;

function fetchProducts(filters, offset = 0) {
  const q = new URLSearchParams({ limit: PAGE, offset });
  for (const [k, v] of Object.entries(filters)) if (v !== "" && v !== false && v != null) q.set(k, v);
  return api(`/api/products?${q}`);
}

export function Catalog() {
  const [filters, setFilters] = useState(EMPTY);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => {
      fetchProducts(filters).then(
        (r) => { if (alive) { setResult(r); setError(""); } },
        (e) => { if (alive) setError(e.message); }
      );
    }, 200);
    return () => { alive = false; clearTimeout(timer); };
  }, [filters]);

  useWebMcpTool("search_products", async (input) => {
    const next = { ...EMPTY, ...input };
    setFilters(next);
    return fetchProducts(next);
  });

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  async function more() {
    try {
      const r = await fetchProducts(filters, result.products.length);
      setResult({ ...r, products: [...result.products, ...r.products] });
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      <section className="hero">
        <div>
          <h1>Find it yourself, or send your agent.</h1>
          <p className="muted">Browse products, list your own, and let AI agents shop with only the permissions you approve.</p>
        </div>
        <div className="row">
          <Link className="btn primary" href="/sell">Add a product</Link>
          <Link className="btn" href="/agents">Connect an agent</Link>
        </div>
      </section>

      <form className="filters" role="search" onSubmit={(e) => e.preventDefault()}>
        <input type="search" aria-label="Search products" placeholder="Search products" value={filters.query} onChange={set("query")} />
        <select aria-label="Category" value={filters.category} onChange={set("category")}>
          <option value="">All categories</option>
          {result?.categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input type="number" min="0" aria-label="Maximum price" placeholder="Max price" value={filters.maxPrice} onChange={set("maxPrice")} />
        <select aria-label="Sort" value={filters.sort} onChange={set("sort")}>
          <option value="relevance">Best match</option>
          <option value="newest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
        <label className="check"><input type="checkbox" checked={filters.inStock} onChange={set("inStock")} />In stock</label>
      </form>

      <Alert>{error}</Alert>
      {!result && !error && <p className="muted">Loading products…</p>}
      {result && (
        <>
          <p className="muted small" aria-live="polite">{result.total} {result.total === 1 ? "product" : "products"}</p>
          {result.total === 0 ? (
            <div className="panel center">
              <h2>No products found</h2>
              <button className="btn" onClick={() => setFilters(EMPTY)}>Clear filters</button>
            </div>
          ) : (
            <div className="grid">{result.products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          )}
          {result.products.length < result.total && <div className="center"><button className="btn" onClick={more}>Show more</button></div>}
        </>
      )}
    </>
  );
}
