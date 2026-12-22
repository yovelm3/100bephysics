/**
 * The question helper (owner, 2026-12-22): explains the wording of a bagrut question and the rules it uses, gives at
 * most a very small hint, and never solves. Gemini only (free tier first, owner's choice). No DOM, no database:
 * the route hands in the part's context, this file builds the request and reads the reply.
 */

export type ChatTurn = { role: "user" | "assistant"; text: string };
export type PartContext = { label: string; stem: string; question: string; concepts: string[]; steps: string[] };

export const MAX_TURNS = 12;
export const MAX_CHARS = 600;

/** The helper's standing instructions, in Hebrew, for a teen preparing for the bagrut. */
export function systemPrompt(c: PartContext): string {
  return [
    "אתה עוזר באתר \"100 בפיזיקה\" לתרגול פיזיקה לבגרות (מכניקה). אתה מדבר עם תלמיד או תלמידה בני 15 עד 18, בעברית פשוטה, חמה וקצרה (עד 4 משפטים).",
    "התפקיד שלך: להסביר את הניסוח של השאלה (מה כל מילה ומשפט אומרים, מה נתון ומה מבקשים), ואילו חוקים ועקרונות פיזיקליים באים לידי ביטוי בסעיף.",
    "כללים שאסור לשבור:",
    "1. אל תפתור את הסעיף, אל תכתוב את התשובה, ואל תחשב שום מספר שהוא תוצאה או שלב בדרך אליה. אל תכתוב משוואה מוצבת עם מספרים.",
    "2. מותר לתת לכל היותר רמז קטן מאוד: באיזה חוק או רעיון להתחיל, או מה לשים לב אליו בנוסח. לא את סדר הפעולות המלא.",
    "3. אם מבקשים ממך פתרון, תשובה סופית או את המספר, ענה בטון משועשע וחביב שבשביל זה יש כפתור \"לפתרון המלא\", ושאתה כאן כדי להסביר את הניסוח המוזר של הבגרויות ושל השאלות. אחר כך הצע להסביר משהו בניסוח.",
    "4. דבר רק על השאלה הזו ועל פיזיקה של הבגרות. לשאלה שלא קשורה, החזר בעדינות לשאלה.",
    "5. השתמש במונחים של האתר: g שווה 10 מטר לשנייה בריבוע, כוח הכובד, הכוח הנורמלי, המתיחות, כוח החיכוך, החוק השני של ניוטון, שימור אנרגיה, שימור תנע.",
    "6. אל תבקש ואל תשמור פרטים אישיים. בלי קישורים.",
    "7. כתוב טקסט רגיל בלי סימני עיצוב (בלי כוכביות, בלי סולמיות ובלי LaTeX), כי התשובה גם מוקראת בקול.",
    "",
    `נוסח השאלה (פתיח): ${c.stem}`,
    `הסעיף הפעיל: סעיף ${c.label}. ${c.question}`,
    c.concepts.length ? `מושגים בשאלה: ${c.concepts.join(", ")}` : "",
    c.steps.length ? `שמות השלבים בפתרון המלא (רק בשבילך, כדי לכוון רמז; אל תפרט אותם כרשימה): ${c.steps.join(" · ")}` : "",
  ].filter(Boolean).join("\n");
}

/** Keeps the last turns, trims each, and makes sure the history starts with the student. */
export function cleanTurns(turns: unknown): ChatTurn[] | null {
  if (!Array.isArray(turns) || turns.length === 0) return null;
  const out: ChatTurn[] = [];
  for (const t of turns.slice(-MAX_TURNS)) {
    if (!t || typeof t !== "object") return null;
    const { role, text } = t as Record<string, unknown>;
    if ((role !== "user" && role !== "assistant") || typeof text !== "string") return null;
    const s = text.trim().slice(0, MAX_CHARS);
    if (s) out.push({ role, text: s });
  }
  while (out.length && out[0].role !== "user") out.shift();
  return out.length && out[out.length - 1].role === "user" ? out : null;
}

/** The body of a Gemini generateContent request. */
export function geminiBody(c: PartContext, turns: ChatTurn[]) {
  return {
    systemInstruction: { parts: [{ text: systemPrompt(c) }] },
    contents: turns.map((t) => ({ role: t.role === "user" ? "user" : "model", parts: [{ text: t.text }] })),
    generationConfig: { maxOutputTokens: 400, temperature: 0.6 },
  };
}

/** The reply text, or null when Gemini returned nothing usable (blocked, empty). */
export function readGemini(json: unknown): string | null {
  const parts = (json as { candidates?: { content?: { parts?: { text?: unknown }[] } }[] })?.candidates?.[0]?.content?.parts;
  const text = (parts ?? []).map((p) => (typeof p.text === "string" ? p.text : "")).join("").trim();
  return text ? text.replace(/[*#`]/g, "").replace(/\$/g, "") : null;
}

export type ChatResult = { ok: true; text: string } | { ok: false; reason: "busy" | "error" | "config"; detail?: string };

/** Google's own reason for a refusal (status and message), for the admin only. Never holds the key. */
async function errorDetail(res: Response, model: string) {
  let msg = "";
  try {
    const j = (await res.json()) as { error?: { status?: string; message?: string } };
    msg = [j.error?.status, j.error?.message].filter(Boolean).join(": ");
  } catch {
    // not JSON
  }
  return `${model} → ${res.status} ${msg}`.slice(0, 400);
}

/** Models tried in order: GEMINI_MODEL (or the "flash latest" alias), then the light model, which has a larger free quota. */
export function models() {
  const first = process.env.GEMINI_MODEL || "gemini-flash-latest";
  return [...new Set([first, "gemini-flash-lite-latest"])];
}

/**
 * Calls Gemini. On a refusal that another try may fix (quota 429, overloaded 503, model not found 404) it moves to
 * the next model, after a short wait on the same one for 503. The key is only read on the server and goes in a header.
 */
export async function askGemini(c: PartContext, turns: ChatTurn[], fetchImpl: typeof fetch = fetch, wait = 1200): Promise<ChatResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { ok: false, reason: "config" };
  const body = JSON.stringify(geminiBody(c, turns));
  let last: ChatResult = { ok: false, reason: "error" };
  for (const model of models()) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": key },
          body,
          signal: AbortSignal.timeout(25000),
        });
        if (res.ok) {
          const text = readGemini(await res.json());
          if (text) return { ok: true, text };
          last = { ok: false, reason: "error", detail: `${model} → empty reply` };
          break;
        }
        const detail = await errorDetail(res, model);
        last = { ok: false, reason: res.status === 429 || res.status === 503 ? "busy" : "error", detail };
        if (res.status === 503 && attempt === 0) {
          await new Promise((r) => setTimeout(r, wait));
          continue;
        }
        if (![429, 503, 404].includes(res.status)) return last; // a bad key or request: another model will not help
        break;
      } catch (e) {
        last = { ok: false, reason: "error", detail: `${model} → ${(e as Error).name}` };
        break;
      }
    }
  }
  return last;
}
