"use client";

import katex from "katex";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { layoutLabels, type LabelBox, type Obstacle } from "@/lib/animations3d/math";
import type { Item, Scene3D, View3 } from "@/lib/animations3d/types";
import { background, FLOOR, HORIZON, starField } from "./environment";
import { labelSpecs, readPalette, SceneGraph, TONE_VARS, type LabelSpec } from "./primitives";

export type ViewMode = { mode: "flat" | "persp"; nonce: number };

const FOV = { flat: 14, persp: 38 };
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/**
 * Camera pose that shows the whole view box at this aspect ratio: the box is the view's span (width × height) around
 * the target, with a depth of half the width; every corner must be inside the picture, seen from the view's direction.
 */
function pose(v: View3, aspect: number, fov: number) {
  const tan = Math.tan(((fov / 2) * Math.PI) / 180);
  const target = new THREE.Vector3(...v.target);
  const d = new THREE.Vector3(...v.dir).normalize();
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), d);
  if (right.lengthSq() < 1e-9) right.set(1, 0, 0);
  right.normalize();
  const up = new THREE.Vector3().crossVectors(d, right).normalize();
  const [hw, hh, hd] = [v.span[0] / 2, v.span[1] / 2, v.span[0] / 4];
  // a top view (dir almost +y) has the span in x and z, not in y
  const top = Math.abs(d.y) > 0.99;
  let dist = 0;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const c = top ? new THREE.Vector3(sx * hw, sz * hd * 0.2, sy * hh) : new THREE.Vector3(sx * hw, sy * hh, sz * hd);
    const along = c.dot(d);
    dist = Math.max(dist, Math.abs(c.dot(up)) / tan + along, Math.abs(c.dot(right)) / (tan * aspect) + along);
  }
  dist *= 1.04;
  return { pos: target.clone().add(d.multiplyScalar(dist)), target, fov, dist };
}

/**
 * A reusable 3D viewport: draws the items of a scene with three.js and places the labels as HTML on top (math with
 * KaTeX, left to right; Hebrew right to left), so they stay crisp and never overlap (see layoutLabels).
 * Colors come from the `--d-*` CSS variables of the page (light or dark). No auth, no database.
 */
export function Viewport3D({ scene, views, items, view, label }: { scene: Scene3D; views: Scene3D["views"]; items: Item[]; view: ViewMode; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const itemsRef = useRef(items);
  const viewRef = useRef(view);
  const api = useRef<{ snap: (v: ViewMode, instant?: boolean) => void } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { itemsRef.current = items; }, [items]);

  useEffect(() => {
    const el = host.current, ov = overlay.current;
    if (!el || !ov) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      queueMicrotask(() => setFailed(true));
      return;
    }
    const unit = Math.max(...views.flat.span) / 100;
    let palette = readPalette(el);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";
    el.prepend(renderer.domElement);

    const world = new THREE.Scene();
    world.background = palette.paper.clone();
    const camera = new THREE.PerspectiveCamera(FOV.persp, 1, 0.01, 1000);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.25);
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    const span = Math.max(...views.flat.span);
    const center = new THREE.Vector3(...views.flat.target);
    sun.position.copy(center).add(new THREE.Vector3(span * 0.5, span * 1.1, span * 0.8));
    sun.target.position.copy(center);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = unit * 0.05;
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: span * 0.05, far: span * 4 });
    world.add(hemi, sun, sun.target);
    // a soft studio reflection for metal parts only (steel balls, the space station); colored surfaces keep their plain light
    const pmrem = new THREE.PMREMGenerator(renderer);
    const studio = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    // the surroundings: sky and grass, a lab room with parquet, or space with stars (else the page's plain color)
    const env = scene.world;
    let bg: THREE.Texture | null = null;
    const stars = env === "space" ? starField() : null;
    if (stars) world.add(stars);
    if (env) {
      bg = background(env);
      world.background = bg ?? new THREE.Color(HORIZON[env]);
      if (env !== "space") world.fog = new THREE.Fog(HORIZON[env], 10, 100);
      if (env === "space") { hemi.intensity = 0.35; sun.intensity = 2.4; }
      if (env === "workshop") { hemi.intensity = 1.05; sun.intensity = 1.9; }
    }
    const surface = env ? FLOOR[env] : null;
    const graph = new SceneGraph(palette, unit, studio, surface ? { surface, k: scene.k } : null);
    world.add(graph.root);
    const setting = scene.setting(scene.base.formula());

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.zoomToCursor = true; // zoom toward what the student points at (a small body), not only the middle
    controls.dampingFactor = 0.08;
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

    let w = 1, h = 1;
    const resize = () => {
      w = el.clientWidth || 1; h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = `${w}px`; renderer.domElement.style.height = `${h}px`;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();

    // camera moves: a short eased flight between the textbook view and the 3D view
    let tween: { from: { pos: THREE.Vector3; target: THREE.Vector3; fov: number }; to: ReturnType<typeof pose>; t0: number; ms: number } | null = null;
    const snap = (v: ViewMode, instant = false) => {
      const target = pose(views[v.mode], camera.aspect, FOV[v.mode]);
      controls.minDistance = target.dist * 0.25; controls.maxDistance = target.dist * 4;
      camera.near = target.dist / 200; camera.far = target.dist * 20; camera.updateProjectionMatrix();
      if (world.fog instanceof THREE.Fog) { world.fog.near = target.dist * 2.2; world.fog.far = target.dist * 9; }
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (instant || reduce) {
        camera.position.copy(target.pos); controls.target.copy(target.target); camera.fov = target.fov; camera.updateProjectionMatrix();
        tween = null;
      } else tween = { from: { pos: camera.position.clone(), target: controls.target.clone(), fov: camera.fov }, to: target, t0: performance.now(), ms: 700 };
    };
    api.current = { snap };
    snap(viewRef.current, true);

    // labels: one HTML element per id
    const labels = new Map<string, { el: HTMLDivElement; key: string; w: number; h: number }>();
    const labelEl = (s: LabelSpec) => {
      const key = `${s.tone}|${s.tex ?? ""}|${s.heb ?? ""}|${s.texAfter ?? ""}`;
      let l = labels.get(s.id);
      if (!l || l.key !== key) {
        const div = l?.el ?? document.createElement("div");
        div.className = `a3-label${(s.tex ?? s.heb ?? "").includes("?") && s.tone === "ask" ? " a3-ask" : ""}${s.body !== undefined ? " a3-name" : ""}`;
        // the tone, a little toward the text color, so colored text on its pill stays readable (WCAG AA)
        div.style.color = `color-mix(in srgb, var(${TONE_VARS[s.tone][0]}, ${TONE_VARS[s.tone][1]}) 74%, var(--d-label))`;
        if (s.tex !== undefined) div.innerHTML = `<span dir="ltr">${katex.renderToString(s.tex, { throwOnError: false })}</span>`;
        else {
          div.textContent = "";
          const span = document.createElement("span"); span.dir = "rtl"; span.lang = "he"; span.textContent = s.heb ?? "";
          div.appendChild(span);
          // math after the Hebrew words: its own left-to-right span, placed at the end of the right-to-left line
          if (s.texAfter) { span.append(" "); const m = document.createElement("span"); m.dir = "ltr"; m.innerHTML = katex.renderToString(s.texAfter, { throwOnError: false }); span.appendChild(m); }
        }
        if (!l) ov.appendChild(div);
        l = { el: div, key, w: div.offsetWidth, h: div.offsetHeight };
        labels.set(s.id, l);
      }
      return l;
    };
    const toScreen = (p: THREE.Vector3) => { const v = p.clone().project(camera); return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, behind: v.z > 1 }; };

    const placeLabels = (all: Item[]) => {
      const specs = labelSpecs(all);
      const boxes: LabelBox[] = [], seen = new Set<string>();
      for (const s of specs) {
        const l = labelEl(s); seen.add(s.id);
        if (!l.w) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }
        const a = toScreen(new THREE.Vector3(...s.anchor));
        l.el.style.visibility = a.behind ? "hidden" : "visible";
        if (a.behind) continue;
        let dir: [number, number] = [0.7, -0.7], gap = 6;
        if (s.dir) { const b = toScreen(new THREE.Vector3(...s.anchor).add(new THREE.Vector3(...s.dir).normalize().multiplyScalar(unit * 2))); dir = [b.x - a.x, b.y - a.y]; if (Math.hypot(...dir) < 1e-3) dir = [0.7, -0.7]; }
        else if (s.body !== undefined) { const e = toScreen(new THREE.Vector3(...s.anchor).add(camera.up.clone().multiplyScalar(s.body))); gap = Math.hypot(e.x - a.x, e.y - a.y) + 4; }
        else if (s.perp) { const p = toScreen(new THREE.Vector3(...s.perp[0])), q = toScreen(new THREE.Vector3(...s.perp[1])); dir = [-(q.y - p.y), q.x - p.x]; if (dir[0] < 0) dir = [-dir[0], -dir[1]]; }
        else if (s.offsetPx) {
          const o = s.offsetPx, m = Math.hypot(o[0], o[1]);
          if (m < 1e-6) { dir = [0, -1]; gap = -l.h / 2; }
          else { dir = [o[0] / m, o[1] / m]; const reach = Math.min(Math.abs(dir[0]) > 1e-9 ? l.w / 2 / Math.abs(dir[0]) : Infinity, Math.abs(dir[1]) > 1e-9 ? l.h / 2 / Math.abs(dir[1]) : Infinity); gap = m - reach; }
        }
        boxes.push({ id: s.id, ax: a.x, ay: a.y, w: l.w, h: l.h, dir, gap });
      }
      // only small bodies (balls, blocks, the station) keep labels off; a building or a tower is not an obstacle
      const obstacles: Obstacle[] = graph.bodies().filter((b) => b.r <= unit * 6).map((b) => { const c = toScreen(b.at), e = toScreen(b.at.clone().add(camera.up.clone().multiplyScalar(b.r))); return { x: c.x, y: c.y, r: Math.hypot(e.x - c.x, e.y - c.y) }; });
      // arrow shafts too: a label never lies on an arrow (its own arrow's label sits just past the tip)
      for (const it of all) {
        if (it.kind !== "arrow" || Math.hypot(...it.vec) < 1e-9) continue;
        const a = toScreen(new THREE.Vector3(...it.from)), b = toScreen(new THREE.Vector3(it.from[0] + it.vec[0], it.from[1] + it.vec[1], it.from[2] + it.vec[2]));
        if (a.behind || b.behind) continue;
        const n = Math.min(10, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 14));
        for (let i = 0; i <= n; i++) obstacles.push({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n, r: 5, owner: it.id });
      }
      const pos = layoutLabels(boxes, obstacles, { w, h });
      for (const b of boxes) { const l = labels.get(b.id)!, [x, y] = pos[b.id]; l.el.style.transform = `translate(${Math.round(x - b.w / 2)}px, ${Math.round(y - b.h / 2)}px)`; }
      for (const [id, l] of labels) if (!seen.has(id)) { l.el.remove(); labels.delete(id); }
    };

    let raf = 0, visible = true, lastItems: Item[] | null = null;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      if (tween) {
        const f = Math.min(1, (now - tween.t0) / tween.ms), e = ease(f);
        camera.position.lerpVectors(tween.from.pos, tween.to.pos, e);
        controls.target.lerpVectors(tween.from.target, tween.to.target, e);
        camera.fov = tween.from.fov + (tween.to.fov - tween.from.fov) * e;
        camera.updateProjectionMatrix();
        if (f >= 1) tween = null;
      }
      controls.enabled = !tween;
      controls.update();
      if (itemsRef.current !== lastItems) { lastItems = itemsRef.current; graph.sync([...setting, ...lastItems]); }
      if (stars) { stars.position.copy(camera.position); stars.scale.setScalar(camera.far * 0.9); }
      renderer.render(world, camera);
      placeLabels([...setting, ...(lastItems ?? [])]);
    };
    raf = requestAnimationFrame(tick);

    const ro = new ResizeObserver(() => { resize(); });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(el);
    // the host page may switch light/dark (data-theme on any ancestor): recolor
    const recolor = () => { palette = readPalette(el); graph.setPalette(palette); if (!env) world.background = palette.paper.clone(); };
    const mo = new MutationObserver(recolor);
    for (let n: Element | null = el; n; n = n.parentElement) mo.observe(n, { attributes: true, attributeFilter: ["data-theme", "class"] });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect(); mo.disconnect();
      controls.dispose();
      graph.dispose();
      studio.dispose();
      bg?.dispose();
      if (stars) { stars.geometry.dispose(); (stars.material as THREE.Material).dispose(); }
      renderer.dispose();
      renderer.domElement.remove();
      for (const l of labels.values()) l.el.remove();
      api.current = null;
    };
  }, [scene, views]);

  useEffect(() => {
    viewRef.current = view;
    api.current?.snap(view);
  }, [view]);

  if (failed) return <p className="rounded-xl border border-line bg-surface p-4 text-sm">התצוגה התלת-ממדית לא נתמכת בדפדפן הזה.</p>;
  return (
    <div ref={host} role="img" aria-label={label} data-world={scene.world} className="anim3d relative h-full w-full overflow-hidden">
      <div ref={overlay} className="pointer-events-none absolute inset-0" />
    </div>
  );
}
