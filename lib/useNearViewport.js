"use client";

import { useCallback, useEffect, useState } from "react";

// Keep a section mounted once reached so scrolling back preserves local state.
export function useNearViewport(margin = "1000px 0px") {
  const [node, setNode] = useState(null);
  const [near, setNear] = useState(false);
  const reveal = useCallback(() => setNear(true), []);

  useEffect(() => {
    if (!node || near) return;
    if (!window.IntersectionObserver) {
      reveal();
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) reveal();
    }, { rootMargin: margin });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, near, margin, reveal]);

  return [setNode, near, reveal];
}
