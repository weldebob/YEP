import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { toLinks } from "../lib/answer.js";
import { SITE } from "../lib/site.js";

test("only listed pages become links, at most 2, no repeats", () => {
  const out = toLinks(["/services.html#netherlands", "https://evil.example", "/services.html#netherlands", "/index.html#start", "/about.html#story"]);
  assert.deepEqual(out.map((l) => l.url), ["/services.html#netherlands", "/index.html#start"]);
});

test("every listed page points at an anchor that exists", () => {
  for (const p of SITE.pages) {
    const [file, anchor] = p.path.slice(1).split("#");
    const html = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    if (anchor) assert.ok(html.includes(`id="${anchor}"`), p.path);
  }
});
