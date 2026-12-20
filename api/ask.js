// POST /api/ask  {messages: [{role, content}, ...], context?}
//   -> {answer, known, links, snippets, follow_ups, price_request, contact_url, contact_email}
import Anthropic from "@anthropic-ai/sdk";
import { answer, cleanHistory } from "../lib/answer.js";
import { SITE, contactUrl } from "../lib/site.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  const history = cleanHistory(req.body?.messages ?? [{ role: "user", content: req.body?.question }]);
  if (!history) return res.status(400).json({ error: "Send messages ending with the visitor's question" });

  const extra = { contact_url: contactUrl() };
  try {
    return res.status(200).json({ ...(await answer(history, req.body?.context)), ...extra });
  } catch (error) {
    const status = error instanceof Anthropic.RateLimitError ? 429 : 502;
    console.error("ask failed", error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error);
    return res.status(status).json({
      answer: `Sorry, I can't answer right now. Answer the four quick questions at ${contactUrl()} and leave your email at the end, and Leontien will reach out.`,
      known: false,
      links: [],
      snippets: [],
      follow_ups: [],
      price_request: null,
      ...extra,
    });
  }
}
