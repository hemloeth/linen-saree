import { cache } from "react";
import { pageSeo, site } from "@/lib/site";
import { notFound } from "next/navigation";
import ProductPageView from "@/components/ProductPageView";
import { fetchProductById } from "@/lib/api/products";

const load = cache(async id => {
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();

  let product;
  try {
    product = await fetchProductById(id);
  } catch (error) {
    if (error.status === 404) notFound();
    throw error;
  }
  if (product.id !== id.toLowerCase()) notFound();
  return product;
});

export async function generateMetadata({ params }) {
  const item = await load((await params).id);
  return pageSeo("/product/" + item.id, item.name, item.description || site.description, item.image || site.logo);
}

export default async function ProductPage({ params }) {
  const product = await load((await params).id);
  return <ProductPageView key={product.id} product={product} />;
}
