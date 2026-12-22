const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await ctx.route('**/*', (r) => (r.request().url().startsWith('http://127.0.0.1') ? r.continue() : r.abort()));
  const t0 = Date.now(); await page.goto('http://127.0.0.1:8765/index.html'); await page.waitForSelector('.cta-luxe'); const load = Date.now() - t0;
  await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); await page.waitForTimeout(300);
  const sw = await page.evaluate(() => !!navigator.serviceWorker.controller);
  await ctx.setOffline(true); await page.reload().catch(() => {}); await page.waitForTimeout(300);
  const offline = await page.locator('.cta-luxe').count() === 1;
  await ctx.setOffline(false);
  const perf = await page.evaluate(() => { const A = window.__app, out = {}; for (const sc of ['home', 'product', 'calc', 'wish', 'cart', 'cards', 'pick', 'settings', 'goal']) { const t = performance.now(); for (let i = 0; i < 20; i++) { A.S.screen = sc; A.render(); } out[sc] = ((performance.now() - t) / 20).toFixed(1) + 'ms'; } return out; });
  const size = await page.evaluate(() => document.documentElement.outerHTML.length);
  console.log('첫 로딩', load + 'ms', '· 서비스워커 작동', sw, '· 인터넷 끊겨도 열림', offline);
  console.log('화면 그리기 평균', JSON.stringify(perf)); console.log('페이지 크기', Math.round(size / 1024) + 'KB', '· 오류', errs.length ? errs : '없음');
  await b.close();
})();
