/** Shared by the two packages of the 3D figures: the offline folder (package-years.ts) and the partner's (package-partner.ts). */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const root = path.resolve(__dirname, "..");
/** Packages that other packages bring: esbuild (tsx) and Tailwind's compiler. */
const from = (owner: string, name: string) => createRequire(fs.realpathSync(path.join(root, "node_modules", owner, "package.json")))(name);
export const esbuild = from("tsx", "esbuild");

/**
 * The style of the player: the site's own CSS, Tailwind over the components (and `extra` folders), KaTeX and Heebo.
 * `font` gives the address of a font file.
 */
export async function buildStyle(font: (file: string) => string, extra: string[] = []): Promise<string> {
  const { compile } = from("@tailwindcss/turbopack", "@tailwindcss/node"), { Scanner } = from("@tailwindcss/turbopack", "@tailwindcss/oxide");
  const css = await compile(fs.readFileSync(path.join(root, "src/app/globals.css"), "utf8"), { base: path.join(root, "src/app"), onDependency() {} });
  const used = new Scanner({ sources: ["src/components", ...extra].map((d) => ({ base: path.join(root, d), pattern: "**/*", negated: false })) }).scan();
  const src = (file: string) => `url(${font(file)}) format("woff2")`;
  const katex = fs.readFileSync(path.join(root, "node_modules/katex/dist/katex.min.css"), "utf8").replace(/src:url\((fonts\/[^)]+\.woff2)\)[^;}]*/g, (_, f) => `src:${src(path.join(root, "node_modules/katex/dist", f))}`);
  const face = (f: string, range: string) => `@font-face{font-family:Heebo;font-weight:100 900;font-display:swap;src:${src(path.join(root, "scripts/package-years", f))};unicode-range:${range}}`;
  return [
    face("heebo-hebrew-wght-normal.woff2", "U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F"), face("heebo-latin-wght-normal.woff2", "U+0000-00FF,U+2013-2014,U+2018-201E,U+2022,U+2026,U+2122,U+2212"),
    ":root{--font-hebrew:Heebo}", katex, css.build(used),
  ].join("\n");
}
