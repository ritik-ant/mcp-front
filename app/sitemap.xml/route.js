import { fetchProducts, productPath, PUBLIC_PAGES, siteUrl } from "../../lib/site";

const xml = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const entry = (loc, lastmod) =>
  `  <url>\n    <loc>${xml(loc)}</loc>\n${lastmod ? `    <lastmod>${xml(lastmod)}</lastmod>\n` : ""}  </url>`;

export async function GET(request) {
  const base = siteUrl(request);
  const products = await fetchProducts();
  const entries = [
    ...PUBLIC_PAGES.map((p) => entry(`${base}${p.path}`)),
    ...products.map((p) => entry(`${base}${productPath(p)}`, p.createdAt)),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
