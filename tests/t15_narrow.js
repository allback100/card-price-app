// 아주 좁은 화면(플립 바깥 화면)에서 금액이 두 줄로 쪼개지거나 글자가 너무 작아지지 않는지
const { chromium, open, SCREENS, show } = require('./lib');
(async () => {
  const b = await chromium.launch(), bad = new Map(); let n = 0;
  await Promise.all([260, 280, 320].flatMap((width) => ['normal', 'large', 'xlarge'].map(async (size) => {
    const { page: p, ctx } = await open(b, { width, size });
    for (const [sc, x] of SCREENS) {
      await show(p, sc, x);
      const r = await p.evaluate(() => { const out = [], w = document.createTreeWalker(document.getElementById('app'), 4); let n = 0;
        for (let t; (t = w.nextNode());) { const e = t.parentElement; if (!t.data.trim() || e.closest('.plate,.sr,svg,.brand')) continue; n++; const px = parseFloat(getComputedStyle(e).fontSize); if (px < 10.9) out.push('글자 ' + px.toFixed(1) + 'px "' + t.data.trim().slice(0, 12) + '"');
          for (const m of t.data.matchAll(/[−-]?\d{1,3}(,\d{3})+/g)) { const g = document.createRange(); g.setStart(t, m.index); g.setEnd(t, m.index + m[0].length); if (new Set([...g.getClientRects()].map((c) => Math.round(c.top))).size > 1) out.push('금액이 쪼개짐 ' + m[0]); } }
        return { out, n }; });
      n += r.n; for (const m of r.out) bad.set(sc + ' | ' + m, (bad.get(sc + ' | ' + m) || new Set()).add(width + '/' + size));
    }
    await ctx.close();
  })));
  for (const [m, s] of bad) console.log('  ✗', m, '·', [...s].join(' ')); console.log(`좁은 화면: 글자 ${n}개, 문제 ${bad.size}가지`); await b.close(); process.exit(bad.size ? 1 : 0);
})();
