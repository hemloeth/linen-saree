export const site = {
  origin: "https://linensaree.com",
  brand: "House of Qalakari",
  logo: "/images/logo-mark.png",
  description: "Explore handwoven linen sarees, artisan weaves and festive collections from House of Qalakari.",
}

export function pageSeo(path, title, description = site.description, image = site.logo) {
  const url = site.origin + path
  const images = [new URL(image || site.logo, site.origin).href]
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, images, siteName: site.brand, locale: "en_IN", type: "website" },
    twitter: { card: "summary_large_image", title, description, images },
  }
}
