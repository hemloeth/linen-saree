import { site } from "@/lib/site"
import { apiRequest } from "@/lib/api/client"

export const dynamic = "force-dynamic"

const publicPaths = [
  "/", "/about", "/blog", "/categories", "/collections", "/best-sellers", "/contact",
  "/faq", "/privacy", "/returns", "/shipping", "/size-guide", "/terms", "/video-collection",
  "/why-choose-us", "/shop", "/collections/fabric", "/collections/occasion",
]

// One public URL list per storefront process. Concurrent crawls share the
// same work. Never keep failed builds, customer data or stock in this cache.
let pending
let expiresAt = 0

export default function sitemap() {
  if (pending && (!expiresAt || Date.now() < expiresAt)) return pending
  expiresAt = 0
  pending = buildSitemap().then(rows => {
    if (rows.length <= 10000) expiresAt = Date.now() + 60000
    else pending = undefined
    return rows
  }, error => {
    pending = undefined
    throw error
  })
  return pending
}

async function buildSitemap() {
  const paths = new Set(publicPaths)
  const get = (path) => apiRequest(path)
  const [categories, collections, posts] = await Promise.all([
    get("/api/category/allcategory"), get("/api/marketing-collections"), get("/api/blog/allblogs"),
  ])
  for (const row of categories.categories) {
    const slug = row.name?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
    if (slug) paths.add("/categories/" + slug)
  }
  for (const row of collections.data) {
    if (row.key && row.key !== "none" && /^[a-z0-9-]+$/.test(row.key)) paths.add("/collections/" + row.key)
  }
  for (const row of posts.blogs) {
    if (/^[a-f0-9]{24}$/i.test(row._id)) paths.add("/blog/" + row._id)
  }
  let after = ""
  do {
    const result = await get("/api/product/sitemap-keys" + (after ? "?after=" + after : ""))
    if (!Array.isArray(result.items) || (result.next !== null &&
      (typeof result.next !== "string" || !/^[a-f0-9]{24}$/.test(result.next) || result.next <= after))) {
      throw Error("Invalid product sitemap page")
    }
    for (const item of result.items) {
      const key = item
      if (key && key !== "." && key !== "..") paths.add("/product/" + encodeURIComponent(key))
    }
    after = result.next || ""
  } while (after)
  return Array.from(paths, path => ({ url: site.origin + path }))
}
