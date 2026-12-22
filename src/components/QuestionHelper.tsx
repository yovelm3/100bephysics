"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The question helper (owner, 2026-12-22): a chat beside the full-solution button. It explains the wording and the
 * rules of the question, gives at most a tiny hint, and sends to the full solution when asked for the answer.
 * Typed or spoken (the browser's speech recognition), and read aloud with a voice of the student's choice (the
 * browser's own voices, free). The conversation lives only in this component: nothing of it is stored.
 * At the end it asks what to improve and what to keep; feedback the owner picks earns a solution video.
 */

type Turn = { role: "user" | "assistant"; text: string };
type Phase = "chat" | "feedback" | "thanks";

const GREETING = "היי! אני כאן כדי להסביר את הניסוח של השאלה ואת החוקים שבאים בה לידי ביטוי. מה לא ברור?";
const ERRORS: Record<string, string> = {
  limit: "נגמרו להיום ההודעות לעוזר (30 ביום). אפשר לחזור מחר, ובינתיים יש את הפתרון המלא.",
  busy: "העוזר עמוס כרגע. נסו שוב בעוד דקה.",
  config: "העוזר עוד לא מחובר. נסו מאוחר יותר.",
  default: "משהו השתבש. נסו שוב.",
};

// The Web Speech API types are not in every TypeScript lib, so the few members used here are declared.
type Recognition = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };
type RecognitionCtor = new () => Recognition;
const recognitionCtor = (): RecognitionCtor | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

const VOICE_KEY = "bp_helper_voice";
const readVoice = () => { try { return localStorage.getItem(VOICE_KEY) ?? ""; } catch { return ""; } };
const saveVoice = (v: string) => { try { localStorage.setItem(VOICE_KEY, v); } catch { /* private mode */ } };

/** Hebrew voices first, then the rest (a foreign voice reading Hebrew can be funny, and some students want that). */
function sortVoices(vs: SpeechSynthesisVoice[]) {
  const he = (v: SpeechSynthesisVoice) => /^he|^iw/i.test(v.lang);
  return [...vs].sort((a, b) => Number(he(b)) - Number(he(a)) || a.name.localeCompare(b.name));
}

export function QuestionHelper({ partId, exerciseId, partLabel }: { partId: string; exerciseId: string; partLabel: string }) {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>("chat");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const [speak, setSpeak] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voice, setVoice] = useState(readVoice);
  const [listening, setListening] = useState(false);
  const [improve, setImprove] = useState("");
  const [keep, setKeep] = useState("");
  const [video, setVideo] = useState<{ credits: number; mine?: { status: string; video_url: string | null } } | null>(null);
  const recRef = useRef<Recognition | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const canListen = typeof window !== "undefined" && !!recognitionCtor();
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  // a new part starts a new conversation: the page mounts one helper per part (key = part id)

  useEffect(() => {
    if (!canSpeak) return;
    const load = () => setVoices(sortVoices(window.speechSynthesis.getVoices()));
    const first = setTimeout(load, 0); // some browsers list the voices only after "voiceschanged"
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => { clearTimeout(first); window.speechSynthesis.removeEventListener("voiceschanged", load); window.speechSynthesis.cancel(); };
  }, [canSpeak]);

  // a reward from the author: one recorded solution video, for the question the student picks
  useEffect(() => {
    if (!open) return;
    let live = true;
    fetch("/api/video-request").then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (!live || !d) return;
      const mine = (d.requests as { exercise_id: string; status: string; video_url: string | null }[]).find((x) => x.exercise_id === exerciseId);
      setVideo({ credits: d.credits, mine });
    }).catch(() => {});
    return () => { live = false; };
  }, [open, exerciseId]);

  async function askVideo() {
    const res = await fetch("/api/video-request", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ exerciseId }) });
    if (res.ok) setVideo((v) => ({ credits: (v?.credits ?? 1) - 1, mine: { status: "open", video_url: null } }));
    else setError(ERRORS.default);
  }

  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight }); }, [turns, busy]);

  function say(text: string) {
    if (!canSpeak || !speak) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = voices.find((x) => x.voiceURI === voice);
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "he-IL";
    window.speechSynthesis.speak(u);
  }

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const next: Turn[] = [...turns, { role: "user", text: q }];
    setTurns(next);
    setDraft("");
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ partId, turns: next }) });
      const data = await res.json().catch(() => ({}));
      if (typeof data.left === "number") setLeft(data.left);
      if (!res.ok || typeof data.text !== "string") {
        setError((ERRORS[data.error] ?? ERRORS.default) + (typeof data.detail === "string" ? ` (למנהל: ${data.detail})` : ""));
        return;
      }
      setTurns([...next, { role: "assistant", text: data.text }]);
      say(data.text);
    } catch {
      setError(ERRORS.default);
    } finally {
      setBusy(false);
    }
  }

  function listen() {
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    if (listening) { recRef.current?.stop(); return; }
    const r = new Ctor();
    r.lang = "he-IL";
    r.interimResults = false;
    r.continuous = false;
    r.onresult = (e) => {
      const said = Array.from(e.results).map((x) => x[0]?.transcript ?? "").join(" ").trim();
      if (said) send(said);
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    recRef.current = r;
    setListening(true);
    r.start();
  }

  async function sendFeedback() {
    if (!improve.trim() && !keep.trim()) { setPhase("thanks"); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/chat/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ exerciseId, improve, keep }) });
      if (!res.ok) { setError(res.status === 429 ? "כבר שלחתם היום הרבה משובים. תודה!" : ERRORS.default); return; }
      setImprove(""); setKeep(""); setPhase("thanks");
    } finally {
      setBusy(false);
    }
  }

  function close() {
    if (canSpeak) window.speechSynthesis.cancel();
    recRef.current?.stop();
    setOpen(false);
  }

  if (!open) {
    return (
      <button type="button" onClick={() => { setOpen(true); setPhase("chat"); }} className="min-h-11 rounded-xl border border-accent px-4 font-semibold text-accent">
        שאלה על הניסוח?
      </button>
    );
  }

  return (
    <section aria-label="עוזר לשאלה" className="flex w-full min-w-0 basis-full flex-col gap-3 rounded-2xl border border-accent bg-surface p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-accent">עוזר לסעיף {partLabel}</h3>
        <div className="flex flex-wrap items-center gap-2">
          {canSpeak && (
            <label className="flex items-center gap-1 text-sm">
              <input type="checkbox" checked={speak} onChange={(e) => { setSpeak(e.target.checked); if (!e.target.checked) window.speechSynthesis.cancel(); }} />
              הקראה בקול
            </label>
          )}
          {canSpeak && speak && voices.length > 0 && (
            <select aria-label="בחירת קול" value={voice} onChange={(e) => { setVoice(e.target.value); saveVoice(e.target.value); }} className="max-w-44 rounded-lg border border-line bg-surface px-2 py-1 text-sm">
              <option value="">קול ברירת מחדל</option>
              {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
            </select>
          )}
          <button type="button" onClick={close} className="min-h-9 rounded-lg border border-line px-3 text-sm">סגירה</button>
        </div>
      </div>

      {video?.mine?.status === "sent" && video.mine.video_url && (
        <a href={video.mine.video_url} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-accent-soft px-3 py-2 font-semibold text-accent underline">
          סרטון הפתרון מהמחבר לשאלה הזו מוכן, לצפייה
        </a>
      )}
      {video?.mine?.status === "open" && <p className="rounded-xl bg-accent-soft px-3 py-2 text-sm">ביקשתם סרטון פתרון לשאלה הזו. המחבר ישלח אותו בקרוב.</p>}
      {video && !video.mine && video.credits > 0 && (
        <button type="button" onClick={askVideo} className="min-h-11 whitespace-normal rounded-xl bg-cta px-4 py-2 font-bold text-on-cta">
          זכיתם! בקשו מהמחבר סרטון פתרון לשאלה הזו
        </button>
      )}

      {phase === "chat" && (
        <>
          <div ref={listRef} className="flex max-h-80 flex-col gap-2 overflow-y-auto" aria-live="polite">
            <p className="max-w-[85%] self-start rounded-2xl bg-accent-soft px-3 py-2">{GREETING}</p>
            {turns.map((t, i) => (
              <p key={i} className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3 py-2 ${t.role === "user" ? "self-end border border-line" : "self-start bg-accent-soft"}`}>
                {t.text}
              </p>
            ))}
            {busy && <p className="self-start text-sm text-muted">חושב...</p>}
          </div>
          {error && <p role="alert" className="rounded-lg bg-warn-soft px-3 py-2 text-sm font-semibold text-warn">{error}</p>}
          <form className="flex min-w-0 gap-2" onSubmit={(e) => { e.preventDefault(); send(draft); }}>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={600} placeholder="למשל: למה הכוונה ב&quot;על סף תנועה&quot;?"
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3" aria-label="השאלה שלך" />
            {canListen && (
              <button type="button" onClick={listen} aria-pressed={listening} className={`min-h-11 rounded-xl border px-3 font-semibold ${listening ? "border-cta bg-cta text-on-cta" : "border-line"}`}>
                {listening ? "מקשיב..." : "דיבור"}
              </button>
            )}
            <button type="submit" disabled={busy || !draft.trim()} className="min-h-11 rounded-xl bg-cta px-4 font-bold text-on-cta disabled:opacity-50">שליחה</button>
          </form>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <span>{left !== null ? `נשארו היום ${left} הודעות` : "עד 30 הודעות ביום"}</span>
            {turns.length > 0 && <button type="button" onClick={() => setPhase("feedback")} className="font-semibold text-accent underline">סיימתי</button>}
          </div>
        </>
      )}

      {phase === "feedback" && (
        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); sendFeedback(); }}>
          <p>לפני שנפרדים: יש משהו לשפר או לשמור? משוב טוב במיוחד יכול לזכות אתכם בסרטון פתרון מוקלט מהמחבר, לשאלה שתבחרו.</p>
          <label className="flex flex-col gap-1 text-sm font-semibold">מה לשפר
            <textarea value={improve} onChange={(e) => setImprove(e.target.value)} maxLength={2000} rows={2} className="rounded-xl border border-line bg-surface p-2 font-normal" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">מה לשמור
            <textarea value={keep} onChange={(e) => setKeep(e.target.value)} maxLength={2000} rows={2} className="rounded-xl border border-line bg-surface p-2 font-normal" />
          </label>
          {error && <p role="alert" className="rounded-lg bg-warn-soft px-3 py-2 text-sm font-semibold text-warn">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="min-h-11 rounded-xl bg-cta px-4 font-bold text-on-cta">שליחה</button>
            <button type="button" onClick={() => setPhase("thanks")} className="min-h-11 rounded-xl border border-line px-4">דילוג</button>
          </div>
        </form>
      )}

      {phase === "thanks" && (
        <div className="flex flex-col gap-2">
          <p>תודה! בהצלחה בבגרות.</p>
          <button type="button" onClick={() => { setTurns([]); setPhase("chat"); }} className="min-h-11 self-start rounded-xl border border-line px-4">שיחה חדשה</button>
        </div>
      )}
    </section>
  );
}
