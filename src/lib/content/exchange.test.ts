import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkSvg, fixedColor } from "./svg";
import { loadContent } from "./load";
import { UNITS, exchangeFigure, scopeSvgIds, svgVarsOf, textProblems, toExchange, unitsOf } from "./exchange";

describe("drawing colours", () => {
  it("accepts page variables, none, currentColor and url(#id)", () => {
    expect(fixedColor('<svg viewBox="0 0 1 1"><rect fill="var(--d-body)" stroke="none"/><path fill="url(#a)" stroke="currentColor"/><text style="fill:var(--d-label)"/></svg>')).toBeNull();
    expect(fixedColor('<line stroke="var(--d-force, var(--d-label))"/>')).toBeNull();
  });
  it("rejects fixed colours in attributes, inline styles and <style>", () => {
    expect(fixedColor('<rect fill="#133328"/>')).toBe("#133328");
    expect(fixedColor('<text style="font-size:3px;fill:#ffffff"/>')).toBe("#ffffff");
    expect(fixedColor('<stop stop-color="white"/>')).toBe("white");
    expect(fixedColor("<svg><style>.a{fill:red}</style></svg>")).toMatch(/style/);
    expect(checkSvg('<svg viewBox="0 0 1 1"><rect fill="red"/></svg>')).toMatch(/fixed colour/);
  });
});

describe("svg id scoping", () => {
  it("prefixes every defined id and its references, and nothing else", () => {
    const svg = '<svg viewBox="0 0 1 1"><defs><pattern id="f-hatch"/><marker id="f-arr"/></defs><rect fill="url(#f-hatch)"/><line marker-end="url(#f-arr)"/><use href="#f-arr"/><text class="f-hatch">f-hatch</text></svg>';
    const out = scopeSvgIds(svg, "q1-f1-");
    expect(out).toContain('id="q1-f1-f-hatch"');
    expect(out).toContain("url(#q1-f1-f-hatch)");
    expect(out).toContain("url(#q1-f1-f-arr)");
    expect(out).toContain('href="#q1-f1-f-arr"');
    expect(out).toContain('class="f-hatch">f-hatch<');
  });
  it("leaves a drawing without ids untouched", () => {
    expect(scopeSvgIds('<svg viewBox="0 0 1 1"/>', "x-")).toBe('<svg viewBox="0 0 1 1"/>');
  });
});

describe("text rules", () => {
  it("accepts inline math and flags $$, odd $, HTML, Markdown and bad LaTeX", () => {
    expect(textProblems("מהירות $v = 3\\,\\text{m/s}$")).toEqual([]);
    expect(textProblems("$$x$$")[0]).toMatch(/\$\$/);
    expect(textProblems("a $x")).toEqual(["odd number of $"]);
    expect(textProblems("<b>x</b>")).toContain("contains HTML");
    expect(textProblems("**x**")).toContain("contains Markdown");
    expect(textProblems("$\\frac{1}$")[0]).toMatch(/KaTeX/);
    expect(textProblems("$a<b$")).toEqual([]);
  });
});

describe("the real content exports cleanly", () => {
  const { exercises, errors } = loadContent(path.resolve(__dirname, "../../../content"));
  it("loads", () => expect(errors).toEqual([]));
  it("every question: units in the closed list, scoped figure ids, page colours only", () => {
    for (const { exercise: e, svg } of exercises) {
      const q = toExchange(e, { animatedParts: 0, reworded: false });
      for (const u of unitsOf(q)) expect(UNITS as readonly string[], `${e.id} unit ${u}`).toContain(u);
      expect(q.source.origin).toBe(e.pool === "bagrut" ? "ministry-bagrut" : "author");
      expect(q).not.toHaveProperty("reviewNotes");
      if (svg) {
        const fig = exchangeFigure(e.id, svg);
        expect(checkSvg(fig), e.id).toBeNull();
        for (const m of fig.matchAll(/\sid="([^"]+)"/g)) expect(m[1].startsWith(`${e.id}-1-`), `${e.id} id ${m[1]}`).toBe(true);
        expect(svgVarsOf(fig).every((v) => v.startsWith("--d-"))).toBe(true);
      }
      let n = e.figure ? 1 : 0;
      q.parts.forEach((p) => p.solution.forEach((s) => {
        if (!("draw" in s)) return;
        const prefix = `${e.id}-${++n}-`;
        for (const m of s.draw.matchAll(/\sid="([^"]+)"/g)) expect(m[1].startsWith(prefix), `${e.id} draw id ${m[1]}`).toBe(true);
      }));
    }
  });
});
