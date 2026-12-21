const { chromium, open, SCREENS, show } = require('./lib');
const fs = require('fs'); const AXE = fs.readFileSync(__dirname + '/node_modules/axe-core/axe.min.js', 'utf8');
(async () => {
  const b = await chromium.launch(); const found = {};
  for (const theme of ['light', 'dark']) {
    const { ctx, page } = await open(b, { theme });
    await page.addScriptTag({ content: AXE });
    for (const [sc, extra] of SCREENS) {
      await show(page, sc, extra);
      const v = await page.evaluate(async () => { const r = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'], rules: { 'color-contrast': { enabled: false } } }); return r.violations.map((x) => ({ id: x.id, impact: x.impact, help: x.help, n: x.nodes.length, ex: x.nodes[0].target.join(' ').slice(0, 60) })); });
      v.forEach((x) => { const k = x.id + ' (' + x.impact + ') ' + x.help; (found[k] ??= new Set()).add(`${theme} ${sc} ×${x.n} 예: ${x.ex}`); });
    }
    await ctx.close();
  }
  console.log('접근성(axe, 색 대비 제외 — 대비는 따로 검사):');
  for (const k in found) { console.log('##', k); [...found[k]].slice(0, 4).forEach((x) => console.log('  ', x)); }
  if (!Object.keys(found).length) console.log('문제 없음'); await b.close();
})();
