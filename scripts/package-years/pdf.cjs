/** The printable file of each year, printed from its own page. node pdf.cjs <folder> <year>... */
/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright");
const [out, ...years] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(), left = [...years];
  await Promise.all([0, 1, 2].map(async () => {
    for (let y; (y = left.shift()); ) {
      const p = await b.newPage();
      await p.goto(`file://${out}/${y}.html?print`); await p.waitForSelector("article"); await p.evaluate(() => document.fonts.ready);
      await p.pdf({ path: `${out}/print/${y}.pdf`, preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true, headerTemplate: "<span></span>",
        footerTemplate: '<div style="width:100%;text-align:center;font-size:8px;color:#48665a"><span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
      await p.close();
    }
  }));
  await b.close();
})();
