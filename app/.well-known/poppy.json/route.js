import { API_URL } from "../../../lib/api";

export function GET(request) {
  const host = request.headers.get("x-forwarded-host") || new URL(request.url).host;
  return Response.json({
    protocol_version: "1.0",
    organization: { name: "Northline Market", domain: host },
    web: {},
    apis: [
      {
        type: "mcp",
        url: `${API_URL}/mcp`,
        description: "Search, list, and buy products. Requires OAuth 2.1 with scoped tokens.",
      },
    ],
  });
}
