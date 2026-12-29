/** Opens every part's 3D figure from the disk, offline, and fails on any error or any file asked for outside the folder.
 * node check.cjs <folder> <year>...   (run a few years at a time, side by side) */
/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright");
const [out, ...years] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); let bad = 0, n = 0;
  for (const y of years) {
    const c = await b.newContext({ viewport: { width: 900, height: 900 }, offline: true }), p = await c.newPage(), seen = [];
    let at = "load";
    p.on("console", (m) => { if (m.type() === "error" || /shader|webgl.*(error|lost)/i.test(m.text())) seen.push(`${at}: ${m.text().slice(0, 160)}`); });
    p.on("pageerror", (e) => seen.push(`${at}: ${String(e).slice(0, 160)}`));
    p.on("request", (r) => { if (!/^(file|data|blob):/.test(r.url())) seen.push(`${at}: asks for ${r.url().slice(0, 100)}`); });
    p.on("requestfailed", (r) => { if (!/ERR_ABORTED/.test(r.failure()?.errorText ?? "")) seen.push(`${at}: failed ${r.url().slice(0, 100)}`); });
    await p.goto(`file://${out}/${y}.html`);
    const count = await p.locator("section[aria-label^='סעיף'] button[aria-expanded]").count();
    for (let i = 0; i < count; i++) {
      at = `${y} #${i + 1}`; n++;
      await p.locator("section[aria-label^='סעיף'] button[aria-expanded]").nth(i).click();
      await p.waitForSelector(".anim3d canvas"); await p.waitForTimeout(250);
      if ((await p.locator(".anim3d canvas").count()) !== 1) seen.push(`${at}: not one figure`);
    }
    bad += seen.length; for (const s of [...new Set(seen)].slice(0, 12)) console.log("✗", s);
    await c.close();
  }
  await b.close(); console.log(`${years.join(" ")}: ${n} parts opened, ${bad} problems`); process.exit(bad ? 1 : 0);
})();
