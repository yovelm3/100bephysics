/**
 * The 3D figure of one part, alone on a page, for the partner's site to show inside a frame:
 *   player/index.html?q=bagrut-2016-q1&part=<label>&theme=dark&solution=1
 * Messages (window.postMessage). In: { type: "figure:set", part?, theme?, solved? }. Out: figure:ready, figure:height, figure:solution, figure:error.
 */
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Player3D } from "@/components/animation3d/Player3D";
import type { Scene3D } from "@/lib/animations3d/types";
import { LOAD, PARTS } from "virtual:scenes";

const url = new URLSearchParams(location.search), id = url.get("q") ?? "", labels = PARTS[id] ?? [];
const tell = (type: string, more: object = {}) => { if (window.parent !== window) window.parent.postMessage({ type, q: id, ...more }, "*"); };
const setTheme = (t: unknown) => { document.documentElement.dataset.theme = t === "dark" ? "dark" : "light"; };
setTheme(url.get("theme"));
(globalThis as { __FIGURE_BASE__?: string }).__FIGURE_BASE__ = ".";

function Figure({ scene }: { scene: Scene3D }) {
  const [part, setPart] = useState(url.get("part") ?? labels[0]), [solved, setSolved] = useState(false), box = useRef<HTMLDivElement>(null);
  const i = labels.indexOf(part);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== window.parent || e.data?.type !== "figure:set") return;
      if ("theme" in e.data) setTheme(e.data.theme);
      if (typeof e.data.part === "string") { setPart(e.data.part); setSolved(false); }
      if (typeof e.data.solved === "boolean") setSolved(e.data.solved);
    };
    window.addEventListener("message", on);
    const ro = new ResizeObserver(() => tell("figure:height", { height: Math.ceil(box.current!.getBoundingClientRect().height) }));
    ro.observe(box.current!);
    tell("figure:ready", { parts: labels });
    return () => { window.removeEventListener("message", on); ro.disconnect(); };
  }, []);
  useEffect(() => { if (i < 0) tell("figure:error", { reason: "unknown part", part }); }, [i, part]);
  return <div ref={box} className="p-1">{i >= 0 && <Player3D key={i} scene={scene} part={i} solved={solved} onSolution={url.has("solution") ? () => tell("figure:solution", { part }) : undefined} />}</div>;
}

if (LOAD[id]) LOAD[id]().then(({ scene }) => createRoot(document.getElementById("figure")!).render(<Figure scene={scene} />), () => tell("figure:error", { reason: "could not load" }));
else tell("figure:error", { reason: "unknown question" });
