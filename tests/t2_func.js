const { chromium } = require('playwright');
const URL = 'http://127.0.0.1:8765/index.html', KEY = 'card-price-app-v1:settings', MK = 'card-price-app-v1:mine';
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : (fail++, console.log('FAIL', m)); };
const T = { timeout: 3000 };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const mk = async (opts = {}, init) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, ...opts });
    if (init) await ctx.addInitScript(init);
    const page = await ctx.newPage();
    page.on('pageerror', e => errs.push(e.message));
    await page.route('**/*', r => r.request().url().startsWith('http://127.0.0.1') ? r.continue() : r.abort());
    await page.goto(URL); await page.waitForTimeout(200); return [ctx, page];
  };
  const attr = (p, a) => p.evaluate(a => document.documentElement.getAttribute(a), a);
  let [ctx, page] = await mk();
  ok(await attr(page, 'data-theme') === 'light' && await attr(page, 'data-size') === 'normal', '기본값');
  ok(/3장/.test(await page.getAttribute('.wallet-btn','aria-label')), '기본 카드 3개(삼성·신한·네이버페이)');
  // 검색
  await page.fill('#q', '모니터'); await page.press('#q', 'Enter'); await page.waitForTimeout(100);
  ok(await page.locator('h1.title:has-text("27인치 4K 모니터")').count() === 1, '검색 → 상품 화면');
  const price1 = await page.locator('.luxe .mono').first().textContent();
  // 혜택 끄기 → 가격 변함
  await page.click('button.chip:has-text("카드할인")', T); await page.click('button.chip:has-text("적립")', T); await page.click('button.chip:has-text("쿠폰")', T);
  const price2 = await page.locator('.luxe .mono').first().textContent();
  ok(price1 !== price2, '혜택 끄면 가격 바뀜 ' + price1 + '→' + price2);
  // 순위 펼치기
  await page.click('.rank-row >> nth=1', T); ok(await page.locator('.rank-detail .receipt').count() === 1, '순위 펼치면 영수증');
  // 차트 기간
  await page.click('.seg button:has-text("1년")', T); ok((await page.getAttribute('#chart', 'data-n')) === '365', '기간 1년');
  const box = await page.locator('#chart svg').boundingBox(); await page.mouse.move(box.x + box.width * 0.5, box.y + 40);
  ok(await page.locator('#chart .tip').count() === 1, '차트에 손대면 가격 표시');
  // 뒤로가기(브라우저 history) → 홈
  await page.goBack(); await page.waitForTimeout(150);
  ok(await page.locator('.wallet-btn').count() === 1, '뒤로가기 → 홈');
  // 쇼핑몰 링크 검색
  await page.fill('#q', 'https://www.coupang.com/vp/products/1?q=airpods'); await page.press('#q', 'Enter'); await page.waitForTimeout(100);
  ok(/쿠팡/.test(await page.locator('.banner').textContent()), '링크 → 상품 + 쿠팡과 비교');
  await page.click('[data-act=back]', T); await page.waitForTimeout(100);
  await page.fill('#q', 'smartstore.naver.com/a/products/9'); await page.press('#q', 'Enter'); await page.waitForTimeout(100);
  await page.click('[data-act=linkpick] >> nth=2', T); await page.waitForTimeout(100);
  ok(/네이버쇼핑/.test(await page.locator('.banner').textContent()), '모르는 링크 → 상품 고르기 → 비교 띠');
  await page.click('[data-act=back]', T); await page.click('[data-act=back]', T); await page.waitForTimeout(100);
  // 카드 추천 → 추가
  const before = await page.getAttribute('.wallet-btn', 'aria-label');
  await page.click('.rec [data-act=addcard] >> nth=0', T); await page.waitForTimeout(100);
  ok(before !== await page.getAttribute('.wallet-btn', 'aria-label'), '추천 카드 추가 → 지갑 반영');
  await page.evaluate(() => { const A = window.__app; A.S.mine = ['삼성카드','신한카드','네이버페이']; try{localStorage.setItem('card-price-app-v1:mine', JSON.stringify(A.S.mine));}catch(e){} A.render(); });
  // 없는 상품
  await page.fill('#q', '냉장고'); await page.press('#q', 'Enter'); await page.waitForTimeout(100);
  ok(await page.locator('text=아직 비교할 수 없어요').count() === 1, '없는 상품 안내');
  await page.click('[data-act=back]', T); await page.waitForTimeout(100);
  // 카드 추가 → 저장 + 가격 재계산
  await page.click('.wallet-btn', T);
  ok(await page.locator('.pick').count() === 17, '카드·페이 17종');
  await page.click('.seg button:has-text("간편결제")', T); ok(await page.locator('.pick').count() === 6, '간편결제 6종');
  await page.click('.seg button:has-text("전체")', T);
  await page.fill('#cq', '롯데'); await page.waitForTimeout(80);
  ok(await page.locator('.pick').count() >= 1 && await page.locator('#cq').evaluate(e => e === document.activeElement), '카드 검색(입력칸 유지)');
  await page.click('.pick:has-text("롯데카드")', T);
  ok(JSON.parse(await page.evaluate(k => localStorage.getItem(k), MK)).includes('롯데카드'), '카드 선택 저장');
  await page.fill('#cq', '');
  await page.click('.cta-bar .btn', T); await page.waitForTimeout(100);
  ok(/4장/.test(await page.getAttribute('.wallet-btn','aria-label')), '홈 지갑에 반영');
  // 설정
  await page.click('.tabbar a:has-text("내 정보")', T);
  await page.click('.choice button:has-text("어둡게")', T); ok(await attr(page, 'data-theme') === 'dark', '어둡게');
  await page.click('.choice button:has-text("아주 크게")', T); ok(await attr(page, 'data-size') === 'xlarge', '아주 크게');
  ok(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize) === '20.8px', '기본 글자 20.8px(16×1.3)');
  await page.reload(); await page.waitForTimeout(200);
  ok(await attr(page, 'data-theme') === 'dark' && await attr(page, 'data-size') === 'xlarge' && /4장/.test(await page.getAttribute('.wallet-btn','aria-label')), '새로고침 후 설정·카드 유지');
  await page.click('.tabbar a:has-text("내 정보")', T);
  await page.click('button:has-text("저장된 정보 초기화")', T); await page.click('button:has-text("취소")', T);
  ok(await page.locator('button:has-text("저장된 정보 초기화")').count() === 1, '초기화 취소');
  await page.click('button:has-text("저장된 정보 초기화")', T); await page.click('[data-act=doreset]', T); await page.waitForTimeout(100);
  ok(await attr(page, 'data-theme') === 'light' && await page.evaluate(k => localStorage.getItem(k), KEY) === null, '초기화');
  // 목표가
  await page.click('.tabbar a:has-text("홈")', T); await page.click('.today-row', T);
  await page.click('[data-act=goal]', T); await page.click('[data-act=step][data-arg="-1000"]', T);
  const v = await page.locator('.stepper .val b').textContent();
  await page.click('[data-act=savegoal]', T); await page.waitForTimeout(100);
  ok(await page.locator('.toast').count() === 1 && /알려드릴게요/.test(await page.locator('.toast').textContent()), '목표가 저장 토스트 ' + v);
  // 알림
  ok(await page.locator('.rank-row').count() > 0, '저장 후 상품 화면으로 돌아옴');
  await page.click('[data-act=back]', T); await page.waitForTimeout(100);
  await page.click('.tabbar a:has-text("가격알림")', T);
  const un = await page.locator('.msg.unread').count(); await page.click('.msg.unread >> nth=0', T); await page.waitForTimeout(100);
  ok(un === 3 && await page.locator('.rank-row').count() > 0, '알림 누르면 상품 화면');
  await ctx.close();
  // 시스템 다크 + 잘못된 값 + 저장소 차단
  [ctx, page] = await mk({ colorScheme: 'dark' }); ok(await attr(page, 'data-theme') === 'dark', '기기 다크 따라감');
  await page.emulateMedia({ colorScheme: 'light' }); await page.waitForTimeout(100); ok(await attr(page, 'data-theme') === 'light', '실시간 반영'); await ctx.close();
  for (const bad of ['{"theme":"neon","size":"huge"}', 'x', '[1]']) { [ctx, page] = await mk({}, `localStorage.setItem('${KEY}', ${JSON.stringify(bad)});localStorage.setItem('${MK}','["없는카드",3]')`); ok(await attr(page, 'data-theme') === 'light' && await attr(page, 'data-size') === 'normal' && /3장/.test(await page.getAttribute('.wallet-btn','aria-label')), '잘못된 저장값 → 기본값 ' + bad); await ctx.close(); }
  [ctx, page] = await mk({}, `Object.defineProperty(window,'localStorage',{get(){throw new Error('x')}})`); ok(await page.locator('.today-row').count() === 1, '저장소 차단돼도 동작'); await ctx.close();
  // 카드 조건: 신한 지난달 실적 못 채움 → 11번가 신한 할인 빠짐
  [ctx, page] = await mk();
  const p11 = async () => page.evaluate(() => { const A = window.__app; return ranking(PROD[1], A.S.mine, ALL_ON).find((o) => o.s === '11st').final; });
  const before11 = await p11();
  await page.click('.pf-btn:has-text("신한카드")', T); await page.waitForTimeout(100);
  await page.click('[data-act=ulast][data-arg=no]', T); await page.fill('#uspent', '120000'); await page.click('[data-act=usave]', T); await page.waitForTimeout(100);
  const after11 = await p11();
  ok(after11 > before11, '실적 미달 → 할인 제외 ' + before11 + '→' + after11);
  ok(/120,000/.test(await page.locator('.pf-btn:has-text("신한카드")').textContent()), '홈 실적 칸에 입력값');
  // 월 한도: 삼성 받은 할인 25,000 → 쿠팡 삼성 할인 최대 5,000
  await page.click('.pf-btn:has-text("삼성카드")', T); await page.waitForTimeout(100);
  await page.click('[data-act=ulast][data-arg=yes]', T); await page.fill('#ugot', '25000'); await page.click('[data-act=usave]', T); await page.waitForTimeout(100);
  const cp = await page.evaluate(() => { const o = ranking(PROD[1], window.__app.S.mine, ALL_ON).find((o) => o.s === 'coupang'); return o.best ? o.best.amt : 0; });
  ok(cp === 5000, '월 한도 반영 쿠팡 삼성 할인 ' + cp);
  // 새로고침 후 유지 + 백업 왕복
  await page.reload(); await page.waitForTimeout(200);
  ok(/120,000/.test(await page.locator('.pf-btn:has-text("신한카드")').textContent()), '카드 조건 새로고침 후 유지');
  await page.click('.tabbar a:has-text("내 정보")', T); await page.click('[data-act=bkmake]', T);
  const code = await page.inputValue('#bkout'); ok(code.startsWith('CPK1.'), '백업 코드 생성');
  await page.click('[data-act=askreset]', T); await page.click('[data-act=doreset]', T); await page.waitForTimeout(100);
  await page.click('[data-act=bkin]', T); await page.fill('#bkinput', code); await page.click('[data-act=bkapply]', T); await page.waitForTimeout(150);
  const us = await page.evaluate(() => window.__app.S.usage['신한카드']);
  ok(us && us.spent === 120000 && us.last === 'no', '백업으로 되돌리기');
  await page.click('[data-act=bkin]', T); await page.fill('#bkinput', 'CPK1.망가진코드'); await page.click('[data-act=bkapply]', T); await page.waitForTimeout(100);
  ok(/올바르지/.test(await page.locator('.toast').textContent()), '잘못된 백업 코드 안내');
  // 쇼핑몰 링크
  await page.evaluate(() => { const A = window.__app; A.S.pid = 1; A.S.screen = 'product'; A.render(); });
  const href = await page.getAttribute('a.btn.primary[target=_blank]', 'href');
  ok(/^https:\/\/(search\.shopping\.naver\.com|www\.coupang\.com|search\.11st)/.test(href), '보러 가기 링크 ' + href.slice(0, 50));
  await page.evaluate(() => { const A = window.__app; A.S.link = null; A.S.notFound = '냉장고'; A.S.screen = 'notfound'; A.render(); });
  ok(await page.locator('a.chip[target=_blank]').count() === 7, '없는 상품 → 쇼핑몰 7곳 링크');
  // 목표가 저장 유지
  await page.evaluate(() => { const A = window.__app; A.S.targets[2] = 333000; saveAlerts(); });
  await page.reload(); await page.waitForTimeout(150);
  ok(await page.evaluate(() => window.__app.S.targets[2]) === 333000, '목표가 새로고침 후 유지');
  await ctx.close();
  console.log(`통과 ${pass} / 실패 ${fail}`, '오류:', errs); await b.close();
})();
