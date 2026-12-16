"use client";

import Image from "next/image";
import { bypassOptimization } from "@/lib/catalog-images.mjs";
import { useEffect, useRef } from "react";

function Chevron({ direction }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {direction === "left" ? <path d="m14 6-6 6 6 6" /> : <path d="m10 6 6 6-6 6" />}
    </svg>
  );
}

function PlayIcon({ className = "h-3.5 w-3.5" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5v14l11-7L8 5Z" />
    </svg>
  );
}

/**
 * Product gallery with Image & Video media support.
 * Desktop: vertical thumbnail rail + large stage.
 * Mobile: single active media slide with touch swipe (pointer events) + thumbnail grid below.
 */
export default function ProductGallery({ images = [], index = 0, onSelect, sizes = "(max-width: 1023px) calc(100vw - 32px), 394px" }) {
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const isDragging = useRef(false);
  const desktopVideoRef = useRef(null);
  const mobileVideoRef = useRef(null);
  const count = images.length;
  const active = images[Math.min(index, count - 1)] || images[0];

  useEffect(() => {
    if (active?.type === "video") {
      if (desktopVideoRef.current) {
        desktopVideoRef.current.play().catch(() => {});
      }
      if (mobileVideoRef.current) {
        mobileVideoRef.current.play().catch(() => {});
      }
    }
  }, [active]);

  function goTo(next) {
    if (next >= 0 && next < count) {
      onSelect(next);
    }
  }

  function step(direction) {
    goTo((index + direction + count) % count);
  }

  // Smooth touch swipe handlers for mobile
  function handleTouchStart(e) {
    const touch = e.touches[0];
    touchStartX.current = touch.clientX;
    touchStartY.current = touch.clientY;
    isDragging.current = true;
  }

  function handleTouchEnd(e) {
    if (!isDragging.current) return;
    isDragging.current = false;
    const touch = e.changedTouches[0];
    const diffX = touchStartX.current - touch.clientX;
    const diffY = touchStartY.current - touch.clientY;

    // Only swipe if horizontal motion was dominant and greater than 40px
    if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY) * 1.5) {
      if (diffX > 0) {
        step(1); // Swipe left -> Next image
      } else {
        step(-1); // Swipe right -> Previous image
      }
    }
  }

  if (!count || !active) return null;

  return (
    <div className="lg:flex lg:items-start lg:gap-3.5 lg:max-w-[480px]">
      {/* Desktop vertical thumbnail rail */}
      <div
        className="no-scrollbar hidden lg:flex lg:max-h-[500px] lg:w-18 lg:shrink-0 lg:flex-col lg:gap-2 lg:overflow-y-auto"
        role="tablist"
        aria-label="Product media"
      >
        {images.map((item, i) => {
          const isVideo = item.type === "video";
          const thumbSrc = item.poster || (!isVideo && item.src && !/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(item.src) ? item.src : "");

          return (
            <button
              key={(item.src || "") + i}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`View ${isVideo ? "video" : `photo ${i + 1}`}: ${item.label || ""}`}
              onClick={() => onSelect(i)}
              className={`relative aspect-[3/4] w-full overflow-hidden rounded transition cursor-pointer ${
                i === index ? "border-2 border-spruce" : "border border-cream-border hover:border-spruce/40"
              }`}
            >
              {thumbSrc ? (
                <Image
                  unoptimized={bypassOptimization(thumbSrc)}
                  src={thumbSrc}
                  alt=""
                  fill
                  fetchPriority="low"
                  sizes="80px"
                  className="object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-pine-950/5 text-pine-900">
                  <PlayIcon className="h-4 w-4" />
                  <span className="mt-1 font-inter text-[9px] font-bold tracking-wider">VIDEO</span>
                </div>
              )}

              {isVideo && thumbSrc && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/35 text-white">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-pine-900/90 text-white shadow-sm">
                    <PlayIcon className="h-3 w-3 ml-0.5" />
                  </span>
                  <span className="mt-1 font-inter text-[8px] font-bold uppercase tracking-wider">
                    Video
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="min-w-0 flex-1 max-w-[390px]">
        {/* Desktop stage */}
        <div className="relative hidden aspect-[3/4] max-h-[500px] w-full overflow-hidden rounded-lg bg-[#fbfaf8] lg:block">
          {active.type === "video" ? (
            <div className="h-full w-full bg-black">
              <video
                ref={desktopVideoRef}
                key={active.src}
                src={active.src}
                poster={active.poster}
                controls
                autoPlay
                playsInline
                preload="metadata"
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <Image
              key={active.src}
              src={active.src}
              unoptimized={bypassOptimization(active.src)}
              alt={active.alt || "Product image"}
              fill
              preload
              sizes={sizes}
              className="object-cover object-top"
            />
          )}

          {count > 1 && (
            <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-between px-3 pointer-events-none">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous media"
                className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-pine-950 shadow transition-colors hover:bg-white cursor-pointer"
              >
                <Chevron direction="left" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next media"
                className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-pine-950 shadow transition-colors hover:bg-white cursor-pointer"
              >
                <Chevron direction="right" />
              </button>
            </div>
          )}

          <p className="absolute bottom-3 right-3 rounded-full bg-pine-950/70 px-2.5 py-1 font-inter text-[11px] tabular-nums text-white backdrop-blur-sm">
            {index + 1} / {count}
          </p>
        </div>

        {/* Mobile Media Stage with normal page scroll + swipe gestures */}
        <div className="w-full max-w-full overflow-hidden lg:hidden">
          {/* Main active image - normal aspect-[3/4] showing full saree */}
          <div
            className="relative mx-auto aspect-[3/4] w-full overflow-hidden rounded-lg bg-[#fbfaf8] shadow-xs select-none touch-pan-y"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {active.type === "video" ? (
              <div className="h-full w-full bg-black">
                <video
                  ref={mobileVideoRef}
                  key={active.src}
                  src={active.src}
                  poster={active.poster}
                  controls
                  autoPlay
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <Image
                key={active.src}
                src={active.src}
                unoptimized={bypassOptimization(active.src)}
                alt={active.alt || "Product image"}
                fill
                preload
                sizes={sizes}
                className="h-full w-full object-cover object-top"
                draggable={false}
              />
            )}

            {/* Left/Right navigation arrows */}
            {count > 1 && (
              <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-between px-2.5">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous image"
                  className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white shadow backdrop-blur-xs transition active:scale-95 cursor-pointer"
                >
                  <Chevron direction="left" />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next image"
                  className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white shadow backdrop-blur-xs transition active:scale-95 cursor-pointer"
                >
                  <Chevron direction="right" />
                </button>
              </div>
            )}

            {/* Slide counter pill */}
            <span className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-full bg-pine-950/70 px-2 py-0.5 font-inter text-[10px] font-medium tabular-nums text-white backdrop-blur-xs">
              {index + 1} / {count}
            </span>
          </div>

          {/* Mobile Thumbnails Grid - wraps to next line, zero horizontal scrolling */}
          {count > 1 && (
            <div className="mt-3 w-full">
              <div
                className="grid grid-cols-5 gap-2 sm:grid-cols-6"
                role="tablist"
                aria-label="Product media thumbnails"
              >
                {images.map((item, i) => {
                  const isVideo = item.type === "video";
                  const thumbSrc =
                    item.poster ||
                    (!isVideo && item.src && !/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(item.src) ? item.src : "");
                  const isSelected = i === index;

                  return (
                    <button
                      key={"mobile-thumb-" + (item.src || "") + i}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      aria-label={`View ${isVideo ? "video" : `photo ${i + 1}`}`}
                      onClick={() => goTo(i)}
                      className={`relative aspect-[3/4] w-full overflow-hidden rounded-md transition-all duration-150 cursor-pointer ${
                        isSelected
                          ? "border-2 border-spruce scale-[1.02] shadow-sm z-10 opacity-100"
                          : "border border-cream-border opacity-70 hover:opacity-100 hover:border-spruce/40"
                      }`}
                    >
                      {thumbSrc ? (
                        <Image
                          unoptimized={bypassOptimization(thumbSrc)}
                          src={thumbSrc}
                          alt=""
                          fill
                          fetchPriority="low"
                          sizes="(max-width: 1023px) calc(20vw - 10px), 80px"
                          className="object-cover object-top"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center bg-pine-950/10 text-pine-900">
                          <PlayIcon className="h-3.5 w-3.5" />
                          <span className="mt-0.5 font-inter text-[7.5px] font-bold">VIDEO</span>
                        </div>
                      )}

                      {isVideo && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 text-white">
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-pine-900/90 text-white shadow">
                            <PlayIcon className="h-2 w-2 ml-0.5" />
                          </span>
                          <span className="mt-0.5 font-inter text-[6.5px] font-bold uppercase tracking-wider">
                            Video
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Progress counter + hint */}
              <div className="mt-2 flex items-center justify-between px-0.5">
                <span className="font-inter text-[10.5px] text-muted">
                  Tap thumbnail or swipe image
                </span>
                <span className="font-inter text-[10.5px] font-semibold tabular-nums text-pine-900">
                  {index + 1} / {count}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
