import type { Scene3D } from "../types";

/** The 3D pilot scenes, by exercise id. Each file exports `scene`, built on the verified 2D spec of the same exercise. */
export const SCENES3D: Record<string, () => Promise<{ scene: Scene3D }>> = {
  "bagrut-2009-q1": () => import("./bagrut-2009-q1"),
  "bagrut-1999-q2": () => import("./bagrut-1999-q2"),
  "bagrut-2007-q4": () => import("./bagrut-2007-q4"),
  "bagrut-2005-q5": () => import("./bagrut-2005-q5"),
  "bagrut-2015-q5": () => import("./bagrut-2015-q5"),
  // batch 1: the first 10 kinematics questions, in the order of the topics
  "bagrut-2015-q1": () => import("./bagrut-2015-q1"),
  "bagrut-2002-q1": () => import("./bagrut-2002-q1"),
  "bagrut-2008-q1": () => import("./bagrut-2008-q1"),
  "bagrut-2011-q1": () => import("./bagrut-2011-q1"),
  "bagrut-2016-q1": () => import("./bagrut-2016-q1"),
  "bagrut-1980w-q2": () => import("./bagrut-1980w-q2"),
  "bagrut-1984c-q2": () => import("./bagrut-1984c-q2"),
  "bagrut-1981-q1": () => import("./bagrut-1981-q1"),
  "bagrut-1984-q1": () => import("./bagrut-1984-q1"),
  "bagrut-1988-q1": () => import("./bagrut-1988-q1"),
};
