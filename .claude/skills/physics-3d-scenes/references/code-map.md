# Code map and known gaps

## Where things live

| Purpose | File |
|---|---|
| Verified 2D model of a question (`formula()`, `simulation()`, parts) | `src/lib/animations/q/<id>.ts`, kits in `src/lib/animations/kits.ts` |
| Browser-free engine (tested) | `src/lib/animations/engine.ts` |
| 3D item and scene types (`Item`, `Scene3D`, `Part3`, `Graph3`) | `src/lib/animations3d/types.ts` |
| Geometry and layout helpers (`structurePoints`, `followFit`, `layoutLabels`, `vehicleBox`) | `src/lib/animations3d/math.ts` |
| Scene kit: `exact`, `asked`, `ask`, `trail`, `measure`, `road`, `roadIds`, `halo`, `name`, `compact`, `partWindow`, `partHolds`, `partCamera`, `fitPoints`, `partScale`, `isVector` | `src/lib/animations3d/scenes/_kit.ts` |
| One scene per question, registered in the index | `src/lib/animations3d/scenes/<id>.ts`, `scenes/index.ts` |
| Meshes and materials (box looks, vehicle, pulley, spring, track, tower, planet) | `src/components/animation3d/primitives.ts` |
| Worlds and floors (`FLOOR`, `floorTexture`, `TILE_M`) | `src/components/animation3d/environment.ts` |
| Person | `src/components/animation3d/actor.ts` |
| Renderer, camera, labels, bottom strip | `src/components/animation3d/Viewport3D.tsx` |
| Player UI: parts tabs, play, arrows button, side panel, graph | `src/components/animation3d/Player3D.tsx` |
| Theme tokens `--d-*` (light and dark) | `src/app/globals.css` (`.anim3d`) |
| Review pages | `src/app/demo/3d/` (`/demo/3d`, `/demo/3d/<id>`) |
| Tests | `src/lib/animations3d/scenes.test.ts` (one `describe` per batch plus the retroactive audit) |

Part options (`Part3`): `still`, `continuous`, `holds`, `to`, `pace`, `scale`, `views`, `follow`, `caption`, `note`,
`fine`, `panel` (`rows`, `graph`).

## Known gaps between this standard and the code (as of 2026-12-15)

These are standards adopted on 2026-12-15 that today's code does not fully meet yet. Fix them in shared code, test
them, and re-check every approved scene visually afterwards (the pilot is frozen in content, but shared rendering
fixes apply to it).

1. **Depth precision:** `Viewport3D.tsx` creates `new THREE.WebGLRenderer({ antialias: true })` with no
   `logarithmicDepthBuffer`; `polygonOffset` is used only for the names painted on bodies (`primitives.ts`), and flat
   layers (road, markings, ground) are not offset in proportion to the scene size. Long scenes (2015 q1,
   180 km) are at risk of road and marking flicker.
2. **Label motion:** `Viewport3D.tsx` runs `layoutLabels` with body and arrow obstacles on every frame, so labels can
   shift during playback. The standard asks for fixed lanes, with overlap avoidance once per part or after a manual
   camera change.
3. **Label scaling with zoom:** labels are HTML at a fixed pixel size; there is no gentle zoom-dependent scale with a
   min/max cap yet.
4. **Outdoor floor:** the grass texture base color is `#79a94f`. Review it against the "muted, no neon green" rule
   with the owner before changing it, because the outdoor pilots were approved with it.
5. **Track-point pins:** points like `M`, `N`, `P` are a thin dashed line plus a text label today (e.g. 2015 q1,
   2011 q1), not 3D pins or markers.

When a gap is fixed, delete its line here in the same commit.
