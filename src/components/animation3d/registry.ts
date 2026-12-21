import dynamic from "next/dynamic";
import { createElement, type ComponentType } from "react";
import { SCENES3D } from "@/lib/animations3d/scenes";

type Props = { part: number; solved?: boolean; onSolution?: () => void };

/**
 * 3D animated figures by exercise id (pilot). Each receives the part index (0 = א). three.js loads only in the browser,
 * only when a 3D figure is shown. Self-contained: no auth, no database; colors from the page's `--d-*` variables.
 */
export const ANIMATIONS_3D: Record<string, ComponentType<Props>> = Object.fromEntries(
  Object.entries(SCENES3D).map(([id, load]) => [
    id,
    dynamic(() =>
      Promise.all([load(), import("./Player3D")]).then(([{ scene }, { Player3D }]) => {
        const Scene3DFigure = (props: Props) => createElement(Player3D, { key: props.part, scene, part: props.part, solved: props.solved, onSolution: props.onSolution });
        return Scene3DFigure;
      }),
    ),
  ]),
);
