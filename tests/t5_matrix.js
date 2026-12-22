const { chromium, open, SCREENS, show } = require('./lib');
const THEME = process.argv[2];
// 두 번째 인자로 폭을 나눠 주면 여러 개를 동시에 돌릴 수 있어요: node t5_matrix.js light 320,344,360
const WIDTHS = (process.argv[3] || '320,344,360,375,384,390,412,430,600,673,768,1024').split(',').map(Number);
const SIZES = ['small', 'normal', 'large', 'xlarge'];
const PHONE = [0.9, 1, 1.15];
(async () => {
  const b = await chromium.launch(); const issues = {}; let combos = 0; const errsAll = new Set();
  for (const W of WIDTHS) for (const size of SIZES) for (const F of PHONE) {
    const init = F === 1 ? '' : `document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='html{font-size:calc(16px * var(--fs) * ${F}) !important}';document.head.appendChild(s);});`;
    const { ctx, page, errs } = await open(b, { width: W, height: 800, theme: THEME, size, init });
    for (const [sc, extra] of SCREENS) {
      combos++;
      await show(page, sc, extra);
      const res = await page.evaluate(() => {
        const W = document.documentElement.clientWidth, out = [];
        if (document.documentElement.scrollWidth > W + 1) out.push(['페이지 가로 스크롤', 'page', document.documentElement.scrollWidth + '>' + W]);
        const app = document.getElementById('app').getBoundingClientRect();
        document.querySelectorAll('#app *').forEach((el) => {
          if (el.closest('svg') && el.localName !== 'svg') return;
          const cs = getComputedStyle(el); if (cs.display === 'none' || cs.display === 'contents' || cs.visibility === 'hidden') return;
          const r = el.getBoundingClientRect(); if (!r.width && !r.height) return;
          const d = el.localName + '.' + String(el.className.baseVal ?? el.className).split(' ')[0] + ' "' + (el.textContent || '').trim().slice(0, 12) + '"';
          if (r.right > app.right + 1 || r.left < app.left - 1) out.push(['화면 밖으로 나감', d, Math.round(r.left) + '~' + Math.round(r.right)]);
          if (el.matches('a,button,select,input:not(.search input):not(.money input),textarea')) {
            let h = r.height, w = r.width; if (el.classList.contains('switch')) { h += 12; w += 8; }
            if (h < 32 || w < 32) out.push(['터치영역 32px 미만', d, Math.round(w) + 'x' + Math.round(h)]);
          }
          if (!el.classList.contains('sr') && el.children.length === 0 && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && cs.display !== 'inline' && el.localName !== 'textarea' && !['cname', 'rname', 'cq', 'q'].includes(el.id) && !el.classList.contains('switch')) out.push(['글자가 칸을 넘침', d, el.scrollWidth + '>' + el.clientWidth]);
        });
        return out;
      });
      for (const [k, d, i] of res) (issues[k] ??= new Set()).add(`${sc} | w${W} ${size} 폰글꼴${F} | ${d} ${i}`);
    }
    errs.forEach((e) => errsAll.add(e)); await ctx.close();
  }
  console.log(`[${THEME}] 조합 ${combos}개 (폭 ${WIDTHS.length} × 앱 글자 ${SIZES.length} × 폰 글꼴 ${PHONE.length} × 화면 ${SCREENS.length})`);
  for (const k in issues) { console.log('##', k, issues[k].size); [...issues[k]].slice(0, 30).forEach((x) => console.log('  ', x)); }
  if (!Object.keys(issues).length) console.log('문제 없음');
  console.log('오류:', errsAll.size ? [...errsAll].slice(0, 5) : '없음'); await b.close();
})();
