const { chromium, open, SCREENS, show } = require('./lib');
(async () => {
  const b = await chromium.launch(); const bad = {}; let checked = 0;
  for (const theme of ['light', 'dark']) {
    const { ctx, page } = await open(b, { theme });
    for (const [sc, extra] of SCREENS) {
      await show(page, sc, extra);
      const r = await page.evaluate(() => {
        const P = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
        const lum = (c) => { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
        const mix = (c, base) => ({ r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a), a: 1 });
        function bgs(el) { // 뒤에서부터 쌓인 바탕색 후보(그라데이션이면 양 끝 색 모두)
          const chain = []; for (let e = el; e; e = e.parentElement) chain.push(e);
          let base = [P(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 }];
          for (let i = chain.length - 1; i >= 0; i--) {
            const cs = getComputedStyle(chain[i]);
            const img = cs.backgroundImage; if (img && img.includes('gradient')) { // 여러 겹이면 맨 아래 겹부터 쌓기
              const layers = []; let d = 0, st = 0; for (let k = 0; k < img.length; k++) { const ch = img[k]; if (ch === '(') d++; else if (ch === ')') d--; else if (ch === ',' && d === 0) { layers.push(img.slice(st, k)); st = k + 1; } } layers.push(img.slice(st));
              for (let L = layers.length - 1; L >= 0; L--) { const cols = (layers[L].match(/rgba?\([^)]+\)/g) || []).map(P); if (cols.length) base = cols.flatMap((c) => base.map((b) => mix(c, b))); } }
            const c = P(cs.backgroundColor); if (c && c.a > 0) base = base.map((b) => mix(c, b));
          }
          return base;
        }
        const out = []; let n = 0;
        document.querySelectorAll('#app *').forEach((el) => {
          if (el.closest('svg')) return;
          if (![...el.childNodes].some((x) => x.nodeType === 3 && x.data.trim())) return;
          const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return;
          const fg = P(cs.color); if (!fg) return; n++;
          const worst = Math.min(...bgs(el).map((bg) => { const f = mix(fg, bg), L1 = lum(f), L2 = lum(bg); return (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05); }));
          const px = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight) >= 700, need = px >= 24 || (px >= 18.66 && bold) ? 3 : 4.5;
          if (worst < need) out.push(`"${el.textContent.trim().slice(0, 18)}" ${worst.toFixed(2)} < ${need}`);
        });
        return { out, n };
      });
      checked += r.n; r.out.forEach((x) => (bad[`${theme} ${sc}`] ??= new Set()).add(x));
    }
    await ctx.close();
  }
  console.log('글자 대비: 검사한 글자 덩어리', checked);
  for (const k in bad) { console.log('##', k); [...bad[k]].slice(0, 8).forEach((x) => console.log('  ', x)); }
  if (!Object.keys(bad).length) console.log('문제 없음'); await b.close();
})();
