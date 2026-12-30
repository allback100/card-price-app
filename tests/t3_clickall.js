// 모든 화면의 모든 누를 수 있는 것을 하나씩 눌러 봐요. 누를 때마다 화면을 다시 준비해요.
const { chromium, open, SCREENS, show } = require('./lib');
(async () => {
  const b = await chromium.launch(); const { page, errs } = await open(b);
  let clicks = 0, links = 0; const problems = [];
  for (const [sc, extra] of SCREENS) {
    await show(page, sc, extra);
    const n = await page.evaluate(() => document.querySelectorAll('#app [data-act], #app a[href]:not([data-act]), #app select, #app input[type=range]').length);
    for (let i = 0; i < n; i++) {
      await show(page, sc, extra);
      const info = await page.evaluate((i) => { const el = document.querySelectorAll('#app [data-act], #app a[href]:not([data-act]), #app select, #app input[type=range]')[i]; if (!el) return null; return { tag: el.tagName, act: el.dataset.act || '', href: el.getAttribute('href') || '', target: el.getAttribute('target') || '', text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 20) }; }, i);
      if (!info) continue;
      if (info.tag === 'A' && !info.act) { // 바깥 링크: 새 창으로 열리는지, 주소가 올바른지만 확인
        links++;
        if (info.href !== 'privacy.html' && !/^https:\/\//.test(info.href)) problems.push(`${sc}: 이상한 링크 ${info.href}`);
        if (info.target !== '_blank') problems.push(`${sc}: 링크가 새 창이 아님 ${info.text}`);
        continue;
      }
      const before = errs.length;
      try {
        const loc = page.locator('#app [data-act], #app a[href]:not([data-act]), #app select, #app input[type=range]').nth(i);
        await loc.evaluate((e) => { const d = e.closest('details:not([open])'); if (d && !e.closest('summary')) d.open = true; }); // 접힌 칸 안의 단추는 펼친 뒤에 눌러요
        if (info.tag === 'SELECT') await loc.selectOption({ index: 1 }, { timeout: 2000 });
        else if (info.tag === 'INPUT') await loc.fill('300000', { timeout: 2000 }).catch(() => loc.evaluate((e) => { e.value = e.min; e.dispatchEvent(new Event('input', { bubbles: true })); }));
        else await loc.click({ timeout: 2000 });
        clicks++;
      } catch (e) { problems.push(`${sc}: 누를 수 없음 "${info.text}" (${info.act}) ${e.message.split('\n')[0].slice(0, 60)}`); continue; }
      await page.waitForTimeout(40);
      const state = await page.evaluate(() => ({ len: document.getElementById('app').innerHTML.length, nan: /NaN|undefined|\[object/.test(document.getElementById('app').innerText) }));
      if (state.len < 200) problems.push(`${sc}: "${info.text}" 누른 뒤 빈 화면`);
      if (state.nan) problems.push(`${sc}: "${info.text}" 누른 뒤 NaN/undefined 표시`);
      if (errs.length > before) problems.push(`${sc}: "${info.text}" 누른 뒤 오류 ${errs.slice(before).join(' | ')}`);
    }
  }
  console.log('누른 버튼·탭:', clicks, '· 확인한 바깥 링크:', links, '· 화면:', SCREENS.length);
  console.log(problems.length ? problems.join('\n') : '문제 없음');
  console.log('오류:', errs.length ? errs.slice(0, 5) : '없음'); await b.close();
})();
