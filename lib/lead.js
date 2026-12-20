// A visitor leaves their email at the end of the questions: they get their page by email,
// and the owner gets a note so she can reach out. Both emails are built here, in code,
// from the visitor's cleaned answers only. Nothing the browser sends as text goes into them,
// so this can't be used to mail arbitrary content to strangers.

import { SITE } from "./site.js";
import { describe, adventureCards, fallbackHeadline, priceEmail } from "./move.js";

const EMAIL_RE = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;]{1,190}\.[a-z]{2,24}$/i;

export function cleanLead(raw = {}) {
  const email = typeof raw.email === "string" ? raw.email.trim() : "";
  const name = typeof raw.name === "string" ? raw.name.replace(/[\r\n<>]/g, " ").trim().slice(0, 80) : "";
  return { email: EMAIL_RE.test(email) ? email : null, name, wantsEstimate: raw.wantsEstimate !== false };
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const abs = (url) => (url.startsWith("http") ? url : SITE.baseUrl + url);

export function visitorEmail(slots, lead) {
  const { cards, extras } = adventureCards(slots);
  const headline = fallbackHeadline(slots);
  const hi = lead.name ? `Hi ${lead.name},` : "Hi,";
  const answers = describe(slots);
  const text = [
    hi, "",
    "Thanks for telling us about your move. Here is your page, as promised.", "",
    headline, "",
    ...cards.map((c) => `${c.title}\n${c.excerpt}\n${abs(c.url)}\n`),
    ...(extras.length ? ["Also good to know:", ...extras.map((c) => `- ${c.title}: ${abs(c.url)}`), ""] : []),
    "What you told us:", ...answers.map(([k, v]) => `- ${k}: ${v}`), "",
    "Leontien will reach out personally within a couple of days. You can reply to this email in the meantime.", "",
    `Your Expat Partner\n${SITE.baseUrl}`,
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;color:#1f3640;line-height:1.5">
<p>${esc(hi)}</p><p>Thanks for telling us about your move. Here is your page, as promised.</p>
<h1 style="font-family:Georgia,serif;font-size:24px">${esc(headline)}</h1>
${cards.map((c) => `<div style="border:1px solid #e3ddd3;border-radius:12px;padding:14px 16px;margin:0 0 10px"><strong>${esc(c.title)}</strong><br>${esc(c.excerpt)}<br><a href="${esc(abs(c.url))}" style="color:#b5532f">Read more</a></div>`).join("")}
${extras.length ? `<p><strong>Also good to know:</strong> ${extras.map((c) => `<a href="${esc(abs(c.url))}" style="color:#b5532f">${esc(c.title)}</a>`).join(" · ")}</p>` : ""}
<p><strong>What you told us</strong></p><ul>${answers.map(([k, v]) => `<li>${esc(k)}: ${esc(v)}</li>`).join("")}</ul>
<p>Leontien will reach out personally within a couple of days. You can reply to this email in the meantime.</p>
<p>Your Expat Partner<br><a href="${esc(SITE.baseUrl)}" style="color:#b5532f">${esc(SITE.baseUrl.replace(/^https?:\/\//, ""))}</a></p></div>`;
  return { subject: `Your page from Your Expat Partner: ${headline.replace(/\.$/, "")}`, text, html };
}

export function ownerEmail(slots, lead) {
  const who = lead.name ? `${lead.name} <${lead.email}>` : lead.email;
  const estimate = priceEmail(slots);
  const text = [
    `Someone is interested: ${who}`, "",
    lead.wantsEstimate ? "They'd like a budget estimate." : "They didn't ask for a budget estimate.", "",
    "Their answers:", ...describe(slots).map(([k, v]) => `- ${k}: ${v}`), "",
    "They were sent their page by email. Reply to this email to answer them directly.", "",
    "For reference, the budget request as they'd have written it:", "", estimate.body,
  ].join("\n");
  return { subject: `New interest from the website: ${lead.name || lead.email}`, text };
}
