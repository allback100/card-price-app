const { chromium, open } = require('./lib');
(async () => {
  const b = await chromium.launch(); const { page, errs } = await open(b);
  const res = await page.evaluate(() => {
    const out = []; const ok = (c, m) => out.push([!!c, m]);
    const S = window.__app.S;
    // ruleAmt
    ok(ruleAmt(R('x', 'bill', 5, { cap: 20000 }), 300000) === 15000, '5% 계산');
    ok(ruleAmt(R('x', 'bill', 5, { cap: 20000 }), 500000) === 20000, '최대 한도');
    ok(ruleAmt(R('x', 'instant', 0, { amt: 10000, min: 100000 }), 99999) === 0, '최소 결제 미만 0원');
    ok(ruleAmt(R('x', 'instant', 0, { amt: 10000, min: 100000 }), 100000) === 10000, '최소 결제 정확히');
    ok(ruleAmt(R('x', 'bill', 3), 12345) === 370, '10원 단위 내림');
    // offer: 쿠폰·카드·적립 켜고 끄기
    const o = { s: 'naver', base: 309000, coupon: 5000, ship: 0 };
    S.usage = {};
    ok(offer(o, ['네이버페이'], ALL_ON).final === 288800, '네이버 + 쿠폰 + 적립 = 288,800');
    ok(offer(o, ['네이버페이'], { coupon: true, card: true, point: false }).final === 304000, '적립 끄면 304,000');
    ok(offer(o, ['네이버페이'], { coupon: false, card: true, point: true }).final === 309000 - 15450, '쿠폰 끄면 적립이 판매가 기준');
    ok(offer(o, [], ALL_ON).final === 304000, '카드 없으면 쿠폰만');
    ok(offer({ s: 'naver', base: 64800, coupon: 0, ship: 3000 }, [], ALL_ON).final === 67800, '배송비 더하기');
    // 실적·한도
    const c = { s: 'coupang', base: 319000, coupon: 0, ship: 0 };
    S.usage = { '삼성카드': { last: 'no', spent: 0, got: 0 } };
    const x1 = offer(c, ['삼성카드'], ALL_ON); ok(!x1.best && x1.skipped.length === 1, '실적 미달 → 제외');
    S.usage = { '삼성카드': { last: 'yes', spent: 0, got: 25000 } };
    const x2 = offer(c, ['삼성카드'], ALL_ON); ok(x2.best.amt === 5000 && x2.best.capped, '월 한도 남은 5,000원까지');
    S.usage = { '삼성카드': { last: 'yes', spent: 0, got: 30000 } };
    const x3 = offer(c, ['삼성카드'], ALL_ON); ok(!x3.best && /한도/.test(x3.skipped[0].why), '한도 소진 → 제외');
    S.usage = {};
    const x4 = offer(c, ['삼성카드'], ALL_ON); ok(x4.best.check === true && /확인 필요/.test(condText(x4.best)), '실적 모름 → 확인 필요 표시');
    S.usage = { '네이버페이': { last: 'no', spent: 0, got: 0 } };
    ok(offer(o, ['네이버페이'], ALL_ON).final === 288800, '실적 조건 없는 페이는 영향 없음');
    S.usage = {};
    // 여러 카드 중 가장 큰 할인
    ok(offer(c, ['삼성카드', '우리카드', 'KB국민카드'], ALL_ON).best.card === '삼성카드', '가장 큰 할인 카드 고르기');
    // ranking 정렬
    const r = ranking(PROD[1], ['삼성카드', '신한카드', '네이버페이'], ALL_ON);
    ok(r.every((v, i) => i === 0 || r[i - 1].final <= v.final), '순위 정렬');
    ok(PRODUCTS.every((p) => ranking(p, CARDS.map((k) => k.n), ALL_ON).every((v) => v.final > 0 && Number.isFinite(v.final))), '모든 카드로도 가격이 양수');
    // 링크
    const L = (u) => parseLink(u);
    ok(L('https://www.coupang.com/vp/products/1').store === 'coupang', '쿠팡 링크');
    ok(L('m.11st.co.kr/products/9').store === '11st', '모바일 11번가');
    ok(L('https://smartstore.naver.com/a/b').store === 'naver', '스마트스토어');
    ok(L('https://item.gmarket.co.kr/Item?goodscode=1').store === 'gmarket', 'G마켓');
    ok(L('https://www.ssg.com/item/itemView.ssg').store === 'ssg', 'SSG');
    ok(L('https://www.lotteon.com/p/product/1').store === 'lotteon', '롯데ON');
    ok(L('http://itempage3.auction.co.kr/x').store === 'auction', '옥션');
    ok(L('https://evilcoupang.com/x').store === null, '비슷한 가짜 주소는 쿠팡 아님');
    ok(L('https://www.amazon.com/x').store === null, '모르는 쇼핑몰');
    ok(L('에어팟 프로') === null && L('27인치 4k') === null && L('') === null, '일반 검색어는 링크 아님');
    // 백업
    S.mine = ['삼성카드', '토스페이']; S.usage = { '삼성카드': { last: 'yes', spent: 123000, got: 1000 } }; S.targets[1] = 277000;
    const code = makeBackup(); S.mine = []; S.usage = {}; S.targets[1] = 1;
    ok(applyBackup(code) && S.mine.join() === '삼성카드,토스페이' && S.usage['삼성카드'].spent === 123000 && S.targets[1] === 277000, '백업 왕복(한글 포함)');
    ok(!applyBackup('') && !applyBackup('CPK1.@@@') && !applyBackup('abc') && !applyBackup('CPK1.' + btoa('[1,2]')) && !applyBackup('CPK1.' + btoa('null')) && !applyBackup('CPK1.' + btoa('7')), '망가진 백업 거부(빈 값·깨진 글자·배열·null·숫자)');
    ok(applyBackup('CPK1.' + toB64(JSON.stringify({ mine: ['없는카드', 3, '신한카드'], usage: { '신한카드': { last: 'hack', spent: -5, got: 1e12 } }, settings: { theme: 'neon' } }))) && S.mine.join() === '신한카드' && S.usage['신한카드'].last === 'unknown' && S.usage['신한카드'].spent === 0 && S.usage['신한카드'].got === 0 && S.settings.theme === 'system', '백업 속 이상한 값은 걸러냄');
    // 저장값 검증
    ok(JSON.stringify(cleanUsage([1, 2])) === '{}' && JSON.stringify(cleanUsage({ '없는카드': {} })) === '{}', '카드 조건 검증');
    const al = cleanAlerts({ targets: { 1: -3, 2: 'x', 3: 400000 }, ruleOn: { 1: 'yes', 2: false } });
    ok(al.targets[1] === PROD[1].target && al.targets[3] === 400000 && al.ruleOn[1] === true && al.ruleOn[2] === false, '알림 설정 검증');
    // 추천
    S.mine = ['삼성카드', '신한카드', '네이버페이']; S.usage = {};
    const rec = recommend(PRODUCTS.map((p) => p.id));
    ok(rec.length > 0 && rec.every((x) => !S.mine.includes(x.c.n) && x.gain > 0) && rec.every((x, i) => i === 0 || rec[i - 1].gain >= x.gain), '추천: 안 가진 카드, 절약 큰 순');
    ok(recommend([]).length === 0, '상품 없으면 추천 없음');
    // 이스케이프
    ok(esc('<img src=x onerror=alert(1)>') === '&lt;img src=x onerror=alert(1)&gt;', 'HTML 이스케이프');
    return out;
  });
  const fail = res.filter((x) => !x[0]);
  console.log('단위 검사: 통과', res.length - fail.length, '/', res.length); fail.forEach((x) => console.log('  FAIL', x[1]));
  console.log('오류:', errs); await b.close();
})();
