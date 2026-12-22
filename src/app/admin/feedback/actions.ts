"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/access";

function uuid(v: FormDataEntryValue | null) {
  const s = String(v ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(s)) throw new Error("bad id");
  return s;
}

/** Feedback from the question helper: reward (gives the student one solution-video request) or dismiss. */
export async function reviewFeedback(form: FormData) {
  const { supabase } = await requireAdmin("/admin/feedback");
  const { error } = await supabase.rpc("admin_review_feedback", { p_id: uuid(form.get("id")), p_reward: form.get("reward") === "1" });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/feedback");
}

/** Marks a solution-video request as sent, with the link to the recorded video. */
export async function sendVideo(form: FormData) {
  const { supabase } = await requireAdmin("/admin/feedback");
  const url = String(form.get("url") ?? "").trim();
  if (!/^https:\/\/\S+$/.test(url)) throw new Error("bad url");
  const { error } = await supabase.rpc("admin_send_video", { p_id: uuid(form.get("id")), p_url: url });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/feedback");
}
