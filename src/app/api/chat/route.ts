import { type NextRequest } from "next/server";
import { askGemini, cleanTurns, type PartContext } from "@/lib/chat/assistant";
import { apiUser, bad, PART_ID_RE } from "@/lib/exercise-api";

/**
 * The question helper (owner, 2026-12-22). A signed-in user who may open the exercise sends the conversation so far
 * (kept only in the browser, never stored) and gets one reply. Each message takes one of the day's 30 (chat_take).
 */
export async function POST(request: NextRequest) {
  const user = await apiUser();
  if (!user) return bad(401, "unauthenticated");
  let body: { partId?: unknown; turns?: unknown };
  try {
    body = await request.json();
  } catch {
    return bad(400, "bad json");
  }
  const { partId } = body;
  if (typeof partId !== "string" || !PART_ID_RE.test(partId)) return bad(400, "bad part");
  const turns = cleanTurns(body.turns);
  if (!turns) return bad(400, "bad turns");

  const { data: ctx, error } = await user.supabase.rpc("chat_context", { p_part: partId });
  if (error || !ctx) return bad(403, "not allowed");
  if (!process.env.GEMINI_API_KEY) return Response.json({ error: "config" }, { status: 503 });

  const { data: left, error: takeError } = await user.supabase.rpc("chat_take", { p_part: partId });
  if (takeError) return bad(403, "not allowed");
  if (typeof left !== "number" || left < 0) return Response.json({ error: "limit" }, { status: 429, headers: { "Cache-Control": "private, no-store" } });

  const reply = await askGemini(ctx as PartContext, turns);
  // the admin sees Google's own reason, to fix the setup; students see only a friendly line
  if (!reply.ok) return Response.json({ error: reply.reason, left, ...(user.profile.role === "admin" && reply.detail ? { detail: reply.detail } : {}) }, { status: reply.reason === "busy" ? 503 : 502, headers: { "Cache-Control": "private, no-store" } });
  return Response.json({ text: reply.text, left }, { headers: { "Cache-Control": "private, no-store" } });
}
