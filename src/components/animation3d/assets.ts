/**
 * Where the player loads its files from (people, the room, the Earth). By default the site's `/public`.
 * `__FIGURE_BASE__`: a folder that holds them (the partner's package: "."). `__FIGURE_ASSETS__`: a page that carries the
 * files with it as data URLs (the 2016–2026 folder, opened from a disk with no server).
 */
export function asset(path: string): string {
  const g = globalThis as { __FIGURE_ASSETS__?: Record<string, string>; __FIGURE_BASE__?: string };
  return g.__FIGURE_ASSETS__?.[path] ?? (g.__FIGURE_BASE__ ?? "") + path;
}
