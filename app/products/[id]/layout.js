import { fetchApi } from "../../../lib/site";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const product = (await fetchApi(`/api/products/${encodeURIComponent(id)}`))?.product;
  if (!product) return { title: "Product" };
  return { title: product.name, description: product.description.slice(0, 160) || undefined };
}

export default function Layout({ children }) {
  return children;
}
