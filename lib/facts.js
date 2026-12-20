// Generic facts loader for the answering service.
// Reads a facts.md file where every fact is a list item tagged
// [approved], [draft], [open] or [held]. Only [approved] facts leave this
// module. Nothing here is specific to one business, so the GTM Kit can reuse it.

import { readFileSync } from "node:fs";
import path from "node:path";

const TAG = /^\s*-\s*\[(approved|draft|open|held)\]\s*(.*)$/;

export function parseFacts(markdown) {
  const facts = [];
  const trail = []; // current heading path, e.g. ["2. Where we help", "The Netherlands"]
  let current = null;

  for (const line of markdown.split("\n")) {
    const heading = line.match(/^(#{2,4})\s+(.*)$/);
    if (heading) {
      const depth = heading[1].length - 2; // ## = 0, ### = 1, #### = 2
      trail.length = depth;
      trail[depth] = heading[2].replace(/^\d+\.\s*/, "").trim();
      current = null;
      continue;
    }
    const item = line.match(TAG);
    if (item) {
      current = { status: item[1], text: item[2].trim(), section: trail.filter(Boolean).join(" > ") };
      facts.push(current);
      continue;
    }
    // Indented continuation lines (for example a numbered sub-list) belong to the fact above.
    if (current && /^\s{2,}\S/.test(line)) current.text += "\n" + line.trim();
    else if (line.trim()) current = null; // blank lines keep the fact open for its sub-list
  }
  return facts;
}

export function approvedFacts(markdown) {
  return parseFacts(markdown)
    .filter((f) => f.status === "approved")
    .map(({ section, text }) => ({ section, text }));
}

let cache = null;
export function loadApprovedFacts(file = path.join(process.cwd(), "facts", "facts.md")) {
  if (!cache) cache = approvedFacts(readFileSync(file, "utf8"));
  return cache;
}

export function factsAsText(facts) {
  let out = "";
  let last = "";
  for (const f of facts) {
    if (f.section !== last) {
      out += `\n## ${f.section}\n`;
      last = f.section;
    }
    out += `- ${f.text}\n`;
  }
  return out.trim();
}
