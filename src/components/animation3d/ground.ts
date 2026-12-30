import type { Place3 } from "@/lib/animations3d/types";
import * as THREE from "three";
import { asset } from "./assets";

/**
 * The outdoor ground of the realistic look (owner, 2026-12-29: "the grass looks like a uniform carpet"): photos of real
 * ground from Poly Haven (CC0, `public/ground/CREDITS.md`) instead of one small drawing that repeats.
 * Only the ground: no body, arrow, label or motion depends on it.
 *
 * Why it does not repeat: the photo is read at the size that fits its distance from the camera (about one photo pixel to
 * one screen pixel), so one photo covers the whole width of the picture near and far, and a scene of 4 km gets as much
 * detail as one of 5 m. Close by it is grass with twigs and bare earth; from afar it is a field seen from high up.
 */
const VERT = "varying vec2 vA3g;\n#include <common>";
const PARS = `
uniform sampler2D a3Grass, a3Field, a3Soil; uniform float a3PerM, a3Ready, a3Snow; varying vec2 vA3g;
float a3Hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float a3Noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(a3Hash(i), a3Hash(i + vec2(1, 0)), f.x), mix(a3Hash(i + vec2(0, 1)), a3Hash(i + vec2(1, 1)), f.x), f.y); }
float a3Fbm(vec2 p){ return 0.5 * a3Noise(p) + 0.3 * a3Noise(p * 2.17 + 7.3) + 0.2 * a3Noise(p * 4.61 + 3.1); }
// one photo, turned and moved differently at every size, so two sizes never line up
vec3 a3Photo(vec2 m, float lvl, vec2 dx, vec2 dy){
  float s = 2.0 * exp2(lvl), a = lvl * 2.4; mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a));
  vec2 q = r * m / s + lvl * vec2(0.37, 0.61), gx = r * dx / s, gy = r * dy / s;
  // earth shows between the grass in patches of a few steps; the far sizes are the field from above
  vec3 near = mix(textureGrad(a3Grass, q, gx, gy).rgb, textureGrad(a3Soil, q * 1.31, gx * 1.31, gy * 1.31).rgb, smoothstep(0.53, 0.66, a3Fbm(m * 0.55 + 11.0)) * 0.85);
  return mix(near, textureGrad(a3Field, q * 0.7, gx * 0.7, gy * 0.7).rgb, smoothstep(1.0, 3.0, lvl));
}`;
const MAP = `
{
  vec2 m = vA3g * a3PerM, dx = dFdx(m), dy = dFdy(m);
  float px = min(length(dx), length(dy)), l = clamp(log2(max(px, 1e-6) * 1024.0 / 2.0) + 0.2, 0.0, 16.0), f = floor(l);
  vec3 c = mix(a3Photo(m, f, dx, dy), a3Photo(m, f + 1.0, dx, dy), smoothstep(0.15, 0.85, l - f));
  // slow changes of the field itself: drier and greener stretches, at the size of the picture
  float w = 1.0 / (max(px, 1e-6) * 420.0), wl = floor(log2(w)), wf = fract(log2(w));
  float big = mix(a3Fbm(m * exp2(wl)), a3Fbm(m * exp2(wl + 1.0)), wf);
  c *= mix(vec3(0.84, 0.9, 0.82), vec3(1.2, 1.12, 1.02), smoothstep(0.25, 0.75, big));
  // snow: the same ground's light and dark, soft and white
  c = mix(c, vec3(0.6, 0.64, 0.69) * (0.86 + 0.14 * smoothstep(0.03, 0.2, dot(c, vec3(0.333)))), a3Snow);
  diffuseColor.rgb = mix(vec3(0.14, 0.17, 0.065), c, a3Ready) * A3_GAIN;
}`;

/** The ground's material: the photos above, on world coordinates (`k` scene units to a meter). */
export function photoGround(m: THREE.MeshStandardMaterial, k: number, snow: boolean, ready: () => void): THREE.Texture[] {
  let left = 3;
  const on = { value: 0 }, tl = new THREE.TextureLoader();
  const one = (f: string) => {
    const t = tl.load(asset(`/ground/${f}`), () => { if (--left === 0) { on.value = 1; ready(); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const [grass, field, soil] = ["grass.jpg", "field.jpg", "soil.jpg"].map(one);
  m.map?.dispose(); m.map = null; m.roughness = 1; m.metalness = 0;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { a3Grass: { value: grass }, a3Field: { value: field }, a3Soil: { value: soil }, a3PerM: { value: 1 / k }, a3Ready: on, a3Snow: { value: snow ? 1 : 0 } });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", VERT).replace("#include <begin_vertex>", "#include <begin_vertex>\nvA3g = (modelMatrix * vec4(position, 1.0)).xz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\n#define A3_GAIN 1.45\n${PARS}`).replace("#include <map_fragment>", MAP);
  };
  m.customProgramCacheKey = () => "a3:photoGround";
  return [grass, field, soil];
}

/**
 * A photo of a real landscape all around the scene (Poly Haven, CC0). The scene's camera is a long lens that sees only
 * about 15 degrees, so the landscape is read three times wider (`WIDE`): hills and clouds instead of one blurred cloud.
 */
const WIDE = 3, LOW = -6, HIGH = 48;
export function landscape({ file, turn, haze, soft = 0 }: Land, ready: () => void) {
  const map = new THREE.TextureLoader().load(asset(`/ground/${file}.jpg`), () => { mat.uniforms.on.value = 1; ready(); });
  map.wrapS = THREE.RepeatWrapping; map.anisotropy = 4; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { map: { value: map }, turn: { value: turn }, on: { value: 0 }, soft: { value: soft }, far: { value: new THREE.Color(haze) } },
    vertexShader: "varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = vec4(p.xy, 0.0, p.w); }",
    fragmentShader: `varying vec3 vD; uniform sampler2D map; uniform float turn, on, soft; uniform vec3 far;
      void main(){ vec3 d = normalize(vD); float az = atan(d.x, -d.z) / 6.2831853, el = degrees(asin(d.y)) * ${WIDE}.0 - 1.6;
        vec3 c = texture2D(map, vec2(az * ${WIDE}.0 + turn, clamp((el - ${LOW}.0) / ${HIGH - LOW}.0, 0.002, 0.998))).rgb;
        // where the photo meets the scene's own ground, both fade into the same far color
        vec3 hz = pow(far, vec3(1.0 / 2.2)); c = mix(c, hz, mix(1.0, 0.9, smoothstep(-5.8, -3.0, el)) * (1.0 - smoothstep(-2.2, 1.2, el)));
        c = mix(c, vec3(0.86, 0.91, 0.95), soft * smoothstep(-2.2, 1.2, el));
        gl_FragColor = vec4(mix(vec3(0.75, 0.84, 0.92), c, on), 1.0); }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), mat);
  m.renderOrder = -1000; m.frustumCulled = false;
  return { mesh: m, dispose() { map.dispose(); mat.dispose(); m.geometry.dispose(); } };
}
/** `soft`: a busy photo is paled by the air in front of it, so the bodies and arrows stay the brightest thing in the picture. */
type Land = { file: string; turn: number; haze: string; snow?: boolean; soft?: number };

/**
 * What stands behind an outdoor case (owner, 2026-12-29 and 30): the background tells the question's own story. The hills
 * are his pick; the others are the same kind of real, sunny panorama. File, where it starts (turns), the far ground's color.
 */
export const PLACES: Record<Place3 | "hills", Land> = {
  hills: { file: "sky", turn: 0.55, haze: "#74844f" },
  stadium: { file: "stadium", turn: 0.3, haze: "#74844f", soft: 0.3 },
  snow: { file: "snow", turn: 0.57, haze: "#c4cad3", snow: true },
  city: { file: "city", turn: 0.36, haze: "#74844f" },
  // the trees of a park; the rides themselves stand in front of them (`funfair`)
  fair: { file: "park", turn: 0.6, haze: "#74844f" },
};

/** An amusement park far behind the case: a big wheel, a roller coaster and striped tents. It stands still, always. */
export function funfair(center: THREE.Vector3, y: number, span: number): THREE.Group {
  const g = new THREE.Group(), mats = new Map<string, THREE.MeshStandardMaterial>();
  const mat = (c: string) => { let m = mats.get(c); if (!m) mats.set(c, (m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, fog: false }))); return m; };
  const add = (geo: THREE.BufferGeometry, c: string, x: number, yy: number, z: number) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, yy, z); g.add(m); return m; };
  const bar = (a: THREE.Vector3, b: THREE.Vector3, r: number, c: string) => {
    const d = b.clone().sub(a), m = add(new THREE.CylinderGeometry(r, r, d.length(), 6), c, 0, 0, 0);
    m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  };
  const p = (x: number, yy: number, z: number) => new THREE.Vector3(x, yy, z);
  const CABINS = ["#f7a8c4", "#ffe082", "#9be3d6", "#c5b3ee", "#fff3d6"];
  // the big wheel
  const WX = -0.98, WR = 0.5, WY = 0.62;
  for (const z of [-0.03, 0.03]) add(new THREE.TorusGeometry(WR, 0.011, 8, 64), "#fdf6e6", WX, WY, z);
  add(new THREE.TorusGeometry(WR * 0.55, 0.007, 8, 48), "#ffd54f", WX, WY, 0);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8, e = p(WX + WR * Math.cos(a), WY + WR * Math.sin(a), 0);
    bar(p(WX, WY, 0), e, 0.005, "#fdf6e6");
    add(new THREE.SphereGeometry(0.04, 12, 10), CABINS[i % 5], e.x, e.y - 0.045, 0.02);
  }
  for (const s of [-1, 1]) bar(p(WX, WY, 0.06), p(WX + s * 0.28, 0, 0.1), 0.017, "#8fd6ca");
  add(new THREE.SphereGeometry(0.045, 16, 12), "#f7a8c4", WX, WY, 0.06);
  // the roller coaster: two rails on white posts
  const hill = (x: number) => 0.2 + 0.42 * Math.exp(-(((x - 0.62) / 0.2) ** 2)) + 0.27 * Math.exp(-(((x - 1.2) / 0.17) ** 2)) + 0.12 * Math.exp(-(((x - 0.12) / 0.15) ** 2));
  const pts = Array.from({ length: 60 }, (_, i) => p(-0.35 + (i * 2.15) / 59, 0, 0)).map((q) => p(q.x, hill(q.x), -0.45));
  for (const dz of [0, 0.07]) add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.013, 6), "#f7a8c4", 0, 0, dz);
  pts.forEach((q, i) => { if (i % 4 === 0) bar(p(q.x, 0, q.z), q, 0.007, "#fdf6e6"); });
  // striped tents
  const stripes = (a: string) => { const c = document.createElement("canvas"); c.width = 256; c.height = 4; const x = c.getContext("2d")!; for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? "#fff6e3" : a; x.fillRect(i * 16, 0, 16, 4); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  for (const [x, z, r, c] of [[-0.52, 0.1, 0.15, "#ec8fb0"], [1.02, 0.12, 0.23, "#5bbfae"], [1.45, 0, 0.17, "#f2c14e"], [-1.6, 0.05, 0.18, "#5bbfae"]] as [number, number, number, string][]) {
    const m = new THREE.MeshStandardMaterial({ map: stripes(c), roughness: 0.8, fog: false });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 0.8, 32), m), roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.18, r * 0.85, 32), m);
    body.position.set(x, r * 0.4, z); roof.position.set(x, r * 1.22, z); g.add(body, roof);
    add(new THREE.SphereGeometry(r * 0.08, 10, 8), "#ffd54f", x, r * 1.68, z);
  }
  g.scale.setScalar(span); g.position.set(center.x, y, center.z - 1.9 * span);
  return g;
}
/** The town around a roundabout seen from above: pavements, trees and flat roofs, all outside the roads (`r`: its edge). */
export function town(r: number, y: number): THREE.Group {
  const g = new THREE.Group(), std = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 });
  const pave = std("#cfc8ba"), leaf = [std("#4f7d43"), std("#5f8f4c")], walls = std("#e9e2d4"), roofs = ["#d9cdb8", "#b9c4c4", "#c9a58f", "#dfe3e0"].map(std);
  const put = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, yy: number, z: number) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y + yy, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  for (let q = 0; q < 4; q++) {
    // between two roads (which leave at 45 degrees): a pavement along the ring, a row of trees, then houses
    const a0 = (q * Math.PI) / 2, turn = (x: number, z: number) => [x * Math.cos(a0) - z * Math.sin(a0), x * Math.sin(a0) + z * Math.cos(a0)] as const;
    put(new THREE.RingGeometry(r * 1.03, r * 1.12, 48, 1, a0 - 0.52, 1.04).rotateX(-Math.PI / 2), pave, 0, r * 0.004, 0);
    for (let i = -2; i <= 2; i++) { const t = i * 0.2, [x, z] = turn(r * 1.24 * Math.cos(t), r * 1.24 * Math.sin(t)); put(new THREE.IcosahedronGeometry(r * (0.055 + 0.012 * ((i + 5) % 3)), 1), leaf[(i + 4) % 2], x, r * 0.06, z); }
    for (const [d, s, w, h, c] of [[1.55, -0.32, 0.36, 0.2, 0], [1.55, 0.3, 0.42, 0.14, 1], [2.02, -0.55, 0.42, 0.24, 2], [2.05, 0, 0.44, 0.18, 3], [2.02, 0.56, 0.42, 0.26, 0], [2.55, -0.3, 0.5, 0.3, 1], [2.55, 0.4, 0.5, 0.22, 2]]) {
      const [x, z] = turn(d * r, s * r), b = put(new THREE.BoxGeometry(r * 0.36, r * h, r * w), walls, x, (r * h) / 2, z), t = put(new THREE.BoxGeometry(r * 0.33, r * 0.012, r * (w - 0.03)), roofs[(c + q) % 4], x, r * h, z), u = put(new THREE.BoxGeometry(r * 0.07, r * 0.05, r * 0.09), pave, x + r * 0.06, r * (h + 0.02), z);
      b.rotation.y = t.rotation.y = u.rotation.y = -a0;
    }
  }
  return g;
}

/** Frees a group's shapes, materials and pictures. */
export function drop(g: THREE.Object3D) {
  g.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); const m = o.material as THREE.MeshStandardMaterial; m.map?.dispose(); m.dispose(); } });
}
