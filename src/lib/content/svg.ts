/** Our own SVG drawings only: no scripts, event handlers, external references or foreign objects. */
export function checkSvg(svg: string): string | null {
  if (!/^\s*<svg[\s>]/.test(svg)) return "must start with <svg";
  if (/<script|<foreignObject|\son[a-z]+\s*=|javascript:|xlink:href\s*=\s*["']https?:|href\s*=\s*["']https?:/i.test(svg)) return "contains scripts, handlers or external links";
  if (!/viewBox=/.test(svg)) return "needs a viewBox";
  const color = fixedColor(svg);
  if (color) return `fixed colour "${color}": use var(--d-...), none, currentColor or url(#...) so the drawing follows the page colours`;
  return null;
}

/** A colour value that does not come from the page: var(--d-...) (optionally with a var(--d-...) fallback), none, currentColor, url(#id). */
const ALLOWED_COLOR = /^(none|currentColor|url\(#[\w-]+\)|var\(--d-[\w-]+(,\s*var\(--d-[\w-]+\))?\))$/;
const COLOR_PROPS = "fill|stroke|stop-color|flood-color|lighting-color|color";

/** The first fixed colour in the drawing (attribute or inline style), or null. */
export function fixedColor(svg: string): string | null {
  const values: string[] = [];
  for (const m of svg.matchAll(new RegExp(`\\s(?:${COLOR_PROPS})\\s*=\\s*"([^"]*)"`, "g"))) values.push(m[1]);
  for (const m of svg.matchAll(/\sstyle\s*=\s*"([^"]*)"/g))
    for (const decl of m[1].split(";")) {
      const [k, ...v] = decl.split(":");
      if (new RegExp(`^\\s*(${COLOR_PROPS})\\s*$`).test(k ?? "")) values.push(v.join(":"));
    }
  for (const m of svg.matchAll(/<style[\s>]/g)) return `<style> element at ${m.index}`;
  return values.map((v) => v.trim()).find((v) => !ALLOWED_COLOR.test(v)) ?? null;
}
