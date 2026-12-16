// Public catalog media only. Preserve direct loading for unknown hosts,
// signed URLs and non-HTTPS feeds that the Next optimizer cannot serve.
export const catalogHosts = [
  "pub-f54fad280ec34c659747cdd738e55b2d.r2.dev",
  "res.cloudinary.com",
  "sareeghar.com",
];

export function bypassOptimization(src) {
  if (typeof src !== "string" || !/^https?:/i.test(src)) return false;
  try {
    const url = new URL(src);
    return url.protocol !== "https:" || !!url.port || !!url.username || !!url.password ||
      !!url.search || !catalogHosts.includes(url.hostname) || /\.(svg|gif)$/i.test(url.pathname);
  } catch {
    return true;
  }
}
