import assert from "node:assert/strict";
import test from "node:test";
import config from "../next.config.mjs";
import { bypassOptimization } from "../lib/catalog-images.mjs";

test("public catalog images match the Next image config", () => {
  const patterns = config.images.remotePatterns;
  assert.equal(patterns.length, 3);
  for (const { hostname } of patterns) {
    assert.equal(bypassOptimization("https://" + hostname + "/shop/weave.jpg"), false);
    assert.equal(bypassOptimization("https://" + hostname + "/shop/weave.jpg?version=1"), true);
    assert.equal(bypassOptimization("https://" + hostname + ".example.invalid/shop.jpg"), true);
    assert.equal(bypassOptimization("http://" + hostname + "/shop.jpg"), true);
  }
  assert.equal(bypassOptimization("/images/hero-1.png"), false);
  assert.equal(bypassOptimization("https://images.example.invalid/shop.jpg"), true);
  assert.equal(bypassOptimization("https://res.cloudinary.com/shop.svg"), true);
});
