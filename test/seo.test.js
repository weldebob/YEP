import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (f) => readFileSync(new URL(f, root), "utf8");
const pages = readdirSync(root).filter((f) => f.endsWith(".html"));
const BASE = "https://www.yourexpatpartner.com";

test("robots.txt allows crawling and points at the sitemap", () => {
  const robots = read("robots.txt");
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Allow: \/$/m);
  assert.ok(robots.includes(`Sitemap: ${BASE}/sitemap.xml`));
});

test("sitemap lists every indexable page, and only pages that exist", () => {
  const locs = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  for (const loc of locs) {
    const file = loc === `${BASE}/` ? "index.html" : loc.slice(BASE.length + 1);
    assert.ok(existsSync(new URL(file, root)), `${loc} has no file`);
  }
  for (const f of pages) {
    const html = read(f);
    const url = f === "index.html" ? `${BASE}/` : `${BASE}/${f}`;
    if (!html.includes('name="robots" content="noindex')) assert.ok(locs.includes(url), `${f} missing from sitemap`);
  }
});

for (const f of pages) {
  test(`${f}: canonical, link preview and structured data`, () => {
    const html = read(f);
    const url = f === "index.html" ? `${BASE}/` : `${BASE}/${f}`;
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`), "canonical");
    for (const p of ["og:title", "og:description", "og:url", "og:image"]) assert.ok(html.includes(`property="${p}"`), p);
    const img = html.match(/property="og:image" content="([^"]+)"/)[1];
    assert.ok(existsSync(new URL(img.slice(BASE.length + 1), root)), "og:image file exists");
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.ok(blocks.length >= 1, "has JSON-LD");
    for (const [, json] of blocks) {
      const data = JSON.parse(json);
      const text = JSON.stringify(data);
      assert.ok(!/"email"|"telephone"|"address"/.test(text), "no email, phone or street address in structured data");
      assert.ok(data["@graph"].some((n) => n["@type"] === "ProfessionalService"), "names the business");
    }
  });
}
