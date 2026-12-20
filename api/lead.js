// POST /api/lead  {email, name?, wantsEstimate?, slots, website?}  -> {ok: true} | {error}
// Sends the visitor their page and tells the owner someone is interested.
// Sending is set up in Vercel settings: RESEND_API_KEY, LEAD_FROM (a sender on a verified domain)
// and LEAD_NOTIFY_TO (where the owner's notices go; comma-separated for more than one).
// Nothing is stored here; the two emails are the only record.
import { cleanSlots } from "../lib/move.js";
import { cleanLead, visitorEmail, ownerEmail } from "../lib/lead.js";

async function send(msg) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.LEAD_FROM, ...msg }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  const body = req.body || {};
  if (body.website) return res.status(200).json({ ok: true }); // a bot filled the hidden field
  const lead = cleanLead(body);
  if (!lead.email) return res.status(400).json({ error: "bad_email" });
  const { RESEND_API_KEY, LEAD_FROM, LEAD_NOTIFY_TO } = process.env;
  if (!RESEND_API_KEY || !LEAD_FROM || !LEAD_NOTIFY_TO) return res.status(503).json({ error: "not_configured" });
  const slots = cleanSlots(body.slots);
  const owners = LEAD_NOTIFY_TO.split(",").map((s) => s.trim()).filter(Boolean);
  try {
    // The owner's notice goes first: if anything fails after it, the lead is still not lost.
    await send({ to: owners, reply_to: lead.email, ...ownerEmail(slots, lead) });
    await send({ to: [lead.email], reply_to: owners[0], ...visitorEmail(slots, lead) });
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("lead send failed", error.message);
    return res.status(502).json({ error: "send_failed" });
  }
}
