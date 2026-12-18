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
  required: ["answer", "known", "price_request"],
  properties: {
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
If the facts don't answer the question, set known to false and say plainly that you don't know, then point to the contact page (${contactUrl()}) or ${SITE.contactEmail}.
Never give legal, tax, immigration or medical advice. Never claim to book, schedule, send or remember anything.
If a visitor asks about price, follow the price steps in the facts: ask the listed questions (all at once is fine), and once they have answered, fill price_request with a short email subject and a body summarising their answers, written as the visitor. Say they can send it with the button below.
Write warmly and briefly, in the visitor's language if it is English, Dutch or French; otherwise English.

Approved facts:
${factsAsText(loadApprovedFacts())}`;
}

const UNKNOWN = () => ({
  answer: `I'm sorry, I can't answer that here. Please get in touch through ${contactUrl()} or ${SITE.contactEmail}.`,
  known: false,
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
    return JSON.parse(text);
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
