/** Made by scripts/package-partner.ts: each question's scene (its own file, loaded when asked for) and its part labels. */
declare module "virtual:scenes" {
  export const LOAD: Record<string, () => Promise<{ scene: import("@/lib/animations3d/types").Scene3D }>>;
  export const PARTS: Record<string, string[]>;
}
