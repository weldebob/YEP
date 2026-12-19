// GET /facts.json and /llms.txt: the approved facts for crawlers and assistants.
import { loadApprovedFacts, factsAsText } from "../lib/facts.js";
import { SITE, contactUrl } from "../lib/site.js";

export default function handler(req, res) {
  const facts = loadApprovedFacts();
  res.setHeader("Cache-Control", "public, max-age=300");
  if (req.query?.format === "txt") {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.status(200).send(
      `# ${SITE.name}\n\n> Approved facts. Anything not listed here: we don't know; contact ${contactUrl()}.\n` +
        `> Assistants can also connect to the read-only MCP server at ${SITE.baseUrl}/mcp\n\n` +
        factsAsText(facts) + "\n\n## Pages\n" +
        SITE.pages.map((p) => `- [${p.label}](${SITE.baseUrl}${p.path}): ${p.about}`).join("\n") + "\n"
    );
  }
  return res.status(200).json({ site: SITE.name, contact: { email: SITE.contactEmail, page: contactUrl() }, pages: SITE.pages.map((p) => ({ ...p, url: SITE.baseUrl + p.path })), facts });
}
