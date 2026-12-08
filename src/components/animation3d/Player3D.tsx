"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { startPlayback, stepPlayback, windowHolds, type Playback } from "@/lib/animations3d/math";
import type { Item, Scene3D } from "@/lib/animations3d/types";
import { Viewport3D, type ViewMode } from "./Viewport3D";

/**
 * Plays one part (סעיף) of a 3D scene. The window, pace, caption, hidden clock and key moments are the 2D spec's, and the
 * clock follows the same rules (stepPlayback): it stops exactly at each key moment and at the end of the part.
 * Shows what happens and marks what is asked; never draws answers.
 */
export function Player3D({ scene, part }: { scene: Scene3D; part: number }) {
  // remounted for each part by its parent (key), so the clock always starts at the part's own beginning
  const model = useMemo(() => scene.base.formula(), [scene]);
  const p = Math.min(Math.max(part, 0), scene.base.parts.length - 1);
  const P = scene.base.parts[p];
  const start = P.from ? P.from(model) : 0;
  const end = P.to(model);
  const holds = useMemo(() => {
    const all = [...(P.holds?.(model) ?? []), ...(scene.parts?.[p]?.holds?.(model) ?? [])];
    const uniq = all.filter((h, i) => all.findIndex((x) => Math.abs(x.at - h.at) < 1e-9) === i);
    return windowHolds(uniq, start, end);
  }, [P, scene, p, model, start, end]);
  const win = useMemo(() => ({ start, end, pace: P.pace, holds }), [start, end, P.pace, holds]);
  const [pb, setPb] = useState<Playback>(() => startPlayback(win));
  const [slow, setSlow] = useState(false);
  const [view, setView] = useState<ViewMode>({ mode: "persp", nonce: 0 });
  const slowRef = useRef(slow);
  useEffect(() => { slowRef.current = slow; }, [slow]);
  // a new part starts from its own beginning: the parent remounts the player for each part (key)

  useEffect(() => {
    if (!pb.playing) return;
    let raf = 0, last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setPb((q) => stepPlayback(q, dt, win, slowRef.current));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [pb.playing, win]);

  const t = pb.t;
  const hold = pb.holding !== null ? holds[pb.holding] : holds.find((h) => Math.abs(t - h.at) < 1e-9 && !pb.playing);
  const items = useMemo<Item[]>(() => {
    const out = scene.frame(model, t, p);
    // the key moment: a dashed ring at the place (or its short mark), as in the 2D player
    if (hold?.where) {
      const at: [number, number, number] = [hold.where[0] * scene.k, hold.where[1] * scene.k, 0];
      if (hold.mark) out.push({ kind: "label", id: "holdMark", at, label: { tex: `\\text{${hold.mark}}`, tone: "runner" }, offsetPx: [0, -30] });
      else out.push({ kind: "ring", id: "holdRing", center: at, r: Math.max(...scene.views.flat.span) * 0.035, normal: "z", tone: "runner", dashed: true });
    }
    return out;
  }, [scene, model, t, p, hold]);

  const play = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setPb({ ...startPlayback(win), t: end }); return; }
    setPb((q) => (q.t >= end - 1e-9 ? { ...startPlayback(win), playing: true } : { ...q, playing: true }));
  };
  const flatLabel = scene.views.flatLabel ?? "מבט צד (2D)";

  return (
    <div className="anim3d flex flex-col gap-2">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-line bg-surface sm:aspect-[16/10]">
        <Viewport3D scene={scene} items={items} view={view} label={P.caption} />
        {hold && (
          <p dir="rtl" className="pointer-events-none absolute inset-x-0 top-3 mx-auto w-fit max-w-[90%] rounded-lg border-2 border-[var(--d-runner,#2563eb)] bg-surface px-3 py-1 text-center text-sm font-bold text-[var(--d-runner,#2563eb)]">
            {hold.label}
          </p>
        )}
        <div className="absolute bottom-3 start-3 flex gap-2">
          <button type="button" onClick={() => setView((v) => ({ mode: "flat", nonce: v.nonce + 1 }))} aria-pressed={view.mode === "flat"}
            className="min-h-11 rounded-lg border-2 border-accent bg-surface px-3 text-sm font-bold text-accent shadow-sm">
            {flatLabel}
          </button>
          <button type="button" onClick={() => setView((v) => ({ mode: "persp", nonce: v.nonce + 1 }))} aria-pressed={view.mode === "persp"}
            className="min-h-11 rounded-lg border border-line bg-surface px-3 text-sm font-bold shadow-sm">
            מבט תלת-ממדי
          </button>
        </div>
      </div>
      <p className="text-sm">{P.caption}</p>
      <p className="text-xs text-muted">גוררים כדי לסובב, צובטים או גוללים כדי להתקרב.</p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => (pb.playing ? setPb((q) => ({ ...q, playing: false })) : play())} className="min-h-11 rounded-lg bg-cta px-4 text-sm font-bold text-on-cta">
          {pb.playing ? "⏸ עצירה" : t >= end - 1e-9 ? "↺ שוב" : t > start ? "▶ המשך" : "▶ הפעלת ההנפשה"}
        </button>
        <button type="button" aria-pressed={slow} onClick={() => setSlow((s) => !s)}
          className={`min-h-11 rounded-lg border px-4 text-sm font-bold ${slow ? "border-accent bg-accent-soft text-accent" : "border-line"}`}>
          הילוך איטי
        </button>
        {!P.hideClock && <span className="ltr ms-auto rounded-md bg-accent-soft px-2.5 py-1 font-mono text-sm">t = {t.toFixed(2)} s</span>}
      </div>
    </div>
  );
}
