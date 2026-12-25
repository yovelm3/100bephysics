// Opens 3D demo pages and fails on any console error, page error, or three.js / WebGL warning (owner, 2026-12-16).
// Every part (tab) is opened and played for a moment, so every scene's shaders compile.
//
// Usage (a server must be running, e.g. `npx next dev -p 3123`):
//   node e2e/3d-console.cjs                     -> 2015 q1 and 2002 q1
//   node e2e/3d-console.cjs bagrut-2008-q1 ...  -> the given scenes
//   BASE=http://localhost:3000 node e2e/3d-console.cjs
//
// Chromium's own "GL Driver Message ... Performance" notes (e.g. "GPU stall due to ReadPixels" from the software
// renderer used on servers) are driver performance hints, not errors, and are not counted.
const { chromium } = require("playwright");

const BASE = process.env.BASE || "http://localhost:3123";
// default: every scene on /demo/3d (the pilot and batches 1 to 5); pass ids to check only some
const ALL = ["bagrut-2009-q1", "bagrut-1999-q2", "bagrut-2007-q4", "bagrut-2005-q5", "bagrut-2015-q5",
  "bagrut-2015-q1", "bagrut-2002-q1", "bagrut-2008-q1", "bagrut-2011-q1", "bagrut-2016-q1",
  "bagrut-1980w-q2", "bagrut-1984c-q2", "bagrut-1981-q1", "bagrut-1984-q1", "bagrut-1988-q1",
  "bagrut-2019-q1", "bagrut-2019-q2", "bagrut-2019-q3", "bagrut-2019-q4", "bagrut-2019-q5", "bagrut-2019-q6",
  "bagrut-2018-q1", "bagrut-2018-q2", "bagrut-2018-q3", "bagrut-2018-q4",
  "bagrut-2026-q1", "bagrut-2026-q2", "bagrut-2026-q3", "bagrut-2026-q4", "bagrut-2026-q5", "bagrut-2026-q6",
  "bagrut-2025-q1", "bagrut-2025-q2", "bagrut-2025-q3", "bagrut-2025-q4",
  "bagrut-2025-q5", "bagrut-2025-q6", "bagrut-2018-q5", "bagrut-2018-q6", "bagrut-2017-q1", "bagrut-2017-q2",
  "bagrut-2017-q3", "bagrut-2017-q7", "bagrut-2017-q8", "bagrut-2016-q2",
  "bagrut-2024-q1", "bagrut-2024-q2", "bagrut-2024-q3", "bagrut-2024-q4", "bagrut-2024-q5",
  "bagrut-2016-q3", "bagrut-2016-q4", "bagrut-2016-q5", "bagrut-2015-q2", "bagrut-2015-q3",
  "bagrut-2015-q4", "bagrut-2014-q1", "bagrut-2014-q2", "bagrut-2014-q4", "bagrut-2014-q5", "bagrut-2013-q1", "bagrut-2013-q2", "bagrut-2013-q3", "bagrut-2013-q4", "bagrut-2013-q5"];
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
