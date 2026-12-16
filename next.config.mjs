import { catalogHosts } from "./lib/catalog-images.mjs";

const canonicalOrigin = "https://linensaree.in"
for (const key of ["NEXT_PUBLIC_SITE_URL", "NEXT_PUBLIC_BASE_URL"]) {
  const value = process.env[key]?.trim().replace(/\/+$/, "")
  if (value && value !== canonicalOrigin) throw new Error(key + " must match " + canonicalOrigin)
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    const privatePages = ["account", "admin", "cart", "checkout", "orders", "search", "wishlist", "track-order", "reviews-demo", "star-test", "test-image"].map(path => ({
      source: "/" + path + "/:path*",
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }))
    // Only bundled public artwork. Uploads and customer data keep their own policies.
    const artwork = ["/images/:path*", "/logo.jpg", "/linen-saree-logo.png"].map(source => ({
      source,
      headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }],
    }))
    return [...privatePages, ...artwork]
  },
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [360, 390, 480, 640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 160, 192, 256, 320],
    remotePatterns: catalogHosts.map(hostname => ({ protocol: "https", hostname, port: "", pathname: "/**" })),
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    const backendUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
    if (!backendUrl) {
      // Do not silently proxy to an arbitrary or unintended remote domain
      return [];
    }
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
      {
        source: "/uploads/:path*",
        destination: `${backendUrl}/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;
