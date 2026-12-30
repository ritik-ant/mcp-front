import { API_URL } from "../../lib/api";
import { fetchApi, fetchProducts, fullTitle, PRIVATE_PAGES, productPath, PUBLIC_PAGES, SITE_DESCRIPTION, SITE_NAME, siteUrl } from "../../lib/site";

// Seller-written text is flattened to one line and stripped of Markdown link syntax.
function clean(value, max = 160) {
  const text = String(value ?? "").replace(/[\[\]<>`\\]/g, " ").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

const label = (value) => String(value).replace(/\s+/g, " ").trim().replace(/[\\\[\]]/g, "\\$&");

const link = (text, url, note) => `- [${text}](${url})${note ? `: ${note}` : ""}`;

export async function GET(request) {
  const base = siteUrl(request);
  const [config, products] = await Promise.all([fetchApi("/api/config"), fetchProducts(100)]);
  const mcpUrl = config?.mcpUrl || `${API_URL}/mcp`;
  const page = (p) => link(fullTitle(p.title), `${base}${p.path}`, p.description);

  const out = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "People shop and list products on the website. AI agents use the remote MCP server with OAuth 2.1 scoped tokens. Buyers always complete payment themselves on the payment provider's checkout page.",
    "",
    "## Pages",
    "",
    ...PUBLIC_PAGES.map(page),
    "",
    "## Pages that require sign-in",
    "",
    ...PRIVATE_PAGES.map(page),
    "",
    "## MCP server",
    "",
    link("MCP endpoint", mcpUrl, "Streamable HTTP. Requires an OAuth 2.1 bearer token."),
    link("Protected resource metadata", `${API_URL}/.well-known/oauth-protected-resource/mcp`, "Names the authorization server and supported scopes."),
    link("Authorization server metadata", `${API_URL}/.well-known/oauth-authorization-server`, "OAuth endpoints, including dynamic client registration."),
    link("MCP tool schemas", `${API_URL}/protocol/mcp-tools.json`, "Full input and output schemas for every tool."),
  ];

  if (config) {
    out.push("", "## Scopes", "", ...config.scopes.map((s) => `- \`${s.scope}\`: ${s.description}`));
    out.push("", "## MCP tools", "", ...config.tools.map((t) => `- \`${t.name}\`: ${t.title}. ${t.requiredScope ? `Requires \`${t.requiredScope}\`.` : "Works with any valid token."}`));
  }

  if (products.length) {
    out.push("", "## Products", "");
    for (const p of products) {
      const stock = p.inStock ? `${p.stock} in stock` : "sold out";
      const note = [clean(p.category, 60), `${p.price} ${p.currency}`, stock].join(", ");
      out.push(link(fullTitle(label(p.name)), `${base}${productPath(p)}`, `${note}.${p.description ? ` ${clean(p.description)}` : ""}`));
    }
  }

  out.push(
    "",
    "## Optional",
    "",
    link("Sitemap", `${base}/sitemap.xml`, "All public pages and products."),
    link("Public catalog API", `${API_URL}/api/products`, "Read-only JSON search. Accepts query, category, minPrice, maxPrice, inStock, sort, limit, and offset."),
    link("WebMCP tools", `${base}/protocol/webmcp-tools`, "Tools the website registers in supported browsers."),
    ""
  );

  return new Response(out.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
