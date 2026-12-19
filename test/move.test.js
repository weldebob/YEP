import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cleanSlots, adventureCards, priceEmail, describeText, fallbackHeadline, noteLink } from "../lib/move.js";
import { toSnippets } from "../lib/answer.js";
import { SITE, MOVE } from "../lib/site.js";

const HELD = /KLM|OMP|Ortec/i;

test("snippets only point at real site pages and never name held clients", () => {
  const paths = new Set(SITE.pages.map((p) => p.path));
  for (const s of SITE.snippets) {
    assert.ok(paths.has(s.url), `${s.id} -> ${s.url}`);
    assert.doesNotMatch(`${s.title} ${s.excerpt}`, HELD);
  }
});

test("toSnippets drops unknown ids and duplicates", () => {
  const out = toSnippets(["schools", "made-up", "schools", "housing"]);
  assert.deepEqual(out.map((s) => s.id), ["schools", "housing"]);
  assert.equal(out[0].excerpt, SITE.snippets.find((s) => s.id === "schools").excerpt);
});

test("cleanSlots keeps only known answers", () => {
  const s = cleanSlots({ destination: "mars", city: "the-hague", timing: "soon", who: ["kids", "dog"], kids_ages: "x".repeat(99), needs: ["schools", "<script>"] });
  assert.equal(s.destination, null);
  assert.equal(s.city, null); // city only goes with the Netherlands
  assert.deepEqual(s.who, ["kids"]);
  assert.equal(s.kids_ages.length, 40);
  assert.deepEqual(s.needs, ["schools"]);
});

test("Your adventure cards follow the visitor's needs and destination", () => {
  const nl = adventureCards(cleanSlots({ destination: "nl", city: "the-hague", who: ["partner", "kids"], needs: ["schools", "housing"] }));
  assert.deepEqual(nl.cards.map((c) => c.id), ["schools", "housing"]);
  assert.deepEqual(nl.extras.map((c) => c.id), ["nl-hague", "nl-bsn-digid", "nl-huisarts"]);
  const atl = adventureCards(cleanSlots({ destination: "atlanta" }));
  assert.deepEqual(atl.extras.map((c) => c.id), ["atlanta"]);
  const emp = adventureCards(cleanSlots({ destination: "nl", employer: { count: "few", services: ["home"] } }));
  assert.deepEqual(emp.cards.map((c) => c.id), ["employers"]);
  assert.equal(emp.extras[0].id, "nl-hague");
});

test("the budget email is built from the answers, never invented", () => {
  const slots = cleanSlots({ destination: "nl", timing: "3-6", who: ["me"], needs: ["healthcare"] });
  const mail = priceEmail(slots);
  assert.match(mail.subject, /The Netherlands/);
  assert.ok(mail.body.includes(describeText(slots)));
  assert.match(mail.body, /In 3 to 6 months/);
  assert.match(mail.body, /employer arranging/);
  assert.equal(fallbackHeadline(slots), "Your move to the Netherlands.");
});

test("the browser's answer options match the server's", () => {
  const js = readFileSync(new URL("../js/move.js", import.meta.url), "utf8");
  const block = js.match(/const OPTIONS = (\{[\s\S]*?\});\n\/\* END OPTIONS \*\//)[1];
  const client = JSON.parse(block);
  const server = { ...MOVE, needs: Object.fromEntries(Object.entries(MOVE.needs).map(([k, v]) => [k, v.label])) };
  assert.deepEqual(client, server);
});

test("a Netherlands-to-US note links to the families page, not the Netherlands one", () => {
  assert.equal(noteLink(cleanSlots({ destination: "nl-us" }), "/services.html#netherlands"), "/services.html#families");
  assert.equal(noteLink(cleanSlots({ destination: "nl" }), "/services.html#netherlands"), "/services.html#netherlands");
});
