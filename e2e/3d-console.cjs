// Opens 3D demo pages and fails on any console error, page error, or three.js / WebGL warning (owner, 2026-12-16).
// Every part (tab) is opened and played for a moment, so every scene's shaders compile.
//
// Usage (a server must be running, e.g. `npx next dev -p 3123`):
//   node e2e/3d-console.cjs                     -> every scene
//   SHARD=1/4 node e2e/3d-console.cjs           -> a quarter of them (run the four side by side)
//   node e2e/3d-console.cjs bagrut-2008-q1 ...  -> the given scenes
//   BASE=http://localhost:3000 node e2e/3d-console.cjs
//
// Chromium's own "GL Driver Message ... Performance" notes (e.g. "GPU stall due to ReadPixels" from the software
// renderer used on servers) are driver performance hints, not errors, and are not counted.
const { chromium } = require("playwright");

const BASE = process.env.BASE || "http://localhost:3123";
// default: every scene that has a file; pass ids to check only some, or SHARD=1/4 for one part of the list
const every = require("node:fs").readdirSync(require("node:path").join(__dirname, "../src/lib/animations3d/scenes")).map((f) => /^(bagrut-.*)\.ts$/.exec(f)?.[1]).filter(Boolean).sort();
const [shard, shards] = (process.env.SHARD || "1/1").split("/").map(Number);
const ALL = every.filter((_, i) => i % shards === shard - 1);
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
const driverNote = /GL Driver Message \([^)]*, Performance,/;
const relevant = (type, text) => type === "error" || (type === "warning" && /THREE\.|WebGL|Shader|VALIDATE_STATUS/i.test(text) && !driverNote.test(text));

(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  let failed = 0;
  for (const id of ids) {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 1000 } })).newPage();
    const problems = [];
    page.on("console", (m) => { if (relevant(m.type(), m.text())) problems.push(`${m.type()}: ${m.text()}`); });
    page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
    await page.goto(`${BASE}/demo/3d/${id}`, { waitUntil: "networkidle", timeout: 180000 });
    const tabs = await page.locator("[role=tab]").count();
    for (let i = 0; i < tabs; i++) {
      await page.locator("[role=tab]").nth(i).click({ force: true, timeout: 180000 });
      await page.waitForSelector(".anim3d canvas", { timeout: 60000 });
      const play = page.locator("button", { hasText: "הפעלת ההנפשה" });
      if (await play.count()) { await play.click(); await page.waitForTimeout(1200); }
      else await page.waitForTimeout(600);
    }
    const canvases = await page.locator(".anim3d canvas").count();
    if (!canvases) problems.push("no 3D canvas on the page (WebGL failed?)");
    console.log(`${problems.length ? "FAIL" : "ok  "} ${id}: ${tabs} parts, ${problems.length} console problems`);
    for (const p of problems) console.log(`     ${p.slice(0, 300)}`);
    failed += problems.length ? 1 : 0;
    await page.context().close();
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
