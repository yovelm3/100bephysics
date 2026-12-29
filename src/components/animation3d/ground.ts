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
export function landscape(file: string, turn: number, haze: string, ready: () => void) {
  const map = new THREE.TextureLoader().load(asset(`/ground/${file}.jpg`), () => { mat.uniforms.on.value = 1; ready(); });
  map.wrapS = THREE.RepeatWrapping; map.anisotropy = 4; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { map: { value: map }, turn: { value: turn }, on: { value: 0 }, far: { value: new THREE.Color(haze) } },
    vertexShader: "varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = vec4(p.xy, 0.0, p.w); }",
    fragmentShader: `varying vec3 vD; uniform sampler2D map; uniform float turn, on; uniform vec3 far;
      void main(){ vec3 d = normalize(vD); float az = atan(d.x, -d.z) / 6.2831853, el = degrees(asin(d.y)) * ${WIDE}.0 - 1.6;
        vec3 c = texture2D(map, vec2(az * ${WIDE}.0 + turn, clamp((el - ${LOW}.0) / ${HIGH - LOW}.0, 0.002, 0.998))).rgb;
        // where the photo meets the scene's own ground, both fade into the same far color
        vec3 hz = pow(far, vec3(1.0 / 2.2)); c = mix(c, hz, 0.9 * (1.0 - smoothstep(-2.2, 1.2, el)));
        gl_FragColor = vec4(mix(vec3(0.75, 0.84, 0.92), c, on), 1.0); }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), mat);
  m.renderOrder = -1000; m.frustumCulled = false;
  return { mesh: m, dispose() { map.dispose(); mat.dispose(); m.geometry.dispose(); } };
}
/** The landscape the owner picked (2026-12-29: green hills and clouds): file, where it starts (turns), the color of its far ground. */
export const SKY = ["sky", 0.55, "#74844f"] as const;
/** Trying another landscape on a review page: `?land=file,turn,rrggbb[,snow]`. */
export function triedLand(): { file: string; turn: number; haze: string; snow: boolean } | null {
  const m = /^([a-z0-9_]+),([\d.]+),([0-9a-f]{6})(,snow)?$/.exec(new URLSearchParams(window.location.search).get("land") ?? "");
  return m && { file: m[1], turn: Number(m[2]), haze: `#${m[3]}`, snow: !!m[4] };
}
