"use client";

import katex from "katex";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { edgeReach, extentOf, followFit, followPoints, layoutLabels, pickAxisColor, preferredCenter, roomLift, type LabelBox, type Obstacle } from "@/lib/animations3d/math";
import type { Item, Scene3D, V3, View3 } from "@/lib/animations3d/types";
import { background, FLOOR, HORIZON, starField, galaxy } from "./environment";
import { BRICK, ContactShadows, deviceQuality, Governor, NO_MIRROR, Realism, room, type Quality } from "./realism";
import { drop, funfair, landscape, PLACES, town } from "./ground";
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
/**
 * The camera (owner, 2026-12-13):
 * - `fit` (the default for every part): the points of the whole case from start to end (see `fitPoints`). The camera
 *   stands still, level and in front, and holds all of them, fitted to the screen's shape (a phone too); it is fitted
 *   again when the screen changes shape, until the student turns or zooms by hand.
 * - `follow`: the smallest picture (world units) of a camera that follows every moving body and its arrows, only where
 *   the owner asked for it. Turning keeps following; zooming or panning by hand stops it; the view buttons restart it.
 * - neither: the authored views as they are.
 * `axis`: the positive direction, drawn once in the side margin.
 */
export function Viewport3D({ scene, views, items, view, label, follow = null, fit = null, axis = null }: { scene: Scene3D; views: Scene3D["views"]; items: Item[]; view: ViewMode; label: string; follow?: number | null; fit?: V3[] | null; axis?: V3 | null }) {
  const host = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const axisEl = useRef<HTMLDivElement>(null);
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
      // a logarithmic depth buffer: depth precision that holds from a 1 m cart to a 180 km road, so flat layers lying close
      // together (ground, road, paint) never flicker while the student turns the camera (skill, Pillar 3)
      renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true });
    } catch {
      queueMicrotask(() => setFailed(true));
      return;
    }
    // the size of marks, arrow shafts and labels' room: between the closest following picture and the whole side view
    const unit = (fit && follow === null ? extentOf(fit) || Math.max(...views.flat.span) : follow === null ? Math.max(...views.flat.span) : (follow + Math.max(...views.flat.span)) / 2) / 100;
    // a daytime sky or a lab room stays bright on a dark page too (see readPalette)
    const bright = scene.world === "outdoor" || scene.world === "lab";
    let palette = readPalette(el, bright);
    // the realistic look, where the scene asks for it. `?fx=off|low|medium|high` in the address holds one quality still
    // (comparisons and measurements); otherwise the device is guessed and slow frames lower it
    const held = new URLSearchParams(window.location.search).get("fx");
    const quality: Quality = held === "low" || held === "medium" || held === "high" ? held : deviceQuality();
    const rm = scene.fx && held !== "off" ? new Realism(scene.fx, quality, scene.world, scene.k) : null;
    const ratio = (q: Quality | null) => Math.min(window.devicePixelRatio || 1, q === "low" ? 1.5 : 2);
    renderer.setPixelRatio(ratio(rm && quality));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = rm ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    // color grading: a neutral curve that keeps the palette's colors and only rolls off the brightest highlights
    if (rm) renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";
    el.prepend(renderer.domElement);

    const world = new THREE.Scene();
    world.background = palette.paper.clone();
    const camera = new THREE.PerspectiveCamera(FOV.persp, 1, 0.01, 1000);
    // warm sunlight and a mint-tinted bounce from below: lively, the site's "mint and sun" (owner, 2026-12-21)
    const hemi = new THREE.HemisphereLight(0xfffaf0, 0xa9cfc0, 1.3);
    const sun = new THREE.DirectionalLight(0xfff1d6, 1.7);
    const span = Math.max(...views.flat.span);
    const center = new THREE.Vector3(...views.flat.target);
    sun.position.copy(center).add(new THREE.Vector3(span * 0.5, span * 1.1, span * 0.8));
    sun.target.position.copy(center);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(rm && quality === "low" ? 1024 : 2048);
    if (rm) sun.shadow.radius = quality === "low" ? 1.5 : 3;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = unit * 0.05;
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: span * 0.05, far: span * 4 });
    // studio lights for metal (springs, rails, steel balls, the station): a soft key from the front and a cool rim from
    // behind give highlights where an environment map would. No PMREM environment map: its blur shaders fail to validate
    // with the logarithmic depth buffer on Windows (ANGLE), see `metallic` in primitives.ts
    const keyLight = new THREE.DirectionalLight(0xfff4e6, 0.35), rim = new THREE.DirectionalLight(0xdbe8ff, 0.4);
    keyLight.position.copy(center).add(new THREE.Vector3(-span * 0.6, span * 0.5, span * 1.4));
    rim.position.copy(center).add(new THREE.Vector3(span * 0.3, span * 0.7, -span * 1.2));
    keyLight.target.position.copy(center); rim.target.position.copy(center);
    world.add(hemi, sun, sun.target, keyLight, keyLight.target, rim, rim.target);
    // the surroundings: sky and grass, a lab room with parquet, or space with stars (else the page's plain color)
    const env = scene.world;
    let bg: THREE.Texture | null = null;
    const stars = env === "space" || env === "planet" ? starField() : null;
    if (stars) world.add(stars);
    const deep = env === "space" ? galaxy() : null;
    if (deep) world.add(deep);
    if (env) {
      bg = background(env);
      world.background = bg ?? new THREE.Color(HORIZON[env]);
      if (env !== "space") world.fog = new THREE.Fog(HORIZON[env], 10, 100);
      if (env === "space") { hemi.intensity = 0.35; sun.intensity = 2.4; }
      if (env === "planet") { hemi.intensity = 0.8; sun.intensity = 2.2; }
      if (env === "workshop") { hemi.intensity = 1.05; sun.intensity = 1.9; }
    }
    const surface = env ? FLOOR[env] : null;
    const graph = new SceneGraph(palette, unit, surface ? { surface, k: scene.k } : null, rm);
    world.add(graph.root);
    const setting = scene.setting(scene.base.formula());
    let land: ReturnType<typeof landscape> | null = null, decor: THREE.Group | null = null;
    let walls: ReturnType<typeof room> | null = null, contacts: ContactShadows | null = null;
    if (rm) {
      camera.layers.enable(NO_MIRROR);
      if (env === "outdoor") {
        const p = PLACES[rm.fx.place ?? "hills"];
        land = landscape(p, () => rm.ready()); world.add(land.mesh); (world.fog as THREE.Fog).color.set(p.haze);
        if (rm.fx.place === "fair") { decor = funfair(center, setting.find((i) => i.kind === "ground")?.y ?? 0, span); world.add(decor); }
        const ring = setting.find((i) => i.kind === "roundabout");
        if (rm.fx.place === "city" && ring) { decor = town(ring.r1, 0); world.add(decor); }
      }
      if (rm.fx.room) {
        const ground = setting.find((i) => i.kind === "ground"), blur = rm.fx.room === "blur", low = ground ? ground.y : 0;
        // people at the back of the room stand in front of its wall; a table-top case gets a room taller than its table
        const back = Math.max(0, ...setting.map((i) => (i.kind === "actor" ? center.z - i.at[2] + i.height * 0.4 : 0)));
        walls = room(rm, center, low, blur ? span * 5 : Math.max(span, 1.6 * (center.y - low), back * 0.6), back);
        world.add(walls.root);
        bg?.dispose(); bg = null;
        world.background = new THREE.Color(HORIZON[env!]); world.fog = null;
        // the light that a plain background does not need: a little less from everywhere, a little more from the sun
        hemi.intensity = 1.05; sun.intensity = 2;
      }
      if (env === "space") { sun.position.copy(center).add(new THREE.Vector3(span * 0.75, span * 1.1, span * 0.5)); hemi.intensity = 1.05; }
      else { contacts = new ContactShadows(unit * 0.06); world.add(contacts.root); }
      if (quality === "low" && walls) for (const b of walls.beams) b.visible = false;
    }
    // slow frames lower the quality by itself: the mirror first, then the fine pixels
    const governor = new Governor(quality, !rm || held !== null, (q) => {
      rm!.setQuality(q); renderer.setPixelRatio(ratio(q)); resize();
      if (q === "low" && walls) for (const b of walls.beams) b.visible = false;
    });
    const mirrorY = setting.find((i) => i.kind === "ground")?.y ?? 0;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.zoomToCursor = true; // zoom toward what the student points at (a small body), not only the middle
    controls.dampingFactor = 0.08;
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

    let w = 1, h = 1;
    // the realistic look draws a new picture only when something in it changed (and for a moment after)
    let wake = Infinity;
    let axisColorSig = "";
    if (rm) rm.ready = () => { wake = performance.now(); axisColorSig = ""; };
    // the student turned or zoomed by hand: the picture is theirs (a new screen shape no longer refits it)
    let touched = false;
    controls.addEventListener("start", () => { touched = true; });
    let snapRef: ((v: ViewMode, instant?: boolean) => void) | null = null;
    const resize = () => {
      const nw = el.clientWidth || 1, nh = el.clientHeight || 1, changed = Math.abs(nw / nh - w / h) > 1e-3;
      w = nw; h = nh; wake = performance.now();
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = `${w}px`; renderer.domElement.style.height = `${h}px`;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (snapRef && changed && !touched && !tween) snapRef(viewRef.current, true);
    };
    resize();

    // camera moves: a short eased flight between the textbook view and the 3D view
    let tween: { from: { pos: THREE.Vector3; target: THREE.Vector3; fov: number }; to: ReturnType<typeof pose>; t0: number; ms: number } | null = null;
    let following = follow !== null;
    /**
     * Every camera keeps the bottom strip (64 px, at most a fifth of the height) free for the view buttons: the case is
     * fitted into the picture above it (a narrower field of view and a wider shape), and the aim is moved down by half
     * the strip, so nothing that moves ever goes under the buttons.
     */
    const stripped = (fov: number) => {
      const strip = Math.min(64, h * 0.2), tanF = Math.tan(((fov / 2) * Math.PI) / 180), tanE = (tanF * (h - strip)) / h;
      return { strip, tanF, aspect: w / (h - strip), fov: (2 * Math.atan(tanE) * 180) / Math.PI };
    };
    const lowered = (target: THREE.Vector3, dir: THREE.Vector3, dist: number, fov: number) => {
      const { strip, tanF } = stripped(fov), d = dir.clone().normalize();
      const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), d);
      if (right.lengthSq() < 1e-9) right.set(1, 0, 0);
      const up = new THREE.Vector3().crossVectors(d, right.normalize()).normalize();
      return target.clone().add(up.multiplyScalar(-(strip * dist * tanF) / h));
    };
    const followAt = (dir: THREE.Vector3, fov: number) => {
      if (follow === null) return null;
      const e = stripped(fov), f = followFit(followPoints(itemsRef.current), [dir.x, dir.y, dir.z], e.aspect, e.fov, follow);
      return f && { target: lowered(new THREE.Vector3(...f.target), dir, f.dist, fov).toArray() as V3, dist: f.dist };
    };
    // the camera's distance in the picture the part opened with (or the follower's own): labels keep their size there
    let refDist = 1;
    const labelScale = () => Math.min(1.45, Math.max(0.85, Math.pow(refDist / Math.max(1e-9, camera.position.distanceTo(controls.target)), 0.3)));
    const depth = (dist: number) => {
      camera.near = dist / 200; camera.far = dist * 20; camera.updateProjectionMatrix();
      if (world.fog instanceof THREE.Fog) { world.fog.near = dist * 2.2; world.fog.far = dist * (land ? 14 : 9); }
    };
    const snap = (v: ViewMode, instant = false) => {
      touched = false;
      // an authored view (with the bottom strip kept free), as it is, in the camera's own field of view
      const e = stripped(FOV[v.mode]), dirV = new THREE.Vector3(...views[v.mode].dir).normalize();
      const target = { ...pose(views[v.mode], e.aspect, e.fov), fov: FOV[v.mode] };
      target.target = lowered(target.target, dirV, target.dist, FOV[v.mode]);
      target.pos = target.target.clone().add(dirV.clone().multiplyScalar(target.dist));
      // the fixed picture of the whole case: the same direction as the view, standing where it holds every point
      const whole = fit && follow === null ? (() => {
        const f = followFit(fit, views[v.mode].dir, e.aspect, e.fov, 0, 1.1);
        if (!f) return null;
        const aim = new THREE.Vector3(...f.target);
        // a wide, low case: it stands low in the picture, under the wall or the sky, instead of over an empty floor
        if (scene.fx && dirV.y < 0.3 && setting.some((i) => i.kind === "ground")) aim.y += roomLift(fit, f, e.fov);
        return { target: lowered(aim, dirV, f.dist, FOV[v.mode]), dist: f.dist };
      })() : null;
      if (whole) { target.target.copy(whole.target); target.dist = whole.dist; target.pos = target.target.clone().add(new THREE.Vector3(...views[v.mode].dir).normalize().multiplyScalar(whole.dist)); }
      controls.minDistance = target.dist * (follow !== null ? 0.04 : whole ? 0.08 : 0.25); controls.maxDistance = target.dist * 4;
      // following: the same direction as the view, but looking at the bodies, from as close as they allow
      following = follow !== null;
      const f = followAt(new THREE.Vector3(...views[v.mode].dir).normalize(), FOV[v.mode]);
      if (f) { target.target.set(...f.target); target.dist = f.dist; target.pos = target.target.clone().add(new THREE.Vector3(...views[v.mode].dir).normalize().multiplyScalar(f.dist)); }
      depth(target.dist);
      refDist = target.dist;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (instant || reduce) {
        camera.position.copy(target.pos); controls.target.copy(target.target); camera.fov = target.fov; camera.updateProjectionMatrix();
        tween = null;
      } else tween = { from: { pos: camera.position.clone(), target: controls.target.clone(), fov: camera.fov }, to: target, t0: performance.now(), ms: 700 };
    };
    api.current = { snap };
    snapRef = snap;
    snap(viewRef.current, true);

    // labels: one HTML element per id
    const labels = new Map<string, { el: HTMLDivElement; key: string; w: number; h: number }>();
    const labelEl = (s: LabelSpec) => {
      const key = `${s.tone}|${s.tex ?? ""}|${s.heb ?? ""}|${s.texAfter ?? ""}`;
      let l = labels.get(s.id);
      if (!l || l.key !== key) {
        const div = l?.el ?? document.createElement("div");
        div.style.transformOrigin = "0 0"; // the zoom scale grows a label from its placed corner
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
    /** How many pixels a world length `len` stands up on the screen at `at` (whose screen point `c` is known). */
    const upPx = (at: THREE.Vector3, c: { x: number; y: number }, len: number) => { const e = toScreen(at.clone().addScaledVector(camera.up, len)); return Math.hypot(e.x - c.x, e.y - c.y); };

    // halos: an orange ring around what the part asks about, never smaller than a fingertip on a phone
    const halos = new Map<string, HTMLDivElement>();
    const placeHalos = (all: Item[]) => {
      const seen = new Set<string>();
      for (const it of all) {
        if (it.kind !== "halo") continue;
        seen.add(it.id);
        let d = halos.get(it.id);
        if (!d) { d = document.createElement("div"); d.className = "a3-halo"; ov.prepend(d); halos.set(it.id, d); }
        const at = new THREE.Vector3(...it.at), c = toScreen(at), r = Math.max(15, upPx(at, c, it.r) + 5);
        d.style.visibility = c.behind ? "hidden" : "visible";
        d.style.width = d.style.height = `${Math.round(2 * r)}px`;
        d.style.transform = `translate(${Math.round(c.x - r)}px, ${Math.round(c.y - r)}px)`;
      }
      for (const [id, d] of halos) if (!seen.has(id)) { d.remove(); halos.delete(id); }
    };
    // the positive direction's color is chosen from what is really behind the badge (owner, 2026-12-21): the rendered
    // pixels there are read once whenever the picture settles in a new pose or size (never every frame), and the
    // brightest clear color is picked (`pickAxisColor`, never an arrow's color)
    let axisColorAt = 0;
    const sampleAxis = () => {
      const ae = axisEl.current;
      if (!ae || !axis || !ae.offsetWidth) return;
      const sig = [camera.position.x, camera.position.y, camera.position.z, w, h].map((v) => v.toFixed(3)).join(",");
      const now = performance.now();
      if (sig === axisColorSig || now - axisColorAt < 250) return;
      axisColorSig = sig; axisColorAt = now;
      const gl = renderer.getContext(), dpr = renderer.getPixelRatio();
      const x = Math.max(0, Math.round(ae.offsetLeft * dpr)), bw = Math.max(1, Math.round(ae.offsetWidth * dpr));
      const bh = Math.max(1, Math.round(ae.offsetHeight * dpr)), y = Math.max(0, Math.round((h - ae.offsetTop - ae.offsetHeight) * dpr));
      const px = new Uint8Array(bw * bh * 4);
      try { gl.readPixels(x, y, bw, bh, gl.RGBA, gl.UNSIGNED_BYTE, px); } catch { return; }
      const sum = [0, 0, 0];
      for (let i = 0; i < px.length; i += 4) { sum[0] += px[i]; sum[1] += px[i + 1]; sum[2] += px[i + 2]; }
      const n = px.length / 4;
      // a room's wall is bright all over: one color for every part, also where the badge touches a window
      // (a workshop's too: the color that reads on its brick)
      ae.style.color = rm?.fx.room && scene.world === "workshop" ? pickAxisColor(BRICK) : pickAxisColor([sum[0] / n, sum[1] / n, sum[2] / n], rm?.fx.room ? 1.6 : 2.5);
    };
    // the positive direction, once, in the side margin: its screen direction follows the camera
    let axisAngle = NaN;
    const placeAxis = () => {
      const ae = axisEl.current;
      if (!ae || !axis) return;
      const c = toScreen(controls.target.clone()), e = toScreen(controls.target.clone().add(new THREE.Vector3(...axis).normalize().multiplyScalar(unit * 10)));
      const ang = Math.atan2(e.y - c.y, e.x - c.x);
      if (Math.abs(ang - axisAngle) < 1e-3) return;
      axisAngle = ang;
      const arrow = ae.firstElementChild as HTMLElement | null;
      if (arrow) arrow.style.transform = `rotate(${ang + Math.PI / 2}rad)`;
    };

    /**
     * Labels never jump (skill, Pillar 3). Each label rides with its anchor (a body, an arrow's tip, a pin) at its own
     * preferred place plus a fixed correction. The corrections are worked out (`layoutLabels`, with the bodies and arrow
     * shafts as obstacles) only when the picture changes: the camera moves (by hand, a view button, a new screen
     * shape) or a label appears; a new label is fitted in around the ones already placed, which stay put.
     * Zoom: labels grow gently when the student zooms in and shrink a little when they zoom out, inside a cap
     * (`labelScale`), so they never feel smaller close up and never swamp the picture.
     */
    const fixes = new Map<string, [number, number]>();
    let layoutSig: number[] = [];
    const placeLabels = (all: Item[]) => {
      const specs = labelSpecs(all);
      const z = labelScale(), boxes: LabelBox[] = [], seen = new Set<string>();
      for (const s of specs) {
        const l = labelEl(s); seen.add(s.id);
        if (!l.w) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }
        const anchor = new THREE.Vector3(...s.anchor), a = toScreen(anchor);
        // a name painted on a vehicle: the HTML label only while the painted plate is too small to read
        const painted = s.plate !== undefined && !a.behind && upPx(anchor, a, s.plate) >= 15;
        // a point's name goes with the point: one that is out of the picture sideways takes its name with it (what is asked stays)
        const gone = a.behind || painted || (s.id.startsWith("n") || s.id.startsWith("pin") ? a.x < -0.01 * w || a.x > 1.01 * w : false);
        l.el.style.visibility = gone ? "hidden" : "visible";
        if (gone) { fixes.delete(s.id); continue; }
        const W = l.w * z, H = l.h * z;
        let dir: [number, number] = [0.7, -0.7], gap = 6;
        if (s.dir) { const b = toScreen(anchor.clone().addScaledVector(new THREE.Vector3(...s.dir).normalize(), unit * 2)); dir = [b.x - a.x, b.y - a.y]; if (Math.hypot(...dir) < 1e-3) dir = [0.7, -0.7]; }
        else if (s.body !== undefined) gap = upPx(anchor, a, s.body) + 4;
        else if (s.perp) { const p = toScreen(new THREE.Vector3(...s.perp[0])), q = toScreen(new THREE.Vector3(...s.perp[1])); dir = [-(q.y - p.y), q.x - p.x]; if (dir[0] < 0) dir = [-dir[0], -dir[1]]; }
        else if (s.offsetPx) {
          const o = s.offsetPx, m = Math.hypot(o[0], o[1]);
          if (m < 1e-6) { dir = [0, -1]; gap = -H / 2; }
          else { dir = [o[0] / m, o[1] / m]; gap = m - edgeReach(W, H, dir); }
        }
        boxes.push({ id: s.id, ax: a.x, ay: a.y, w: W, h: H, dir, gap });
      }
      for (const id of fixes.keys()) if (!seen.has(id)) fixes.delete(id);
      // the picture changed: every label is placed again; else only the new ones, around the others
      // (a camera that follows the bodies by itself moves on every frame: its labels ride along with their corrections)
      const sig = following && !tween ? [NaN, NaN, NaN, NaN, NaN, NaN, NaN, w, h] : [camera.position.x, camera.position.y, camera.position.z, controls.target.x, controls.target.y, controls.target.z, camera.fov, w, h];
      const same = (v: number, i: number) => Object.is(v, layoutSig[i]) || Math.abs(v - layoutSig[i]) <= 1e-6 * Math.max(1, Math.abs(v));
      if (!sig.every(same)) { layoutSig = sig; fixes.clear(); }
      const pref = boxes.map(preferredCenter);
      if (boxes.some((b) => !fixes.has(b.id))) {
        const ready = boxes.map((b, i) => { const f = fixes.get(b.id), p = pref[i]; return f ? { ...b, at: [p[0] + f[0], p[1] + f[1]] as [number, number] } : b; });
        // only small bodies (balls, blocks, the station) keep labels off; a building or a tower is not an obstacle
        const obstacles: Obstacle[] = graph.bodies().filter((b) => b.r <= unit * 6).map((b) => { const c = toScreen(b.at); return { x: c.x, y: c.y, r: upPx(b.at, c, b.r) }; });
        // arrow shafts too: a label never lies on an arrow (its own arrow's label sits just past the tip)
        for (const it of all) {
          if (it.kind !== "arrow" || Math.hypot(...it.vec) < 1e-9) continue;
          const a = toScreen(new THREE.Vector3(...it.from)), b = toScreen(new THREE.Vector3(it.from[0] + it.vec[0], it.from[1] + it.vec[1], it.from[2] + it.vec[2]));
          if (a.behind || b.behind) continue;
          const n = Math.min(10, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 14));
          for (let i = 0; i <= n; i++) obstacles.push({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n, r: 5, owner: it.id });
        }
        // and the positive-direction badge in the corner
        const ab = axisEl.current;
        if (ab && ab.offsetWidth) obstacles.push({ x: ab.offsetLeft + ab.offsetWidth / 2, y: ab.offsetTop + ab.offsetHeight / 2, r: Math.hypot(ab.offsetWidth, ab.offsetHeight) / 2 + 4 });
        const pos = layoutLabels(ready, obstacles, { w, h });
        boxes.forEach((b, i) => { if (!fixes.has(b.id)) fixes.set(b.id, [pos[b.id][0] - pref[i][0], pos[b.id][1] - pref[i][1]]); });
      }
      // a label that rides toward the edge stays whole on the screen (kept inside by 4 px). A label pushed onto the edge
      // never lies on the positive-direction badge in the corner or on another label: it steps down past what it would cover
      type Rect = { l: number; t: number; r: number; b: number };
      const ae = axisEl.current, taken: Rect[] = [];
      if (ae && ae.offsetWidth) taken.push({ l: ae.offsetLeft - 4, t: ae.offsetTop - 4, r: ae.offsetLeft + ae.offsetWidth + 4, b: ae.offsetTop + ae.offsetHeight + 4 });
      const placed = boxes.map((b, i) => {
        const x0 = pref[i][0] + (fixes.get(b.id) ?? [0, 0])[0] - b.w / 2, y0 = pref[i][1] + (fixes.get(b.id) ?? [0, 0])[1] - b.h / 2;
        const x = Math.min(Math.max(x0, 4), w - b.w - 4), y = Math.min(Math.max(y0, 4), h - b.h - 4);
        return { b, x, y, pushed: x !== x0 || y !== y0 };
      });
      for (const q of placed) if (!q.pushed) taken.push({ l: q.x, t: q.y, r: q.x + q.b.w, b: q.y + q.b.h });
      for (const q of placed) {
        if (q.pushed) {
          for (let k = 0; k < taken.length; k++) {
            const r = taken[k];
            if (q.x < r.r && q.x + q.b.w > r.l && q.y < r.b && q.y + q.b.h > r.t) { q.y = r.b + 2; k = -1; }
          }
          taken.push({ l: q.x, t: q.y, r: q.x + q.b.w, b: q.y + q.b.h });
        }
        labels.get(q.b.id)!.el.style.transform = `translate(${Math.round(q.x)}px, ${Math.round(q.y)}px) scale(${z.toFixed(3)})`;
      }
      for (const [id, l] of labels) if (!seen.has(id)) { l.el.remove(); labels.delete(id); }
    };

    // zooming or panning by hand: the student takes the camera (the view buttons give it back to the follower)
    const stop = () => { following = false; };
    const onPointer = (e: PointerEvent) => { if (e.button === 2 || e.shiftKey || e.ctrlKey || e.metaKey) stop(); };
    const onTouch = (e: TouchEvent) => { if (e.touches.length > 1) stop(); };
    renderer.domElement.addEventListener("wheel", stop, { passive: true });
    renderer.domElement.addEventListener("pointerdown", onPointer);
    renderer.domElement.addEventListener("touchstart", onTouch, { passive: true });

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, visible = true, lastItems: Item[] | null = null, last = 0, drew = false;
    const eye = new THREE.Vector3(), aim = new THREE.Vector3();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      if (!visible) return;
      if (following && !tween) {
        // ease toward the picture that holds the whole case, keeping the student's direction of view: the aim follows
        // quickly (0.12 s, so a falling body never leaves the picture), the zoom changes slowly (0.5 s, no jumps)
        const off = camera.position.clone().sub(controls.target), dir = off.clone().normalize();
        const f = followAt(dir, camera.fov);
        if (f) {
          const e = 1 - Math.exp(-dt / 0.5), dist = off.length() + (f.dist - off.length()) * e;
          controls.target.lerp(new THREE.Vector3(...f.target), 1 - Math.exp(-dt / 0.12));
          camera.position.copy(controls.target).add(dir.multiplyScalar(dist));
          depth(dist); refDist = dist;
        }
      }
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
      if (itemsRef.current !== lastItems) {
        lastItems = itemsRef.current; wake = now;
        const all = [...setting, ...lastItems].filter((i) => i.kind !== "halo" && !(land && i.kind === "scenery" && i.type === "mountains"));
        graph.sync(all); contacts?.update(all);
      }
      if (rm) {
        if (tween || eye.distanceToSquared(camera.position) + aim.distanceToSquared(controls.target) > 1e-12 * camera.far) { eye.copy(camera.position); aim.copy(controls.target); wake = now; }
        // awake for 0.4 s after the last change, so the badge in the corner can still read the pixels behind it
        if (now - wake > 400 && !graph.pulses) { drew = false; return; }
        if (drew) governor.frame(dt * 1000);
        drew = true;
        if (rm.mirror && governor.quality === "high") rm.mirror.render(renderer, world, camera, mirrorY, graph.floors);
      }
      graph.tick(now, reduceMotion);
      if (deep) { deep.position.copy(camera.position); deep.scale.setScalar(camera.far * 0.95); }
      if (stars) { stars.position.copy(camera.position); stars.scale.setScalar(camera.far * 0.9); }
      renderer.render(world, camera);
      sampleAxis();
      placeLabels([...setting, ...(lastItems ?? [])]);
      placeHalos(lastItems ?? []);
      placeAxis();
    };
    raf = requestAnimationFrame(tick);

    const ro = new ResizeObserver(() => { resize(); });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(el);
    // the host page may switch light/dark (data-theme on any ancestor): recolor
    const recolor = () => { wake = performance.now(); palette = readPalette(el, bright); graph.setPalette(palette); if (!env) world.background = palette.paper.clone(); };
    const mo = new MutationObserver(recolor);
    for (let n: Element | null = el; n; n = n.parentElement) mo.observe(n, { attributes: true, attributeFilter: ["data-theme", "class"] });

    return () => {
      cancelAnimationFrame(raf);
      renderer.domElement.removeEventListener("wheel", stop);
      renderer.domElement.removeEventListener("pointerdown", onPointer);
      renderer.domElement.removeEventListener("touchstart", onTouch);
      ro.disconnect(); io.disconnect(); mo.disconnect();
      controls.dispose();
      graph.dispose();
      walls?.dispose(); contacts?.dispose(); rm?.dispose(); land?.dispose(); if (decor) drop(decor);
      bg?.dispose();
      if (deep) { deep.geometry.dispose(); deep.material.map?.dispose(); deep.material.dispose(); }
      if (stars) { stars.geometry.dispose(); (stars.material as THREE.Material).dispose(); }
      renderer.dispose();
      renderer.forceContextLoss(); // a browser keeps only 16 contexts: going over many parts on one page would lose the live one
      renderer.domElement.remove();
      for (const l of labels.values()) l.el.remove();
      for (const d of halos.values()) d.remove();
      api.current = null;
    };
  }, [scene, views, follow, fit, axis]);

  useEffect(() => {
    viewRef.current = view;
    api.current?.snap(view);
  }, [view]);

  if (failed) return <p className="rounded-xl border border-line bg-surface p-4 text-sm">התצוגה התלת-ממדית לא נתמכת בדפדפן הזה.</p>;
  return (
    <div ref={host} role="img" aria-label={label} data-world={scene.world} className="anim3d relative h-full w-full overflow-hidden">
      <div ref={overlay} className="pointer-events-none absolute inset-0" />
      {axis && (
        // a horizontal positive direction sits in the top corner (the motion runs across the middle of the picture, from
        // edge to edge); an up or down direction in the side margin, as approved in the pilot
        <div ref={axisEl} className={`a3-axis pointer-events-none absolute left-3 ${Math.abs(axis[0]) > Math.abs(axis[1]) ? "top-3" : "top-1/2 -translate-y-1/2"}`} aria-hidden="true">
          <svg viewBox="-14 -30 28 60" width="28" height="60"><path d="M0 26 V-20 M-7 -12 L0 -24 L7 -12" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span className="a3-axis-plus">+</span>
        </div>
      )}
    </div>
  );
}
