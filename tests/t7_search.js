const { chromium, open } = require('./lib');
const CASES = [
  ['에어팟', 'product', 1], ['에어팟 프로 2', 'product', 1], ['AirPods', 'product', 1], ['airpods pro', 'product', 1], ['애플 이어폰', 'product', 1], ['이어폰', 'product', 1],
  ['모니터', 'product', 2], ['27인치', 'product', 2], ['4K', 'product', 2], ['4k모니터', 'product', 2],
  ['청소기', 'product', 3], ['무선 청소기', 'product', 3], ['공기청정기', 'product', 4], ['청정기', 'product', 4],
  ['닌텐도', 'product', 5], ['스위치', 'product', 5], ['switch 2', 'product', 5], ['게임', 'product', 5],
  ['캠핑 의자', 'product', 6], ['의자', 'product', 6], ['  에어팟  ', 'product', 1],
  ['냉장고', 'notfound'], ['ㅇㅇ', 'notfound'], ['<script>alert(1)</script>', 'notfound'], ['"><img src=x onerror=alert(1)>', 'notfound'], ['%%%', 'notfound'], ['a'.repeat(300), 'notfound'], ['😀', 'notfound'],
  ['https://www.coupang.com/vp/products/7?itemName=airpods-pro', 'product', 1, 'coupang'], ['https://www.11st.co.kr/products/1?q=4k-monitor', 'product', 2, '11st'],
  ['https://browse.gmarket.co.kr/search?keyword=vacuum', 'product', 3, 'gmarket'], ['https://www.ssg.com/item?x=camping-chair', 'product', 6, 'ssg'],
  ['https://smartstore.naver.com/a/products/1', 'notfound', null, 'naver'], ['https://www.amazon.com/airpods', 'notfound', null, null],
  ['coupang.com', 'notfound', null, 'coupang'], ['javascript:alert(1)', 'notfound'], ['www.lotteon.com/p/product/switch', 'product', 5, 'lotteon'],
  ['', 'home'], ['   ', 'home'],
];
(async () => {
  const b = await chromium.launch(); const { page, errs } = await open(b);
  await page.evaluate(() => { window.alert = () => { window.__alerted = true; }; });
  let pass = 0; const fails = [];
  for (const [q, scr, pid, store] of CASES) {
    await page.evaluate(() => { const A = window.__app; A.S.screen = 'home'; A.S.stack = []; A.S.q = ''; A.render(); });
    await page.fill('#q', q); await page.press('#q', 'Enter'); await page.waitForTimeout(60);
    const s = await page.evaluate(() => { const S = window.__app.S; return { screen: S.screen, pid: S.pid, from: S.fromStore, alerted: !!window.__alerted, injected: !!document.querySelector('#app img[src="x"], #app script') }; });
    const good = s.screen === scr && (pid == null || s.pid === pid) && (store === undefined || s.from === store) && !s.alerted && !s.injected;
    good ? pass++ : fails.push(`"${q.slice(0, 40)}" → ${JSON.stringify(s)} (기대 ${scr} ${pid ?? ''} ${store ?? ''})`);
  }
  console.log('검색 검사: 통과', pass, '/', CASES.length); fails.forEach((f) => console.log('  FAIL', f));
  console.log('오류:', errs.length ? errs : '없음'); await b.close();
})();
