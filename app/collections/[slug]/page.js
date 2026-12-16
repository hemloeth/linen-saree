import { pageSeo, site } from "@/lib/site";
import CatalogListing from "@/components/CatalogListing";

export async function generateMetadata({ params, searchParams }) {
  const { slug } = await params;
  const page = Number((await searchParams).page);
  const suffix = Number.isSafeInteger(page) && page > 1 ? "?page=" + page : "";
  const label = slug.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
  return pageSeo("/collections/" + encodeURIComponent(slug) + suffix, label + " Sarees", "Shop " + label + " sarees at " + site.brand + ".");
}

export default async function Page({ params, searchParams }) {
  const { slug } = await params;
  return <CatalogListing kind="collections" slug={slug} page={(await searchParams).page} />;
}
