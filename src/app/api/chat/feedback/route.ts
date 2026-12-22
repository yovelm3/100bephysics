import { type NextRequest } from "next/server";
import { apiUser, bad, PART_ID_RE } from "@/lib/exercise-api";

/** The feedback at the end of a chat: what to improve and what to keep. The owner may reward it with a video request. */
export async function POST(request: NextRequest) {
  const user = await apiUser();
  if (!user) return bad(401, "unauthenticated");
  let body: { exerciseId?: unknown; improve?: unknown; keep?: unknown };
  try {
    body = await request.json();
  } catch {
    return bad(400, "bad json");
  }
  const { exerciseId } = body;
  const improve = typeof body.improve === "string" ? body.improve.slice(0, 2000) : "";
  const keep = typeof body.keep === "string" ? body.keep.slice(0, 2000) : "";
  if (typeof exerciseId !== "string" || !PART_ID_RE.test(exerciseId)) return bad(400, "bad exercise");
  if (!improve.trim() && !keep.trim()) return bad(400, "empty");
  const { error } = await user.supabase.rpc("submit_chat_feedback", { p_exercise: exerciseId, p_improve: improve, p_keep: keep });
  if (error) return bad(error.message.includes("too many") ? 429 : 403, "refused");
  return Response.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
}
