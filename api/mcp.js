// Read-only MCP server (Streamable HTTP, stateless, JSON responses) at /mcp.
// Lets people's own assistants (Claude, ChatGPT, ...) read the approved facts.
// It exposes no tool that books, sends or changes anything.

import { loadApprovedFacts, factsAsText } from "../lib/facts.js";
import { SITE, contactUrl } from "../lib/site.js";

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];

const TOOLS = [
  {
    name: "get_facts",
    title: `${SITE.name}: approved facts`,
    description:
      `Returns the facts ${SITE.name} has approved about its services, where it works, how to start, pricing and contact. ` +
      "Answer only from these facts; if something isn't covered, say you don't know and give the contact page. " +
      "Optional topic filters by section name or word (for example: Netherlands, schools, pricing, contact).",
    inputSchema: {
      type: "object",
      properties: { topic: { type: "string", description: "Optional word to filter on." } },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "get_pages",
    title: `${SITE.name}: pages to read more`,
    description: `Pages on the ${SITE.name} website, each with what it covers, so you can point the person to the right one.`,
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "get_contact",
    title: `${SITE.name}: how to get in touch`,
    description: `How to contact ${SITE.name}. This server cannot send messages or book anything; the person contacts them directly.`,
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
];

function callTool(name, args = {}) {
  if (name === "get_facts") {
    let facts = loadApprovedFacts();
    const topic = typeof args.topic === "string" ? args.topic.trim().toLowerCase() : "";
    if (topic) {
      const hits = facts.filter((f) => (f.section + " " + f.text).toLowerCase().includes(topic));
      if (hits.length) facts = hits;
    }
    return factsAsText(facts) + `\n\nAnything not listed: say you don't know and point to ${contactUrl()}.`;
  }
  if (name === "get_pages") {
    return SITE.pages.map((p) => `- ${p.label}: ${SITE.baseUrl}${p.path} (${p.about})`).join("\n");
  }
  if (name === "get_contact") {
    return `To get in touch: answer the four quick questions at ${contactUrl()} and leave your email at the end; Leontien reaches out personally.\nNo email address or phone number is published.`;
  }
  return null;
}

function handle(msg) {
  const { id, method, params } = msg;
  const ok = (result) => ({ jsonrpc: "2.0", id, result });
  const fail = (code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });

  switch (method) {
    case "initialize": {
      const asked = params?.protocolVersion;
      return ok({
        protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "yep-answers", title: `${SITE.name} answers`, version: "1.0.0" },
        instructions: `Read-only facts about ${SITE.name}. Answer only from get_facts; never invent prices, places or advice.`,
      });
    }
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: TOOLS });
    case "tools/call": {
      const text = callTool(params?.name, params?.arguments);
      if (text === null) return fail(-32602, `Unknown tool: ${params?.name}`);
      return ok({ content: [{ type: "text", text }], isError: false });
    }
    default:
      return fail(-32601, `Method not found: ${method}`);
  }
}

export default function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "content-type, mcp-protocol-version, mcp-session-id");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method === "GET") return res.status(405).json({ error: "This MCP server only answers POST (no event stream)." });
  if (req.method !== "POST") return res.status(405).end();

  const body = req.body;
  const batch = Array.isArray(body) ? body : [body];
  const replies = batch.filter((m) => m && m.id !== undefined && m.method).map(handle);
  if (!replies.length) return res.status(202).end(); // notifications only
  return res.status(200).json(Array.isArray(body) ? replies : replies[0]);
}
