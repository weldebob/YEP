// POST /api/move
//   {slots, step: "destination"|"timing"|"who"}  -> {good_to_know: {text, link} | null}
//   {slots}                                      -> the "Your adventure" page
// Read-only: nothing is stored or sent here. A visitor who wants their page by email uses /api/lead.
import Anthropic from "@anthropic-ai/sdk";
import { cleanSlots, goodToKnow, adventure } from "../lib/move.js";

const STEPS = new Set(["destination", "timing", "who", "employer"]);

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  const slots = cleanSlots(req.body?.slots);
  const step = req.body?.step;
  try {
    if (step !== undefined) {
      if (!STEPS.has(step)) return res.status(400).json({ error: "Unknown step" });
      return res.status(200).json({ good_to_know: await goodToKnow(slots, step) });
    }
    return res.status(200).json(await adventure(slots));
  } catch (error) {
    console.error("move failed", error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error);
    if (step !== undefined) return res.status(200).json({ good_to_know: null });
    return res.status(200).json(await adventure(slots, { personal: false }));
  }
}
