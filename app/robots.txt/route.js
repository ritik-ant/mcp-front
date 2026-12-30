import { PRIVATE_PAGES, siteUrl } from "../../lib/site";

export function GET(request) {
  const base = siteUrl(request);
  const lines = [
    "User-agent: *",
    "Allow: /",
    ...PRIVATE_PAGES.map((p) => `Disallow: ${p.path}`),
    "Disallow: /auth/",
    "",
    `Sitemap: ${base}/sitemap.xml`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
