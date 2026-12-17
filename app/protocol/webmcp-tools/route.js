import catalog from "../../../protocol/webmcp-tools.json";

export function GET() {
  return Response.json(catalog);
}
