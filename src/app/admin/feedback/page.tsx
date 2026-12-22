// Reads the session on every request.
export const instant = false;

import type { Metadata } from "next";
import Link from "next/link";
import { Card, Page } from "@/components/ui";
import { requireAdmin } from "@/lib/access";
import { reviewFeedback, sendVideo } from "./actions";

export const metadata: Metadata = { title: "משובים וסרטונים | 100 בפיזיקה" };

type Feedback = { id: string; email: string | null; exercise_id: string | null; improve: string | null; keep: string | null; status: "new" | "rewarded" | "dismissed"; created_at: string };
type Video = { id: string; email: string; exercise_id: string; source_label: string | null; status: "open" | "sent"; video_url: string | null; created_at: string };

const STATUS = { new: "חדש", rewarded: "זיכה בסרטון", dismissed: "לא זיכה" } as const;
const date = (s: string) => new Date(s).toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem" });

/** The owner's page for the question helper: feedback to reward, and the video requests that rewards earned. */
export default async function FeedbackPage() {
  const { supabase } = await requireAdmin("/admin/feedback");
  const [{ data: fb }, { data: vids }] = await Promise.all([
    supabase.rpc("admin_list_feedback"),
    supabase.rpc("admin_list_video_requests"),
  ]);
  const feedback = (fb ?? []) as Feedback[];
  const videos = (vids ?? []) as Video[];

  return (
    <Page title="משובים על העוזר וסרטוני פתרון" narrow={false}>
      <p className="text-sm text-muted">
        <Link href="/admin" className="underline">לוח ניהול</Link> › משובים וסרטונים
      </p>

      <Card>
        <h2 className="mb-2 text-lg font-bold">בקשות לסרטון פתרון ({videos.filter((v) => v.status === "open").length} פתוחות)</h2>
        {videos.length === 0 && <p className="text-muted">אין עדיין בקשות.</p>}
        <ul className="flex flex-col gap-3">
          {videos.map((v) => (
            <li key={v.id} className="flex flex-col gap-2 rounded-xl border border-line p-3">
              <p><b>{v.source_label ?? v.exercise_id}</b> · <span dir="ltr">{v.email}</span> · {date(v.created_at)}</p>
              {v.status === "sent" ? (
                <p className="text-sm">נשלח: <a href={v.video_url ?? "#"} className="text-accent underline" dir="ltr">{v.video_url}</a></p>
              ) : (
                <form action={sendVideo} className="flex flex-wrap gap-2">
                  <input type="hidden" name="id" value={v.id} />
                  <input name="url" type="url" required placeholder="קישור לסרטון (https://...)" dir="ltr" className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3" />
                  <button className="min-h-11 rounded-xl bg-cta px-4 font-bold text-on-cta">סמן כנשלח</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className="mb-2 text-lg font-bold">משובים ({feedback.filter((f) => f.status === "new").length} חדשים)</h2>
        <p className="mb-3 text-sm text-muted">משוב שתבחר &quot;זכה&quot; נותן לתלמיד בקשה אחת לסרטון פתרון לשאלה שהוא יבחר.</p>
        {feedback.length === 0 && <p className="text-muted">אין עדיין משובים.</p>}
        <ul className="flex flex-col gap-3">
          {feedback.map((f) => (
            <li key={f.id} className="flex flex-col gap-2 rounded-xl border border-line p-3">
              <p className="text-sm text-muted"><span dir="ltr">{f.email ?? "—"}</span> · {f.exercise_id} · {date(f.created_at)} · {STATUS[f.status]}</p>
              {f.improve && <p><b>לשפר:</b> {f.improve}</p>}
              {f.keep && <p><b>לשמור:</b> {f.keep}</p>}
              {f.status === "new" && (
                <div className="flex gap-2">
                  <form action={reviewFeedback}><input type="hidden" name="id" value={f.id} /><input type="hidden" name="reward" value="1" />
                    <button className="min-h-11 rounded-xl bg-cta px-4 font-bold text-on-cta">זכה בסרטון</button></form>
                  <form action={reviewFeedback}><input type="hidden" name="id" value={f.id} /><input type="hidden" name="reward" value="0" />
                    <button className="min-h-11 rounded-xl border border-line px-4">לא הפעם</button></form>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </Page>
  );
}
