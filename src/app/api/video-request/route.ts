import { type NextRequest } from "next/server";
import { apiUser, bad, PART_ID_RE } from "@/lib/exercise-api";

/** Spends one earned credit: asks the author for a recorded solution video of this exercise. */
export async function POST(request: NextRequest) {
  const user = await apiUser();
  if (!user) return bad(401, "unauthenticated");
  let exerciseId: unknown;
  try {
    exerciseId = (await request.json())?.exerciseId;
  } catch {
    return bad(400, "bad json");
  }
  if (typeof exerciseId !== "string" || !PART_ID_RE.test(exerciseId)) return bad(400, "bad exercise");
  const { error } = await user.supabase.rpc("request_solution_video", { p_exercise: exerciseId });
  if (error) return bad(error.message.includes("no credit") ? 402 : 403, "refused");
  return Response.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
}

/** The student's credits and their requests (with the video link once the author sent it). */
export async function GET() {
  const user = await apiUser();
  if (!user) return bad(401, "unauthenticated");
  const [{ data: credits }, { data: requests }] = await Promise.all([
    user.supabase.rpc("video_credits"),
    user.supabase.from("video_requests").select("exercise_id, status, video_url").order("created_at"),
  ]);
  return Response.json({ credits: typeof credits === "number" ? credits : 0, requests: requests ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
}
