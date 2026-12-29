/** Uses the package as the partner will: his page on one address, the player on another under a strict security policy;
 * goes over every part in one frame. node check.cjs <package folder> <share> <of>   (shares run side by side) */
/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const [dir, share = "0", of = "1", shots] = process.argv.slice(2);
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2" };
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' data: blob:; font-src 'self'";
const serve = (csp, page) => new Promise((ok) => { const s = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split("?")[0]);
  if (page && u === "/") return r.writeHead(200, { "content-type": MIME[".html"] }).end(page());
  const f = path.join(dir, u);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.writeHead(404).end();
  r.writeHead(200, { "content-type": MIME[path.extname(f)] ?? "application/octet-stream", ...(csp ? { "content-security-policy": CSP, "access-control-allow-origin": "*" } : {}) }).end(fs.readFileSync(f));
}).listen(0, "127.0.0.1", () => ok(s)); });
(async () => {
  const player = await serve(true), base = `http://127.0.0.1:${player.address().port}/player/index.html`;
  const host = await serve(false, () => "<!doctype html><body style='margin:0'><iframe id=f style='width:100%;border:0' height=700></iframe>");
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1000, height: 1100 } }), bad = []; let at = "", n = 0;
  p.on("console", (m) => { if (m.type() === "error" || /shader|webgl.*(error|lost)|too many active/i.test(m.text())) bad.push(`${at}: ${m.text().slice(0, 200)}`); });
  p.on("pageerror", (e) => bad.push(`${at}: ${String(e).slice(0, 200)}`));
  p.on("response", (r) => { if (r.status() >= 400 && !r.url().endsWith("favicon.ico")) bad.push(`${at}: ${r.status()} ${r.url()}`); });
  await p.goto(`http://127.0.0.1:${host.address().port}/`);
  await p.evaluate(() => { window.got = []; addEventListener("message", (e) => { if (e.source === f.contentWindow) got.push(e.data); }); });
  const wait = (type) => p.waitForFunction((t) => got.some((m) => m.type === t), type, { timeout: 20000 });
  const all = JSON.parse(fs.readFileSync(path.join(dir, "player/parts.json"), "utf8")), ids = Object.keys(all).filter((_, i) => i % of == share);
  for (const id of ids) for (const [i, label] of all[id].entries()) {
    at = `${id} ${label}`; n++;
    if (!i) {
      await p.evaluate(([u, s]) => { got.length = 0; if (s) f.setAttribute("sandbox", "allow-scripts"); else f.removeAttribute("sandbox"); f.src = u; }, [`${base}?q=${id}&part=${encodeURIComponent(label)}&solution=1&theme=${n % 2 ? "dark" : "light"}`, ids.indexOf(id) % 4 === 1]);
      await wait("figure:ready");
    } else await p.evaluate((l) => { got.length = 0; f.contentWindow.postMessage({ type: "figure:set", part: l }, "*"); }, label);
    const fr = p.frames()[1];
    await fr.waitForSelector(".anim3d canvas"); await p.waitForTimeout(200);
    await p.evaluate(() => { got.length = 0; }); await fr.getByRole("button", { name: "לפתרון המלא" }).click(); await wait("figure:solution");
    const said = await p.evaluate(() => got.find((m) => m.type === "figure:solution"));
    if (said.part !== label || said.q !== id) bad.push(`${at}: the frame shows ${said.q} ${said.part}`);
    if (await p.evaluate(() => got.some((m) => m.type === "figure:error"))) bad.push(`${at}: figure:error`);
    if (shots && !i) { await p.waitForTimeout(3500); await p.screenshot({ path: `${shots}/${id}.png` }); }
  }
  await b.close(); player.close(); host.close();
  for (const s of [...new Set(bad)].slice(0, 15)) console.log("✗", s);
  console.log(`share ${share}: ${n} parts, ${bad.length} problems`); process.exit(bad.length ? 1 : 0);
})();
