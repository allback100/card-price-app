const { chromium, open } = require('./lib');
const WORDS = ['에어팟', 'airpods', '냉장고', '  ', '<script>alert(1)</script>', '"><img src=x onerror=alert(1)>', 'https://www.coupang.com/vp/products/1?q=monitor', '11st.co.kr/x', 'ㅁㄴㅇㄹ', '9'.repeat(40), '모니터', '삼성', '%E0%A4%A', '닌텐도 스위치 2', '쿠팡 89,000', '1.5', '삼성카드', '39만 5천원 모니터', '0', '999999999999'];
(async () => {
  const b = await chromium.launch(); const report = [];
  for (const seed of [7, 42]) {
    let x = seed; const rnd = (n) => { x = (x * 1103515245 + 12345) % 2147483648; return x % n; };
    const { ctx, page, errs } = await open(b, { width: [360, 412][seed % 2], size: ['normal', 'xlarge'][seed % 2] });
    await page.evaluate(() => { window.alert = () => { window.__alerted = true; }; });
    let acts = 0; const issues = new Set();
    for (let i = 0; i < 400; i++) {
      const kind = rnd(10);
      try {
        if (kind < 6) {
          const n = await page.locator('#app [data-act]').count();
          if (n) { await page.locator('#app [data-act]').nth(rnd(n)).click({ timeout: 1500 }); acts++; }
        } else if (kind < 8) {
          const inputs = await page.locator('#app input:not([type=range]), #app textarea:not([readonly])').count();
          if (inputs) { const loc = page.locator('#app input:not([type=range]), #app textarea:not([readonly])').nth(rnd(inputs)); await loc.fill(WORDS[rnd(WORDS.length)], { timeout: 1500 }); if (rnd(2)) await loc.press('Enter'); acts++; }
        } else if (kind === 8) { await page.goBack({ timeout: 1500 }).catch(() => {}); acts++; }
        else { await page.evaluate(() => window.scrollBy(0, 400)); acts++; }
      } catch (e) { /* 덮인 요소 등은 건너뛰기 */ }
      if (page.url().indexOf('127.0.0.1') < 0) { await page.goto('http://127.0.0.1:8765/index.html'); }
      const st = await page.evaluate(() => { if (location.href === 'about:blank') return {}; const t = document.getElementById('app') ? document.getElementById('app').innerText : ''; // 뒤로 가기로 앱 밖에 나간 순간은 앱 화면이 아니에요
        return { empty: t.length < 20, nan: /NaN|undefined|\[object|Infinity/.test(t), neg: /−\s?-|(^|\s)-\d{1,3}(,\d{3})+원/.test(t), alerted: !!window.__alerted, injected: !!document.querySelector('#app img[src="x"], #app script, #toast img, #toast script'), size: document.body.innerHTML.length }; }).catch(() => ({}));
      if (st.empty) issues.add('빈 화면'); if (st.nan) issues.add('NaN/undefined 표시'); if (st.neg) issues.add('음수 가격'); if (st.alerted || st.injected) issues.add('악성 문자열이 실행됨');
    }
    const finalState = await page.evaluate(() => { const S = window.__app.S; return { screen: S.screen, mine: S.mine.length, own: S.own.length, rec: S.records.length, stack: S.stack.length }; }).catch(() => null);
    report.push(`시드 ${seed}: 동작 ${acts}회, 문제 ${issues.size ? [...issues].join(', ') : '없음'}, 오류 ${errs.length ? errs.slice(0, 3).join(' | ') : '없음'}, 마지막 상태 ${JSON.stringify(finalState)}`);
    await page.waitForTimeout(300); const sync = await page.evaluate(() => (history.state && history.state.cp || 0) === window.__app.S.stack.length); if (!sync) report.push('  FAIL 뒤로가기 깊이가 어긋남');
    // 저장된 값으로 다시 열어도 오류가 없어야 해요
    await page.reload(); await page.waitForTimeout(200); const ok = await page.evaluate(() => document.querySelector('#app main') && !/NaN|undefined/.test(document.getElementById('app').innerText)); if (!ok) report.push('  FAIL 다시 열었을 때 화면 이상');
    if (errs.length) report.push('  오류 ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  console.log(report.join('\n')); await b.close();
})();
