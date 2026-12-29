// 단추 통일: 모든 화면의 단추가 기준(index.html의 '버튼 기준')대로인지. 새 단추가 제멋대로면 여기서 걸려요
const { chromium, open, SCREENS, show } = require('./lib');
(async () => {
  const b = await chromium.launch(), bad = new Map(); let n = 0; const kinds = new Set();
  await Promise.all(['light', 'dark'].flatMap((theme) => ['small', 'normal', 'xlarge'].map(async (size) => {
    const { page: p, ctx } = await open(b, { theme, size });
    for (const [i, [sc, x]] of [...SCREENS, ['settings', { asking: true, backup: 'CPK1.x', backupIn: true }]].entries()) {
      await show(p, sc, x);
      const r = await p.evaluate(() => {
        const rs = getComputedStyle(document.documentElement), probe = (v) => { const d = document.createElement('i'); d.style.cssText = 'position:absolute;transition:none;color:' + v; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; }, len = (v) => { const d = document.createElement('i'); d.style.cssText = 'position:absolute;display:block;height:' + v; document.body.append(d); const h = d.getBoundingClientRect().height; d.remove(); return h; };
        const C = Object.fromEntries(['pt', 'on-pt', 'pt-ink', 'pt-bg', 'danger', 'on-danger', 'sub'].map((k) => [k, probe('var(--' + k + ')')])), H = len('var(--btn-h)'), B = len('var(--btn-big)'), R = len('var(--btn-r)'), out = [], none = 'rgba(0, 0, 0, 0)';
        const els = [...document.querySelectorAll('#app :is(.btn,.link,.chip,.duo button,.seg button,.choice button,.stores button,.icon-btn,.send)')].filter((e) => !e.closest('.plate'));
        for (const e of els) {
          const c = getComputedStyle(e), h = e.getBoundingClientRect().height, is = (q) => e.matches(q), say = (m) => out.push((e.className || e.parentElement.className) + ' "' + (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 16) + '": ' + m);
          if (is('.icon-btn,.send,.btn.sq')) { if (c.borderRadius !== '50%') say('그림 단추가 동그라미가 아님 ' + c.borderRadius); }
          else {
            if (!c.fontFamily.includes('Jua')) say('글꼴 ' + c.fontFamily.slice(0, 20));
            if (!is('.link') && Math.abs(parseFloat(c.borderRadius) - R) > .6) say('모서리 ' + c.borderRadius);
            const min = is('.btn.big,.duo button') ? B : is('.btn,.choice button,.stores button') ? H : 44; if (h < min - .6) say('높이 ' + h + ' < ' + min);
            if (is('.btn,.choice button,.stores button') && Math.abs(parseFloat(c.minHeight) - min) > .6) say('기준 높이가 아님 ' + c.minHeight);
          }
          const on = e.getAttribute('aria-pressed') === 'true';
          if (on && is('.btn,.chip:not(.recrow *),.choice button,.stores button') && (c.backgroundColor !== C['pt-bg'] || c.color !== C['pt-ink'] || c.borderTopColor !== C['pt-ink'])) say('고른 표시가 다름 ' + c.backgroundColor + c.color);
          if (on && is('.seg button') && c.color !== C['pt-ink']) say('고른 탭 글자색 ' + c.color);
          const act = e.dataset.act || '', del = /^(del|rmcard|cleargoal|rdel|rreset|askreset|doreset)/.test(act);
          if (del !== is('.danger')) say(del ? '지우기인데 빨강이 아님' : '지우기가 아닌데 빨강');
          if (is('.btn.primary') && c.backgroundColor !== C[is('.danger') ? 'danger' : 'pt']) say('할 일 단추 색 ' + c.backgroundColor);
          if (!is('.btn.primary,.send') && c.backgroundColor === C.pt) say('할 일 단추가 아닌데 꽉 찬 파랑');
        }
        // 나란히 놓인 단추끼리는 높이가 같아야 해요
        for (const row of document.querySelectorAll('#app :is(.row,.cta2,.duo,.stores,.choice)')) { const t = {}; for (const e of row.children) if (e.matches('.btn:not(.ghost),button:not(.switch,.link,.icon-btn)')) { const q = e.getBoundingClientRect(); (t[Math.round(q.top)] = t[Math.round(q.top)] || []).push(q.height); } for (const v of Object.values(t)) if (Math.max(...v) - Math.min(...v) > 1) out.push(row.className + ' 나란한 단추 높이 ' + v.map(Math.round)); }
        return { out, n: els.length };
      });
      n += r.n; for (const m of r.out) bad.set(sc + ' | ' + m, (bad.get(sc + ' | ' + m) || new Set()).add(theme + '/' + size));
    }
    await ctx.close();
  })));
  for (const [m, s] of bad) console.log('  ✗', m, '·', [...s].join(' ')); console.log(`단추 통일: 단추 ${n}개, 어긋난 것 ${bad.size}가지`); await b.close(); process.exit(bad.size ? 1 : 0);
})();
