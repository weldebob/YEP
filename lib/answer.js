// Answering core: one question in, one answer out, from approved facts only.
// Read-only by design: it never books, sends or stores anything.

import Anthropic from "@anthropic-ai/sdk";
import { loadApprovedFacts, factsAsText } from "./facts.js";
import { SITE, contactUrl } from "./site.js";

const client = new Anthropic();
const MODEL = process.env.ASK_MODEL || "claude-opus-5-5";

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["answer", "known", "links", "price_request"],
  properties: {
    links: {
      type: "array",
      description: "Up to 2 places on the site that answer the question best, most relevant first. Empty if none fits.",
      items: { type: "string", enum: SITE.pages.map((p) => p.path) },
    },
    answer: { type: "string", description: "The reply shown to the visitor, plain text, at most about 120 words." },
    known: { type: "boolean", description: "False when the facts don't cover the question." },
    price_request: {
      description: "Only once the visitor has answered the price questions: the message they can send. Otherwise null.",
      anyOf: [
        { type: "null" },
        {
          type: "object",
          additionalProperties: false,
          required: ["subject", "body"],
          properties: { subject: { type: "string" }, body: { type: "string" } },
        },
      ],
    },
  },
};

function systemPrompt() {
  return `You answer visitors' questions for ${SITE.name}, on its website.

Use ONLY the approved facts below. Do not add anything from general knowledge: no names of places, prices, laws, rules, timelines or advice that the facts don't state.
If the facts don't answer the question, set known to false, say plainly that you don't know, suggest getting in touch at ${SITE.contactEmail}, and put ${SITE.contactPath} in links.
Never give legal, tax, immigration or medical advice. Never claim to book, schedule, send or remember anything.
In links, pick up to 2 site pages from the list below that best answer the question (empty if none fits). Don't put URLs in the answer text itself.
If a visitor asks about price, follow the price steps in the facts: ask the listed questions (all at once is fine), and once they have answered, fill price_request with a short email subject and a body summarising their answers, written as the visitor. Say they can send it with the button below.
Write warmly and briefly, in the visitor's language if it is English, Dutch or French; otherwise English.

Site pages you may link to:
${SITE.pages.map((p) => `- ${p.path}: ${p.label} (${p.about})`).join("\n")}

Approved facts:
${factsAsText(loadApprovedFacts())}`;
}

const UNKNOWN = () => ({
  answer: `I'm sorry, I can't answer that here. Please get in touch through ${contactUrl()} or ${SITE.contactEmail}.`,
  known: false,
  links: [],
  price_request: null,
});

// history: [{role: "user"|"assistant", content: string}], last one is the new question.
export async function answer(history) {
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
    system: systemPrompt(),
    messages: history,
  });
  if (response.stop_reason === "refusal" || response.stop_reason === "max_tokens") return UNKNOWN();
  const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  try {
    const out = JSON.parse(text);
    out.links = toLinks(out.links);
    return out;
  } catch {
    return UNKNOWN();
  }
}

export function cleanHistory(raw) {
  if (!Array.isArray(raw)) return null;
  const msgs = raw
    .slice(-12)
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return null;
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  return msgs;
}

// Turn page paths into {label, url}; anything not in the site's page list is dropped.
export function toLinks(paths) {
  const seen = new Set();
  return (Array.isArray(paths) ? paths : [])
    .map((path) => SITE.pages.find((p) => p.path === path))
    .filter((p) => p && !seen.has(p.path) && seen.add(p.path))
    .slice(0, 2)
    .map((p) => ({ label: p.label, url: p.path }));
}
