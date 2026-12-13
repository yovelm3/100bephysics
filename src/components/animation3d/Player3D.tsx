"use client";

import katex from "katex";
import { useEffect, useMemo, useRef, useState } from "react";
import { extentOf, startPlayback, stepPlayback, windowHolds, type Playback } from "@/lib/animations3d/math";
import { fitPoints, isVector, partCamera, partHolds, partPace, partViews, partWindow } from "@/lib/animations3d/scenes/_kit";
import type { Item, Row3, Scene3D } from "@/lib/animations3d/types";
import { Viewport3D, type ViewMode } from "./Viewport3D";

/** One row of the side panel: Hebrew right to left, math left to right (KaTeX), never in one string. */
function PanelRow({ row }: { row: Row3 }) {
  return (
    <li className="flex flex-wrap items-baseline gap-x-1.5">
      {row.heb && <span>{row.heb}</span>}
      {row.tex && <span dir="ltr" className="ltr" dangerouslySetInnerHTML={{ __html: katex.renderToString(row.tex, { throwOnError: false }) }} />}
      {row.then && <span>{row.then}</span>}
    </li>
  );
}

/**
 * Plays one part (סעיף) of a 3D scene. The window, pace, hidden clock and key moments are the 2D spec's (a scene may
 * play longer, play without stopping, or show a fixed picture when the bodies are at rest), and the clock follows the
 * same rules (stepPlayback). The question's data and what the part asks are in a side panel, so the picture keeps only
 * the bodies, their names and the arrows. Shows what happens and marks what is asked; never draws answers.
 */
export function Player3D({ scene, part }: { scene: Scene3D; part: number }) {
  // remounted for each part by its parent (key), so the clock always starts at the part's own beginning
  const model = useMemo(() => scene.base.formula(), [scene]);
  const p = Math.min(Math.max(part, 0), scene.base.parts.length - 1);
  const P = scene.base.parts[p], P3 = scene.parts?.[p];
  const still = P3?.still !== undefined;
  const [start, end] = useMemo(() => partWindow(scene, model, p), [scene, model, p]);
  const holds = useMemo(() => {
    const all = partHolds(scene, model, p);
    const uniq = all.filter((h, i) => all.findIndex((x) => Math.abs(x.at - h.at) < 1e-9) === i);
    return windowHolds(uniq, start, end);
  }, [scene, p, model, start, end]);
  const pace = partPace(scene, p), views = partViews(scene, p), cam = partCamera(scene, p);
  const follow = cam.mode === "follow" ? cam.min : null;
  // the fixed picture of the whole case (default): every point of the trajectory and of the structures, start to end
  const fit = useMemo(() => (cam.mode === "fit" ? fitPoints(scene, model, p) : null), [scene, model, p, cam.mode]);
  const size = fit ? extentOf(fit) : Math.max(...views.flat.span);
  const [vectors, setVectors] = useState(true);
  const win = useMemo(() => ({ start, end, pace, holds }), [start, end, pace, holds]);
  const [pb, setPb] = useState<Playback>(() => startPlayback(win));
  const [slow, setSlow] = useState(false);
  const [view, setView] = useState<ViewMode>({ mode: "persp", nonce: 0 });
  const slowRef = useRef(slow);
  useEffect(() => { slowRef.current = slow; }, [slow]);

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
    const all = scene.frame(model, t, p);
    // the student may hide every vector (and its label) to see the motion alone
    const out = vectors ? all : all.filter((it) => !isVector(it));
    // the key moment: a dashed ring at the place (or its short mark), as in the 2D player
    if (hold?.where) {
      const at: [number, number, number] = scene.place ? scene.place(hold.where[0], hold.where[1]) : [hold.where[0] * scene.k, hold.where[1] * scene.k, 0];
      if (hold.mark) out.push({ kind: "label", id: "holdMark", at, label: { tex: `\\text{${hold.mark}}`, tone: "runner" }, offsetPx: [0, -30] });
      else out.push({ kind: "ring", id: "holdRing", center: at, r: size * 0.035, normal: "z", tone: "runner", dashed: true });
    }
    return out;
  }, [scene, model, t, p, hold, size, vectors]);

  const play = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setPb({ ...startPlayback(win), t: end }); return; }
    setPb((q) => (q.t >= end - 1e-9 ? { ...startPlayback(win), playing: true } : { ...q, playing: true }));
  };
  const flatLabel = views.flatLabel ?? "מבט צד (2D)";
  const vecButton = (
    <button type="button" aria-pressed={!vectors} onClick={() => setVectors((v) => !v)}
      className={`min-h-11 rounded-lg border px-4 text-sm font-bold ${vectors ? "border-line" : "border-accent bg-accent-soft text-accent"}`}>
      {vectors ? "הסתרת החצים" : "הצגת החצים"}
    </button>
  );
  const caption = P3?.caption ?? P.caption;
  const panel = P3?.panel;

  return (
    <div className="anim3d flex flex-col gap-2">
      <div className="flex flex-col gap-2 lg:flex-row">
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-line bg-surface sm:aspect-[4/3] lg:flex-1">
          <Viewport3D scene={scene} views={views} items={items} view={view} label={caption} follow={follow} fit={fit} axis={scene.axis?.dir ?? null} />
          {hold && (
            <p dir="rtl" className="a3-hold pointer-events-none absolute inset-x-0 top-3 mx-auto w-fit max-w-[90%] rounded-lg px-3 py-1 text-center text-sm font-bold">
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
        {panel && (
          <aside className="a3-panel flex flex-col gap-3 rounded-xl border border-line bg-surface p-3 text-sm lg:w-64" aria-label="נתונים ומה נשאל">
            {panel.given.length > 0 && (
              <section>
                <h3 className="mb-1 font-bold">נתונים</h3>
                <ul className="flex flex-col gap-1">{panel.given.map((r, i) => <PanelRow key={i} row={r} />)}</ul>
              </section>
            )}
            <section className="a3-panel-ask rounded-lg p-2">
              <h3 className="mb-1 font-bold">מה מחפשים</h3>
              <ul className="flex flex-col gap-1">{panel.asked.map((r, i) => <PanelRow key={i} row={r} />)}</ul>
            </section>
          </aside>
        )}
      </div>
      <p className="leading-relaxed">{caption}</p>
      {P3?.note && <p className="a3-note rounded-lg px-3 py-2 text-sm font-bold">{P3.note}</p>}
      {P3?.fine && <p className="a3-fine text-xs">{P3.fine}</p>}
      {still ? (
        <>
          <p className="text-xs text-muted">הגופים במנוחה, לכן זה ציור קבוע. גוררים כדי לסובב, צובטים או גוללים כדי להתקרב.</p>
          <div className="flex flex-wrap items-center gap-2">{vecButton}</div>
        </>
      ) : (
        <>
          <p className="text-xs text-muted">
            {follow === null ? "גוררים כדי לסובב, צובטים או גוללים כדי להתקרב." : "המצלמה עוקבת אחרי הגופים. גוררים כדי לסובב. התקרבות ביד עוצרת את המעקב, וכפתורי המבט מחזירים אותו."}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => (pb.playing ? setPb((q) => ({ ...q, playing: false })) : play())} className="min-h-11 rounded-lg bg-cta px-4 text-sm font-bold text-on-cta">
              {pb.playing ? "⏸ עצירה" : t >= end - 1e-9 ? "↺ שוב" : t > start ? "▶ המשך" : "▶ הפעלת ההנפשה"}
            </button>
            <button type="button" aria-pressed={slow} onClick={() => setSlow((s) => !s)}
              className={`min-h-11 rounded-lg border px-4 text-sm font-bold ${slow ? "border-accent bg-accent-soft text-accent" : "border-line"}`}>
              הילוך איטי
            </button>
            {vecButton}
            {!P.hideClock && <span className="ltr ms-auto rounded-md bg-accent-soft px-2.5 py-1 font-mono text-sm">t = {t.toFixed(2)} s</span>}
          </div>
        </>
      )}
    </div>
  );
}
