import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PLACES } from "@/components/animation3d/ground";
import type { Place3, Scene3D } from "./types";
import { SCENES3D } from "./scenes";

/** Owner, 2026-12-30: the background tells the question's own story (an amusement park behind the ride, and so on). */
const STORY: Record<string, Place3> = {
  "bagrut-2019-q3": "fair", "bagrut-2024-q3": "fair",
  "bagrut-2017-q1": "stadium", "bagrut-2025-q1": "stadium", "bagrut-2013-q4": "stadium",
  "bagrut-2018-q3": "snow", "bagrut-2014-q4": "snow",
  "bagrut-2018-q1": "city", "bagrut-2019-q1": "city", "bagrut-2021-q3": "city", "bagrut-2020-q3": "city", "bagrut-2009-q1": "city", "bagrut-2013-q2": "city",
};

describe("the background fits the question's story", () => {
  it("each matched question has its place, and only an outdoor scene has one", async () => {
    const seen: Record<string, Place3> = {};
    for (const id of Object.keys(SCENES3D)) {
      const sc = (await import(`./scenes/${id}`)).scene as Scene3D;
      if (sc.fx?.place) { expect(sc.world, id).toBe("outdoor"); seen[id] = sc.fx.place; }
    }
    expect(seen).toEqual(STORY);
  });
  it("every photo exists, is credited and is light; no photo is left unused", () => {
    const credits = readFileSync("public/ground/CREDITS.md", "utf8"), files = readdirSync("public/ground").filter((f) => f.endsWith(".jpg"));
    for (const p of Object.values(PLACES)) expect(existsSync(`public/ground/${p.file}.jpg`), p.file).toBe(true);
    for (const f of files) { expect(statSync(`public/ground/${f}`).size, f).toBeLessThan(400_000); }
    const used = [...Object.values(PLACES).map((p) => `${p.file}.jpg`), "grass.jpg", "field.jpg", "soil.jpg"].sort();
    expect(files.sort()).toEqual(used);
    for (const p of Object.values(PLACES)) expect(credits).toContain(`\`${p.file}.jpg\``);
  });
});
