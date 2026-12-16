import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Exercise the actual module with a fake transport and clock, including
// the same key construction and normalization used by the shop.
function catalogue(request, clock) {
  const source = readFileSync(new URL("../lib/api/products.js", import.meta.url), "utf8")
    .replace(/^import .* from .*client.*$/m, "")
    .replace(/^export default productsApi;?/m, "")
    .replace(/^export /gm, "");
  return new Function("apiRequest", "Date", source + "\nreturn productsApi")(request, clock);
}

test("catalogue deduplicates, bounds retained pages and expires even hot entries", async () => {
  let now = 0;
  const urls = [];
  const { fetchPaginatedProducts: page } = catalogue(async path => {
    urls.push(path);
    return { products: [{ _id: "1", name: "Linen", galleryImages: [{ url: "/a" }] }] };
  }, { now: () => now });
  const [a, b] = await Promise.all([page(), page()]);
  assert.equal(a, b);
  assert.equal(urls.length, 1);
  assert.match(urls[0], /view=cards/);
  assert.deepEqual(a.products[0].gallery, ["/a"]);
  for (let i = 2; i <= 12; i++) await page({ page: i });
  await page();
  await page({ page: 13 });
  await page();
  assert.equal(urls.length, 13);
  await page({ page: 2 });
  assert.equal(urls.length, 14);
  now = 60000;
  await page();
  assert.equal(urls.length, 15);
  await page({ fullData: true });
  assert.doesNotMatch(urls.at(-1), /view=cards/);
});

test("rejected catalogue reads can be retried immediately", async () => {
  let calls = 0;
  const { fetchPaginatedProducts: page } = catalogue(async () => {
    if (++calls === 1) throw new Error("offline");
    return { products: [] };
  }, Date);
  await assert.rejects(page(), /offline/);
  assert.deepEqual((await page()).products, []);
  assert.equal(calls, 2);
});

test("card lookups send IDs as JSON in batches of twenty", async () => {
  const calls = [];
  const api = catalogue(async (url, options) => {
    calls.push([url, options.method, options.body]);
    return { products: [] };
  }, Date);
  const ids = Array.from({ length: 21 }, (_, i) => String(i));
  await api.fetchProductCardsByIds(ids);
  assert.deepEqual(calls, [ids.slice(0, 20), ids.slice(20)].map(chunk =>
    ["/api/product/cards-by-ids", "POST", JSON.stringify({ ids: chunk })]));
});
