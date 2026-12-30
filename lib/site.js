import { API_URL } from "./api";

export const SITE_NAME = "Northline Market";
export const SITE_DESCRIPTION = "Buy and sell products yourself or through AI agents with scoped access.";

export const PUBLIC_PAGES = [
  { path: "/", title: "Shop", description: "Browse, search, and filter the product catalog." },
  { path: "/agents", title: "AI agents", description: "Connect an MCP client, review tool scopes, try a test agent, and manage connected agents." },
];

export const PRIVATE_PAGES = [
  { path: "/sell", title: "Sell", description: "Add products and see the ones you listed." },
  { path: "/orders", title: "Orders", description: "See your orders and their payment status." },
];

export const fullTitle = (title) => `${title} · ${SITE_NAME}`;

export function siteUrl(request) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/+$/, "");
  const url = new URL(request.url);
  const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host).split(",")[0].trim();
  const proto = (request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "")).split(",")[0].trim();
  return `${proto}://${host}`;
}

// Returns null when the API is unavailable, so discovery files still render.
export async function fetchApi(path) {
  try {
    const res = await fetch(`${API_URL}${path}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export async function fetchProducts(max = 1000) {
  const products = [];
  while (products.length < max) {
    const page = await fetchApi(`/api/products?sort=newest&limit=50&offset=${products.length}`);
    if (!page?.products?.length) break;
    products.push(...page.products);
    if (products.length >= page.total) break;
  }
  return products.slice(0, max);
}

export const productPath = (p) => `/products/${encodeURIComponent(p.id)}`;
