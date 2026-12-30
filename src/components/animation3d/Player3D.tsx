"use client";

import katex from "katex";
import { useEffect, useMemo, useRef, useState } from "react";
import { extentOf, startPlayback, stepPlayback, windowHolds, type Playback } from "@/lib/animations3d/math";
import { sceneOf } from "@/lib/animations3d/math";
import { fitPoints, isVector, liveCursor, partCamera, partHolds, partViews, partWindow, playPace, shownLegend } from "@/lib/animations3d/scenes/_kit";
import type { Graph3, Item, Legend3, Pick3, Row3, Scene3D } from "@/lib/animations3d/types";
import { TONE_VARS } from "./primitives";
import { Viewport3D, type ViewMode } from "./Viewport3D";

const tex = (s: string) => katex.renderToString(s, { throwOnError: false });
const num = (n: number) => String(Math.round(n * 1e6) / 1e6).replace("-", "−");

/** The height of a line of straight pieces at x. */
function yAt(pts: [number, number][], x: number) {
  const i = Math.max(1, pts.findIndex((p) => p[0] >= x)), [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
  return x1 === x0 ? y1 : y0 + ((y1 - y0) * Math.min(1, Math.max(0, (x - x0) / (x1 - x0))));
}

/**
 * The graph that the question gives (data), in the side panel: axes, the printed numbers only, its lines, and a thin
 * line at the current moment of the animation. Colors from the page's `--d-*` variables (light and dark).
 */
function GraphPanel({ g, t, cursor = true }: { g: Graph3; t: number; cursor?: boolean }) {
  const W = 236, H = 150, l = 40, r = 10, top = 12, b = 28;
  const x0 = g.x.min ?? 0, X = (x: number) => l + ((x - x0) / (g.x.max - x0)) * (W - l - r), yx = X(Math.max(0, x0));
  const Yv = (y: number) => top + ((g.y.max - y) / (g.y.max - g.y.min)) * (H - top - b);
  // a vehicle's bright paint (yellow, green) is mixed toward the text color, as the labels are, so its line reads on the panel
  const col = (tone: keyof typeof TONE_VARS) => tone === "paint" || tone === "paint2"
    ? `color-mix(in srgb, var(${TONE_VARS[tone][0]}, ${TONE_VARS[tone][1]}) 74%, var(--d-label))`
    : `var(${TONE_VARS[tone][0]}, ${TONE_VARS[tone][1]})`;
  const tc = Math.min(Math.max(g.x.at ? g.x.at(t) : t * (g.x.tScale ?? 1), x0), g.x.max), y0 = Yv(Math.min(Math.max(0, g.y.min), g.y.max));
  return (
    <figure className="flex flex-col gap-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto w-full max-w-md" role="img" aria-label={g.title ?? "הגרף מהשאלה"} style={{ direction: "ltr" }}>
        {g.band && <rect x={X(g.band.from)} y={top - 4} width={X(g.band.to) - X(g.band.from)} height={H - b - top + 8} fill="var(--d-ask)" opacity="0.16" />}
        <line x1={l} y1={y0} x2={W - r + 4} y2={y0} stroke="var(--d-line)" strokeWidth="1.4" />
        <line x1={yx} y1={H - b + 4} x2={yx} y2={top - 6} stroke="var(--d-line)" strokeWidth="1.4" />
        <path d={`M${W - r - 1} ${y0 - 4} L${W - r + 5} ${y0} L${W - r - 1} ${y0 + 4}`} fill="none" stroke="var(--d-line)" strokeWidth="1.4" />
        <path d={`M${yx - 4} ${top - 1} L${yx} ${top - 7} L${yx + 4} ${top - 1}`} fill="none" stroke="var(--d-line)" strokeWidth="1.4" />
        {(g.x.ticks ?? []).map((x, i) => (
          <g key={`x${i}`}>
            <line x1={X(x)} y1={y0 - 3} x2={X(x)} y2={y0 + 3} stroke="var(--d-line)" />
            <text x={X(x)} y={Math.max(y0, Yv(g.y.min)) + 13 + (i % 2) * 0} textAnchor="middle" fontSize="9.5" fill="var(--d-dim)">{num(x)}</text>
          </g>
        ))}
        {(g.y.ticks ?? []).map((y, i) => (
          <g key={`y${i}`}>
            <line x1={yx - 3} y1={Yv(y)} x2={yx + 3} y2={Yv(y)} stroke="var(--d-line)" />
            <text x={yx - 6} y={Yv(y) + 3.5} textAnchor="end" fontSize="9.5" fill="var(--d-dim)">{num(y)}</text>
          </g>
        ))}
        {g.lines.map((ln, i) => ln.dots
          ? ln.pts.map(([x, y], j) => <circle key={`${i}-${j}`} className="a3-dot" style={{ animationDelay: `${0.15 * j}s` }} cx={X(x)} cy={Yv(y)} r="3.4" fill={col(ln.tone)} />)
          : <polyline key={i} pathLength={1000} points={ln.pts.map(([x, y]) => `${X(x)},${Yv(y)}`).join(" ")} fill="none" stroke={col(ln.tone)} strokeWidth={ln.faint ? 1.6 : 2.4} opacity={ln.faint ? 0.35 : 1} strokeLinejoin="round" />)}
        {(g.points ?? []).map((q, i) => <text key={`p${i}`} x={X(q.at[0]) + (q.dx ?? 0)} y={Yv(q.at[1]) + (q.dy ?? 0)} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--d-label)">{q.name}</text>)}
        {cursor && g.lines.filter((ln) => ln.mark).map((ln, i) => <circle key={`m${i}`} cx={X(tc)} cy={Yv(yAt(ln.pts, tc))} r="5" fill={col(ln.tone)} stroke="var(--d-paper)" strokeWidth="1.6" />)}
        {cursor && <line x1={X(tc)} y1={top - 4} x2={X(tc)} y2={H - b + 4} stroke="var(--d-runner)" strokeWidth="1.2" strokeDasharray="3 3" />}
        <foreignObject x={yx + 4} y={0} width={W - yx} height={18}><div style={{ fontSize: 10, color: "var(--d-label)" }} dangerouslySetInnerHTML={{ __html: tex(g.y.label) }} /></foreignObject>
        <foreignObject x={W - 110} y={H - 15} width={110} height={16}><div style={{ fontSize: 10, color: "var(--d-label)", textAlign: "right" }} dangerouslySetInnerHTML={{ __html: tex(g.x.label) }} /></foreignObject>
      </svg>
      {(g.title || g.band || g.lines.some((ln) => ln.name)) && (
        <figcaption className="flex flex-wrap gap-x-3 text-xs">
          {g.title && <span>{g.title}</span>}
          {g.band && <span className="inline-flex items-center gap-1"><span aria-hidden="true" style={{ display: "inline-block", width: 14, height: 10, background: "var(--d-ask)", opacity: 0.3 }} />{g.band.name}</span>}
          {g.lines.filter((ln) => ln.name).map((ln, i) => (
            <span key={i} className="inline-flex items-center gap-1"><span aria-hidden="true" style={{ display: "inline-block", width: 14, height: 3, background: col(ln.tone) }} />{ln.name}</span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}

/**
 * The graph of a part's answer, drawn beside the 3D picture only once the student has answered the part correctly
 * (owner, 2026-12-21): its lines draw themselves from left to right, as a short reinforcement. Never shown before.
 */
/** One of the question's direction pictures (a choice part): dashed guides, dots with names, one arrow. Ink colors only. */
function PickPanel({ p }: { p: Pick3 }) {
  // a wide strip (a row of trace dots) is 100 × 20; a direction picture is 100 × 100
  const H = p.wide ? 20 : 100, Y = (y: number) => H - y;
  // one arrow by its direction (fixed length), or several from point to point (their lengths are the question's)
  const segs: [number, number, number, number][] = [
    ...(p.arrow ? [((a, [x0, y0]) => [x0, y0, x0 + 34 * Math.cos(a), y0 + 34 * Math.sin(a)] as [number, number, number, number])((p.arrow.deg * Math.PI) / 180, p.arrow.from)] : []),
    ...(p.arrows ?? []).map((q) => [...q.from, ...q.to] as [number, number, number, number]),
  ];
  const arrow = segs.map(([x0, y0, x1, y1], i) => {
    const a = Math.atan2(y1 - y0, x1 - x0), h = 8, w = 0.45;
    const head = [[x1, y1], [x1 - h * Math.cos(a - w), y1 - h * Math.sin(a - w)], [x1 - h * Math.cos(a + w), y1 - h * Math.sin(a + w)]].map(([x, y]) => `${x.toFixed(2)},${Y(y).toFixed(2)}`).join(" "); // rounded: the server and the browser agree
    return <g key={i}><line x1={x0} y1={Y(y0)} x2={x1} y2={Y(y1)} stroke="var(--d-label)" strokeWidth={2.2} /><polygon points={head} fill="var(--d-label)" /></g>;
  });
  return (
    <figure className={p.wide ? "flex w-full items-center gap-2" : "flex flex-col items-center gap-1"}>
      <svg viewBox={`0 0 100 ${H}`} className={p.wide ? "w-full max-w-md" : "w-full max-w-28"} role="img" aria-label={p.title} style={{ direction: "ltr" }}>
        {(p.guides ?? []).map(([ax, ay, bx, by], i) => <line key={i} x1={ax} y1={Y(ay)} x2={bx} y2={Y(by)} stroke="var(--d-line)" strokeWidth={p.wide ? 0.6 : 1} strokeDasharray="4 3" />)}
        {(p.dots ?? []).map((d, i) => (
          <g key={i}>
            <circle cx={d.at[0]} cy={Y(d.at[1])} r={p.wide ? 1.3 : 2.4} fill="var(--d-label)" />
            {d.tex && <text x={d.at[0] + 5} y={Y(d.at[1]) - 4} fontSize={11} fontStyle="italic" fill="var(--d-label)">{d.tex}</text>}
          </g>
        ))}
        {arrow}
      </svg>
      <figcaption className="shrink-0 text-sm">{p.title}</figcaption>
    </figure>
  );
}

function AfterGraph({ g }: { g: Graph3 }) {
  return (
    <section className="a3-after rounded-lg p-2" aria-label="הגרף של התשובה">
      <h3 className="mb-1 font-bold">כל הכבוד! ככה זה נראה בגרף</h3>
      <div className="a3-after-draw"><GraphPanel g={g} t={0} cursor={false} /></div>
    </section>
  );
}

/**
 * A data table of the question (owner, 2026-12-22): under the picture, across its whole width, every value in one
 * clean table that never scrolls sideways and never breaks a row. The cells share the width equally (`table-fixed`),
 * and the font steps down on a narrow phone so a table of 12 columns still fits in 343 px.
 */
function DataTable({ row }: { row: Row3 }) {
  const t = row.table!;
  const cols = Math.max(...t.rows.map((r) => r.cells.length)) + 1;
  return (
    <div className="a3-table rounded-xl border border-line bg-[var(--d-paper)] p-2 text-[var(--d-label)]" dir="ltr">
      <table className="ltr w-full table-fixed border-collapse tabular-nums" style={{ fontSize: cols > 9 ? "clamp(10px, 2.6vw, 15px)" : "clamp(12px, 3.2vw, 15px)" }}>
        <tbody>
          {t.rows.map((r, i) => (
            <tr key={i} className={i === 0 ? "border-b border-[var(--d-line)]" : ""}>
              <th scope="row" className={`${cols > 7 ? "w-[4.2em]" : "w-[6em]"} border-e border-[var(--d-line)] px-1 py-1 text-start font-normal`} dangerouslySetInnerHTML={{ __html: tex(r.head) }} />
              {r.cells.map((c, j) => <td key={j} className="px-0 py-1 text-center">{String(c)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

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

/** A legend row: a short arrow in the vector's color, its name (math, left to right) and what it is (Hebrew). */
function LegendRow({ row }: { row: Legend3 }) {
  return (
    <li className="flex flex-wrap items-center gap-x-1.5">
      <svg width="26" height="10" viewBox="0 0 26 10" aria-hidden="true" className="shrink-0" style={{ color: `var(${TONE_VARS[row.tone][0]})` }}>
        <line x1="1" y1="5" x2="19" y2="5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M17 1 L25 5 L17 9 Z" fill="currentColor" />
      </svg>
      <span dir="ltr" className="ltr" dangerouslySetInnerHTML={{ __html: katex.renderToString(row.tex, { throwOnError: false }) }} />
      <span>{row.heb}</span>
    </li>
  );
}

/** The caption, with the word it is about bold and in the crimson of its arrow (`Part3.stress`), prefix letters included. */
function Caption({ text, stress }: { text: string; stress?: string }) {
  if (!stress) return text;
  return text.split(new RegExp(`([א-ת]*${stress})`)).map((w, i) => (i % 2 ? <strong key={i} className="a3-stress">{w}</strong> : w));
}

/**
 * Plays one part (סעיף) of a 3D scene. The window, pace, hidden clock and key moments are the 2D spec's (a scene may
 * play longer, play without stopping, or show a fixed picture when the bodies are at rest), and the clock follows the
 * same rules (stepPlayback). The question's data and what the part asks are in a side panel, so the picture keeps only
 * the bodies, their names and the arrows. Shows what happens and marks what is asked; never draws answers.
 */
export function Player3D({ scene, part, solved = false, onSolution }: { scene: Scene3D; part: number; solved?: boolean; onSolution?: () => void }) {
  // remounted for each part by its parent (key), so the clock always starts at the part's own beginning
  const model = useMemo(() => scene.base.formula(), [scene]);
  const p = Math.min(Math.max(part, 0), scene.base.parts.length - 1), shown = useMemo(() => sceneOf(scene, p), [scene, p]);
  const P = scene.base.parts[p], P3 = scene.parts?.[p];
  const still = P3?.still !== undefined;
  const [start, end] = useMemo(() => partWindow(scene, model, p), [scene, model, p]);
  const holds = useMemo(() => {
    const all = partHolds(scene, model, p);
    const uniq = all.filter((h, i) => all.findIndex((x) => Math.abs(x.at - h.at) < 1e-9) === i);
    return windowHolds(uniq, start, end);
  }, [scene, p, model, start, end]);
  const pace = playPace(scene, model, p), views = partViews(scene, p), cam = partCamera(scene, p);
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
    // a circular stretch of the track: the faint outline of its own circle (never around a body)
    const c = scene.parts?.[p]?.circle;
    if (c) out.push({ kind: "line", id: "circleHint", tone: "line", faint: true, pts: Array.from({ length: 121 }, (_, i) => [c.center[0] + c.r * Math.cos((i * Math.PI) / 60), c.center[1] + c.r * Math.sin((i * Math.PI) / 60), c.center[2]] as [number, number, number]) });
    // the key moment: a dashed ring at the place (or its short mark), as in the 2D player
    if (hold?.where) {
      const at: [number, number, number] = scene.place ? scene.place(hold.where[0], hold.where[1]) : [hold.where[0] * scene.k, hold.where[1] * scene.k, 0];
      if (hold.mark) out.push({ kind: "label", id: "holdMark", at, label: { tex: `\\text{${hold.mark}}`, tone: "runner" }, offsetPx: [0, -30] });
      else out.push({ kind: "ring", id: "holdRing", center: at, r: size * 0.035, normal: "z", tone: "runner", dashed: true });
    }
    return out;
  }, [scene, model, t, p, hold, size, vectors]);
  const after = solved ? P3?.afterGraph : undefined;
  const solutionButton = onSolution && (
    <button type="button" onClick={onSolution} className="min-h-11 rounded-lg border-2 border-accent px-4 text-sm font-bold text-accent">
      לפתרון המלא
    </button>
  );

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
  const legend = shownLegend(panel?.legend);
  // tables go under the picture, at full width; the other rows stay in the side panel
  const tables = panel?.given.filter((r) => r.table) ?? [];
  const given = panel?.given.filter((r) => !r.table) ?? [];

  // above the picture, starting at its right (owner, 2026-12-28): press and watch without scrolling
  const controls = still ? (
    <div className="flex flex-wrap items-center gap-2">{vecButton}{solutionButton}</div>
  ) : (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => (pb.playing ? setPb((q) => ({ ...q, playing: false })) : play())} className="min-h-11 rounded-lg bg-cta px-4 text-sm font-bold text-on-cta">
        {pb.playing ? "⏸ עצירה" : t >= end - 1e-9 ? "↺ שוב" : t > start ? "▶ המשך" : "▶ הפעלת ההנפשה"}
      </button>
      <button type="button" aria-pressed={slow} onClick={() => setSlow((s) => !s)}
        className={`min-h-11 rounded-lg border px-4 text-sm font-bold ${slow ? "border-accent bg-accent-soft text-accent" : "border-line"}`}>
        הילוך איטי
      </button>
      {vecButton}
      {solutionButton}
      {!P.hideClock && <span className="ltr ms-auto rounded-md bg-accent-soft px-2.5 py-1 font-mono text-sm">t = {t.toFixed(2)} s</span>}
    </div>
  );

  return (
    <div className="anim3d flex flex-col gap-2">
      {controls}
      <div className="flex flex-col gap-2 lg:flex-row">
        <div className={`relative w-full overflow-hidden rounded-xl border border-line bg-surface lg:flex-1 lg:self-start ${tables.length ? "aspect-[1/1] sm:aspect-[16/10]" : "aspect-[4/5] sm:aspect-[4/3]"}`}>
          <Viewport3D scene={shown} views={views} items={items} view={view} label={caption} follow={follow} fit={fit} axis={shown.axis?.dir ?? null} />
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
          <aside className="a3-panel flex flex-col gap-3 rounded-xl border border-line bg-[var(--d-paper)] p-3 text-sm text-[var(--d-label)] lg:w-64" aria-label="נתונים ומה נשאל">
            {/* its own paper and ink (--d-*): readable when a host page switches to dark */}
            {given.length > 0 && (
              <section>
                <h3 className="mb-1 font-bold">נתונים</h3>
                <ul className="flex flex-col gap-1">{given.map((r, i) => <PanelRow key={i} row={r} />)}</ul>
                {tables.length > 0 && <p className="mt-1 text-xs">הטבלה מתחת להנפשה.</p>}
              </section>
            )}
            {after && <AfterGraph g={after} />}
            {panel.graph && <GraphPanel g={panel.graph} t={t} cursor={liveCursor(panel.graph)} />}
            {panel.drawOn && !after && (
              <section aria-label="מערכת צירים לשרטוט">
                <h3 className="mb-1 font-bold">משרטטים כאן</h3>
                <GraphPanel g={panel.drawOn} t={0} cursor={false} />
              </section>
            )}
            {panel.graphs && panel.graphs.length > 0 && (
              <section aria-label="הגרפים מהשאלה">
                <h3 className="mb-1 font-bold">הגרפים מהשאלה</h3>
                <div className="grid grid-cols-2 gap-2">{panel.graphs.map((g, i) => <GraphPanel key={i} g={g} t={0} cursor={false} />)}</div>
              </section>
            )}
            {panel.picks && panel.picks.length > 0 && (
              <section aria-label="התרשימים מהשאלה">
                <h3 className="mb-1 font-bold">התרשימים מהשאלה</h3>
                <div className={panel.picks.every((p) => p.wide) ? "grid grid-cols-1 gap-1" : "grid grid-cols-2 gap-2"}>{panel.picks.map((p, i) => <PickPanel key={i} p={p} />)}</div>
              </section>
            )}
            {legend.length > 0 && (
              <section>
                <h3 className="mb-1 font-bold">החצים</h3>
                <ul className="flex flex-col gap-1">{legend.map((r, i) => <LegendRow key={i} row={r} />)}</ul>
              </section>
            )}
            <section className="a3-panel-ask rounded-lg p-2">
              <h3 className="mb-1 font-bold">מה מחפשים</h3>
              <ul className="flex flex-col gap-1">{panel.asked.map((r, i) => <PanelRow key={i} row={r} />)}</ul>
            </section>
          </aside>
        )}
      </div>
      {tables.map((r, i) => <DataTable key={i} row={r} />)}
      <p className="leading-relaxed"><Caption text={caption} stress={P3?.stress} /></p>
      {P3?.note && <p className="a3-note rounded-lg px-3 py-2 text-sm font-bold">{P3.note}</p>}
      {P3?.fine && <p className="a3-fine text-xs">{P3.fine}</p>}
      <p className="text-xs text-muted">
        {still ? "הגופים במנוחה, לכן זה ציור קבוע. " : follow === null ? "" : "המצלמה עוקבת אחרי הגופים, והתקרבות ביד עוצרת את המעקב עד שלוחצים על כפתור מבט. "}
        גוררים כדי לסובב, צובטים או גוללים כדי להתקרב.
      </p>
    </div>
  );
}
