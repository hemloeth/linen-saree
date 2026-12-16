import { apiRequest } from "./client";

// Older marketing records refer to retired local banners. Keep remote media intact.
const bannerAliases = new Map([
  ["/images/celebrity-look.jpg", "/images/celebrity-linen-couture-banner.jpg"],
  ["/images/bridal-saree.jpg", "/images/festive-collection-hero.jpg"],
  ["/images/designer-saree.jpg", "/images/big-sale-banner.jpg"],
  ["/images/celebrity-collection.png", "/images/celebrity-star-banner.jpg"],
]);

function safeImage(value) {
  const src = typeof value === "string" ? value : value?.url || "";
  return bannerAliases.get(src) || src;
}

export async function fetchMerchandising() {
  const [categoryResponse, collectionResponse] = await Promise.allSettled([
    apiRequest("/api/category/allcategory"),
    apiRequest("/api/marketing-collections"),
  ]);

  return {
    categories:
      categoryResponse.status === "fulfilled"
        ? (categoryResponse.value.categories || []).map((item) => ({
            id: String(item._id),
            name: item.name,
            slug: (item.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
            image: safeImage(item.image),
            description: item.sortDesc || "",
          }))
        : [],
    collections:
      collectionResponse.status === "fulfilled"
        ? (collectionResponse.value.data || [])
            .filter((item) => item.key !== "none" && item.title2 !== "none")
            .map((item) => ({
              id: String(item.key || item._id),
              key: String(item.key || item._id),
              name: item.name || item.title2 || item.key,
              tagline: item.tagline || item.subtitle || item.title1 || "",
              image: safeImage(item.image),
              description: item.description || "",
            }))
        : [],
    errors: [categoryResponse, collectionResponse]
      .filter((x) => x.status === "rejected")
      .map((x) => x.reason?.message || "Unable to fetch collections"),
  };
}
