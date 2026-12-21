# Code map and known gaps

## Where things live

| Purpose | File |
|---|---|
| Verified 2D model of a question (`formula()`, `simulation()`, parts) | `src/lib/animations/q/<id>.ts`, kits in `src/lib/animations/kits.ts` |
| Browser-free engine (tested) | `src/lib/animations/engine.ts` |
| 3D item and scene types (`Item`, `Scene3D` with `growing`, `Part3`, `Graph3` with `x.at` for a graph whose x is not the time, `Panel3` with `legend: Legend3[]`) | `src/lib/animations3d/types.ts` |
| Geometry and layout helpers (`structurePoints`, `followFit`, `layoutLabels` with `pinned` boxes, `preferredCenter`, `vehicleBox`) | `src/lib/animations3d/math.ts` |
| Scene kit: `exact`, `asked`, `ask`, `trail`, `measure`, `road` (+ `ROAD_LIFT`, light `asphalt`), `forestRoad`, `sceneryIds`, `roadIds`, `meetNote`, `SKETCH_NOTE`, `halo`, `name`, `compact`, `partWindow`, `partHolds`, `partCamera`, `fitPoints`, `partScale`, `isVector` | `src/lib/animations3d/scenes/_kit.ts` |
| One scene per question, registered in the index | `src/lib/animations3d/scenes/<id>.ts`, `scenes/index.ts` |
| Meshes and materials (`metallic` + `SHINE` for all metal, no env map; box looks, vehicle with its name plate `VEHICLE_PLATE`, pin, pulley, spring, track, tower, planet with `look: "moon"` and `at`, see-through rotor `drum` with a dropping floor, electric `fan` with turning blades) | `src/components/animation3d/primitives.ts` |
| Worlds and floors (`FLOOR`, `floorTexture`, `TILE_M`), road scenery (`scenery`: pines, mountains, marker posts) | `src/components/animation3d/environment.ts` |
| Person (`yaw` turns it to any heading, e.g. facing a rotor's axle) | `src/components/animation3d/actor.ts` |
| Renderer (log depth buffer, studio key and rim lights, no PMREM), camera, labels, bottom strip | `src/components/animation3d/Viewport3D.tsx` |
| Player UI: parts tabs, play, arrows button, side panel, graph, arrows legend (`LegendRow`) | `src/components/animation3d/Player3D.tsx` |
| Theme tokens `--d-*` (light and dark) | `src/app/globals.css` (`.anim3d`) |
| Review pages | `src/app/demo/3d/` (`/demo/3d` by round or `?view=year` by Bagrut exam, `/demo/3d/<id>?exam=…` steps through one exam) |
| Bagrut year and exam of a question (`examOf`, `groupByYear`), shared by `/practice?view=year` and `/demo/3d` | `src/lib/exam-year.ts` |
| Owner rules of 2026-12-21: `relevantOnly(scene, {part: ids})` drops arrows a part is not about; `Row3.table` (one data table, never wrapped); `Part3.circle` (faint dashed circle of a circular stretch only); `Part3.afterGraph` (drawn only once the part is solved, `solved` on the player); `pickAxisColor` (axis badge color sampled from the rendered background); track `look: "ice"` (solid deck), box `look: "wood"`, actor `character: "skater"` | `_kit.ts`, `types.ts`, `math.ts`, `Player3D.tsx`, `Viewport3D.tsx`, `primitives.ts`, `actor.ts` |
| Exercise page: the 3D scene replaces the static figure and the 2D animation; "לפתרון המלא" opens the solution under it | `src/app/exercise/[id]/ExercisePlayer.tsx`, `src/components/animation3d/registry.ts` |
| Tests | `src/lib/animations3d/scenes.test.ts` (one `describe` per batch plus the retroactive audit; `STILL_TEXT` lists the scenes whose text must never move) |
| Browser check: zero console, page and WebGL errors on every part | `e2e/3d-console.cjs` (`npm run e2e:3d -- <ids>`) |

Part options (`Part3`): `still`, `continuous`, `holds`, `to`, `pace`, `scale`, `views`, `follow`, `caption`, `note`,
`fine`, `panel` (`given`, `asked`, `graph`, `legend`), `circle`, `afterGraph`.

## Known gaps between this standard and the code

None open (2026-12-15). Fixed in the engine upgrade of 2026-12-15:

- depth: `logarithmicDepthBuffer` on the renderer (the atmosphere shader carries the logdepth chunks), and `road()`
  lifts shoulders, asphalt and markings in proportion to the road's width (`ROAD_LIFT`, 0.3 %); no `polygonOffset` (it does
  not act on a log depth buffer), name plates sit a real gap off the face;
- labels: `layoutLabels` runs only when the layout signature changes (the camera pose, fov and size; while following,
  only the size); in between every label keeps its correction from `preferredCenter`, so nothing jumps while playing;
- label scale: `clamp((refDist / dist)^0.3, 0.85, 1.45)`, never smaller when zooming in;
- outdoor: muted olive-sage grass `#7d8f6a`, patches wrapped across the tile edges (no seams), sky to a light haze `#dfe6ea` at the horizon (owner, 2026-12-15);
- pins: `{ kind: "pin" }` (M, P, N in 2015 q1, and its GPS records).

Note: 2011 q1's M, A, N, P are marks on the moving paper tape, so they keep a small text label that rides with the
dot (a pin would read as a place on the plank).

Open (2026-12-16): the pilot scenes and batch 1 apart from 2015 q1 and 2002 q1 still have labels that ride on moving
bodies or arrows (allowed before the text-never-moves rule). They are owner-approved, so they change only on his word;
when he asks, move their vector labels into `panel.legend`, paint the names, and add the ids to `STILL_TEXT`.

When a new gap is found, add a line here; when it is fixed, delete it in the same commit.
