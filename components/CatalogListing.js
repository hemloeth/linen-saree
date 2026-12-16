import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { apiRequest } from "@/lib/api/client";
import { normalizeProduct } from "@/lib/api/products";

export default async function CatalogListing({ kind, slug, page }) {
  const category = kind === "categories";
  const response = await apiRequest(category ? "/api/category/allcategory" : "/api/marketing-collections");
  const rows = category ? response.categories : response.data;
  if (!Array.isArray(rows)) throw new Error("Unable to load catalog sections");
  const item = rows.find(row => category
    ? row.name?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") === slug
    : row.key !== "none" && row.key === slug);
  if (!item) notFound();
  const current = /^\d{1,6}$/.test(String(page)) ? Math.max(1, Number(page)) : 1;
  const query = new URLSearchParams({
    [category ? "category" : "collection"]: category ? item.name : item.key,
    page: String(current), limit: "24", sortBy: "newest",
  });
  const data = await apiRequest("/api/product/allproducts?" + query);
  if (!Array.isArray(data.products)) throw new Error("Unable to load products");
  const products = data.products.map(normalizeProduct);
  const pages = Math.max(1, Number(data.pagination?.totalPages || 1));
  if (current > pages) notFound();
  const link = "/" + kind + "/" + encodeURIComponent(slug);
  return <>
    <Header />
    <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-8 lg:px-10 lg:py-14">
      <Link href={"/" + kind} className="text-sm text-muted underline underline-offset-4">
        {category ? "All categories" : "All collections"}
      </Link>
      <header className="mx-auto mb-8 max-w-2xl text-center">
        <h1 className="font-display text-2xl uppercase tracking-widest text-pine-950 lg:text-4xl">{item.name || item.title2 || item.key}</h1>
        <p className="mt-3 text-sm text-muted">{category ? item.sortDesc : item.description}</p>
      </header>
      {products.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
        {products.map(product => <ProductCard key={product.id} product={product} />)}
      </div> : <p className="py-12 text-center">No sarees available here yet. <Link href="/shop" className="underline">Browse all sarees</Link></p>}
      {pages > 1 && <nav aria-label="Product pages" className="mt-10 flex justify-center gap-6">
        {current > 1 && <Link href={link + "?page=" + (current - 1)}>Previous</Link>}
        <span>Page {current} of {pages}</span>
        {current < pages && <Link href={link + "?page=" + (current + 1)}>Next</Link>}
      </nav>}
    </main>
    <Footer />
  </>;
}
