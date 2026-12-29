/**
 * Where the player loads its files from (people, the room, the Earth). By default the site's `/public`. A page that carries
 * the files with it (the 2016–2026 folder, opened from a disk with no server) puts them in `__FIGURE_ASSETS__` as data URLs.
 */
export function asset(path: string): string {
  return (globalThis as { __FIGURE_ASSETS__?: Record<string, string> }).__FIGURE_ASSETS__?.[path] ?? path;
}
