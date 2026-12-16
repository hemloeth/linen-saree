"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import SectionHeading from "@/components/SectionHeading";
import productsApi, { fetchVideoProducts } from "@/lib/api/products";
import { useStore } from "@/components/StoreProvider";

function getFetchVideo() {
  if (typeof fetchVideoProducts === "function") return fetchVideoProducts;
  if (typeof productsApi?.fetchVideoProducts === "function") return productsApi.fetchVideoProducts;
  return null;
}

function GridPlaceholder() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:gap-6">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="aspect-[9/16] animate-pulse rounded-lg bg-chip" />
      ))}
    </div>
  );
}

// Avoid shipping the playback coordinator on pages with no video products.
const HomeVideoGrid = dynamic(() => import("./HomeVideoGrid"), { loading: GridPlaceholder });

export default function VideoCollectionSection() {
  const { catalog } = useStore();
  const catalogVideos = useMemo(() => (catalog || []).filter((p) => p.video).slice(0, 4), [catalog]);

  // Synchronously initialize with in-memory catalog so cards are in DOM with ZERO flash
  const [videoProducts, setVideoProducts] = useState(() => catalogVideos);
  const [loading, setLoading] = useState(() => catalogVideos.length === 0);

  useEffect(() => {
    if (catalogVideos.length > 0 && videoProducts.length === 0) {
      setVideoProducts(catalogVideos);
      setLoading(false);
    }
  }, [catalogVideos, videoProducts.length]);

  useEffect(() => {
    let active = true;
    const fetchFn = getFetchVideo();
    if (!fetchFn) {
      Promise.resolve().then(() => {
        if (active && catalogVideos.length === 0) setLoading(false);
      });
      return;
    }
    // Exactly 4 video cards for the homepage row
    fetchFn(4)
      .then((data) => {
        if (!active) return;
        if (data.products && data.products.length > 0) {
          setVideoProducts(data.products.slice(0, 4));
        }
      })
      .catch((err) => {
        console.warn("Video collection products unavailable:", err?.message || err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [catalogVideos.length]);

  if (!loading && videoProducts.length === 0) {
    return null;
  }

  return (
    <section aria-label="Video Collection" className="py-8 lg:py-14 bg-sage/30">
      <div className="mx-auto max-w-[1240px] px-4 lg:px-10">
        <div className="mb-6 flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
          <div>
            <SectionHeading title="Experience in Motion" />
            <p className="mt-1 text-xs text-muted lg:text-sm">
              Watch our handcrafted sarees drape and move with pure grace before you choose.
            </p>
          </div>
          <Link
            href="/video-collection"
            className="inline-flex items-center gap-1.5 rounded-full border border-pine-900/20 bg-white px-4 py-2 font-inter text-xs font-semibold text-pine-900 transition-colors hover:bg-pine-900 hover:text-white"
          >
            <span>View All Videos</span>
            <svg
              width="10"
              height="10"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>
        </div>

        {loading ? <GridPlaceholder /> : <HomeVideoGrid videoProducts={videoProducts} />}
      </div>
    </section>
  );
}
