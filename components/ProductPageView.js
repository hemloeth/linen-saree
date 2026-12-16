"use client";

import { Suspense, useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductDetail from "@/components/ProductDetail";
import ProductReviews from "@/components/ProductReviews";
import ProductCard from "@/components/ProductCard";
import RecentlyViewed from "@/components/RecentlyViewed";
import { site } from "@/lib/site";
import JsonLd from "@/components/JsonLd";
import Link from "next/link";
import { useNearViewport } from "@/lib/useNearViewport";
import { useStore } from "@/components/StoreProvider";
import { fetchProductRecommendations } from "@/lib/api/products";
export default function ProductPageView({ product }) {
  const [relatedRef, nearRelated] = useNearViewport();
  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: new URL(product.image || site.logo, site.origin).href,
    description: product.description || `Pure handwoven ${product.fabric || "linen"} saree`,
    sku: product.sku,
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: product.price,
      availability: product.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: site.origin + "/product/" + product.id,
    },
    aggregateRating: product.rating && product.reviews
      ? {
          "@type": "AggregateRating",
          ratingValue: product.rating,
          reviewCount: product.reviews,
        }
      : undefined,
  };

  return (
    <>
      <JsonLd id={`product-schema-${product.id}`} data={productSchema} />
      <Header />
      <main className="flex-1 pb-16 lg:pb-0">
        <div className="mx-auto max-w-[1240px] px-3.5 py-3 sm:px-4 sm:py-4 lg:px-10 lg:py-10">
          <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-y-1 text-[11px] text-muted lg:mb-6">
            <Link href="/" prefetch={false} className="hover:text-pine-900 shrink-0">
              Home
            </Link>
            <span className="px-1.5 shrink-0">/</span>
            <Link href="/shop" prefetch={false} className="hover:text-pine-900 shrink-0">
              Sarees
            </Link>
            <span className="px-1.5 shrink-0">/</span>
            <span className="text-pine-900 font-medium truncate max-w-[200px] sm:max-w-none">{product.name}</span>
          </nav>

          <Suspense fallback={<div className="h-96 w-full animate-pulse rounded-lg bg-chip" />}>
            <ProductDetail product={product} />
          </Suspense>
          <ProductReviews key={product.id} product={product} />

          <div ref={relatedRef} aria-hidden="true" />
          <Recommendations product={product} near={nearRelated} />
        </div>
      </main>
      <Footer />
      {/* Spacer so fixed mobile action bar never covers footer */}
      <div aria-hidden="true" className="h-24 bg-linen lg:hidden" />
    </>
  );
}

function Recommendations({ product, near }) {
  const { catalog: products } = useStore();
  const productId = product.id;
  const [recommendations, setRecommendations] = useState([]);

  // Fetch real backend recommendations from `/api/product/recommendations/:id`
  useEffect(() => {
    if (!near || !productId) return;
    let active = true;

    fetchProductRecommendations(productId, { limit: 12 })
      .then((res) => {
        if (!active) return;
        if (res.products && res.products.length > 0) {
          setRecommendations(res.products.filter((p) => String(p.id) !== String(productId)));
        }
      })
      .catch((err) => {
        console.warn("Recommendations unavailable:", err?.message || err);
      });

    return () => {
      active = false;
    };
  }, [productId, near]);

  // Prefer real scored backend recommendations, falling back to category/collection matching
  const backendRelated = recommendations.slice(0, 4);
  const fallbackRelated = products
    .filter(
      (item) =>
        String(item.id) !== String(product.id) &&
        (item.category === product.category || item.fabric === product.fabric)
    )
    .slice(0, 4);
  const related = backendRelated.length > 0 ? backendRelated : fallbackRelated;

  const backendMore = recommendations.slice(4, 12);
  const fallbackMore = products
    .filter(
      (item) =>
        String(item.id) !== String(product.id) &&
        !related.some((r) => String(r.id) === String(item.id))
    )
    .slice(0, 8);
  const more = backendMore.length > 0 ? backendMore : fallbackMore;

  return (
    <>
      {related.length > 0 && (
        <section aria-label="Similar sarees" className="mt-12 lg:mt-16">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className="font-display text-lg font-semibold uppercase tracking-[0.12em] text-pine-950">
              Similar Sarees
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {related.slice(0, 4).map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      <RecentlyViewed currentId={product.id} />

      <section aria-label="More to explore" className="mt-12 lg:mt-16">
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="font-display text-lg font-semibold uppercase tracking-[0.12em] text-pine-950">
            More to explore
          </h2>
          <Link
            href="/shop"
            scroll={true}
            className="font-inter text-xs font-semibold text-pine-900 underline underline-offset-4 hover:text-pine-950 transition-colors"
          >
            View all &rarr;
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
          {more.slice(0, 8).map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>
    </>
  );
}
