import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseFacts, approvedFacts } from "../lib/facts.js";

const md = readFileSync(new URL("../facts/facts.md", import.meta.url), "utf8");

test("only approved facts are served", () => {
  const served = approvedFacts(md).map((f) => f.text).join("\n");
  for (const f of parseFacts(md).filter((f) => f.status !== "approved")) {
    assert.ok(!served.includes(f.text), `not approved but served: ${f.text}`);
  }
});

test("held client names never reach the served facts", () => {
  const served = approvedFacts(md).map((f) => f.text).join("\n");
  for (const name of ["KLM", "OMP", "Ortec"]) assert.ok(!served.includes(name), name);
});

test("contact email is the confirmed one", () => {
  const served = approvedFacts(md).map((f) => f.text).join("\n");
  assert.ok(served.includes("info@yourexpatpartner.com"));
  assert.ok(!served.includes("hello@yourexpatpartner.us"));
});

test("price questions stay attached to their fact", () => {
  const price = approvedFacts(md).find((f) => f.text.startsWith("How the assistant handles a price question"));
  assert.ok(price.text.includes("5. Is your employer"));
});
