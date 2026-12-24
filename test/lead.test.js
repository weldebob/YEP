import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cleanLead, visitorEmail, ownerEmail } from "../lib/lead.js";
import { cleanSlots } from "../lib/move.js";

const slots = cleanSlots({ destination: "nl", city: "the-hague", timing: "3-6", who: ["partner", "kids"], kids_ages: "8 and 11", needs: ["schools"] });

test("cleanLead accepts a normal address and rejects junk", () => {
  assert.equal(cleanLead({ email: " ann@example.nl " }).email, "ann@example.nl");
  for (const bad of ["", "ann", "ann@x", "a b@x.nl", "<a@x.nl>", "a@x.nl,b@y.nl"]) assert.equal(cleanLead({ email: bad }).email, null, bad);
  assert.equal(cleanLead({ email: "a@x.nl", name: "Ann\r\nBcc: evil" }).name, "Ann  Bcc: evil");
});

test("visitor email is built from the answers only and escapes HTML", () => {
  const lead = cleanLead({ email: "a@x.nl", name: "<b>Ann</b>" }); // < and > are stripped from names
  const m = visitorEmail(slots, lead);
  assert.match(m.subject, /^Your overview from Your Expat Partner: /);
  assert.ok(!m.html.includes("<b>"));
  assert.ok(m.text.startsWith("Hi b Ann /b,"));
  assert.ok(m.text.includes("8 and 11"));
  assert.ok(!/@yourexpatpartner/.test(m.text));
});

test("owner email names the visitor and their answers", () => {
  const m = ownerEmail(slots, cleanLead({ email: "a@x.nl", name: "Ann" }));
  assert.ok(m.subject.includes("Ann"));
  assert.ok(m.text.includes("Ann <a@x.nl>"));
  assert.ok(m.text.includes("only asked for the overview"));
});

test("no page shows an email address", () => {
  for (const f of ["index.html", "contact.html", "about.html", "services.html", "move.html", "ask.html", "js/main.js", "js/move.js", "js/ask.js"]) {
    assert.ok(!/yourexpatpartner\.(com|us)\b[^/"]*@|@yourexpatpartner/.test(readFileSync(new URL("../" + f, import.meta.url), "utf8")), f);
  }
});

test("email links point at the live .com site", () => {
  const m = visitorEmail(slots, cleanLead({ email: "a@x.nl" }));
  assert.ok(m.text.includes("https://www.yourexpatpartner.com/"));
  assert.ok(!m.text.includes("yourexpatpartner.us"));
});

test("visitor email subject doesn't repeat 'Your move'", () => {
  const m = visitorEmail(slots, cleanLead({ email: "a@b.co" }));
  assert.ok(!/Your move:.*Your move/i.test(m.subject), m.subject);
});

test("contact is opt-in and the owner note says so", () => {
  assert.equal(cleanLead({ email: "a@x.nl" }).wantsContact, false);
  const yes = ownerEmail(slots, cleanLead({ email: "a@x.nl", wantsContact: true }));
  assert.match(yes.text, /reach out personally/);
  const no = visitorEmail(slots, cleanLead({ email: "a@x.nl" }));
  assert.ok(!/will reach out personally/.test(no.text));
});
