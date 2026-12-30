const { chromium, open } = require('./lib'), { BEN } = require('./lib');
(async () => {
  const b = await chromium.launch(); const { page, errs } = await open(b);
  await page.evaluate((ben) => { const v = (0, eval)(ben); window.__EX = v; }, BEN);
  const res = await page.evaluate(() => {
    const out = [], ok = (c, m) => out.push([!!c, m]), S = window.__app.S, M = S.month;
    // 앱에는 실제 카드의 할인율이 하나도 없어야 해요
    ok(CARDS.length === 17 && CARDS.every((c) => !c.r.length && !c.req && !c.mcap), '실제 카드에 미리 넣은 혜택이 없음'); ok(S.mine.every((n) => CARD[n].demo && n.startsWith('예시')) && S.first, '처음에는 지어낸 예시 카드만');
    ok(real(['예시 페이', '삼성카드']).join() === '삼성카드' && cleanMine(['예시 페이', '삼성카드']).join() === '삼성카드', '진짜 카드를 고르면 예시 카드는 빠짐'); ok(!cleanBenefits({ '예시 페이': { r: [{ store: 'all', type: 'bill', rate: 9 }] } })['예시 페이'], '예시 카드 혜택은 저장값으로 못 바꿈');
    { const was = S.mine; S.mine = ['삼성카드', '신한카드']; S.first = false; S.ben = cleanBenefits({ '신한카드': { r: [] } }); buildCards(S.ben); ok(unknown().join() === '삼성카드', '혜택을 알려 줄 카드만 물어봄(할인 없는 카드는 안 물어봄)'); const op = cardOptions({ s: 'coupang', base: 100000, coupon: 0, ship: 0 }, S.mine); ok(op.every((x) => !x.amt) && op.find((x) => x.card === '삼성카드').ask, '혜택을 모르는 카드는 추천하지 않음'); ok(tasks().some((x) => x.a === 'quick' && x.g === '삼성카드'), '혜택을 알려 달라고 안내'); S.mine = was; }
    const EXB = window.__EX, bc = (b) => buildCards({ ...cleanBenefits(EXB), ...b }); bc({}); S.ben = cleanBenefits(EXB); S.mine = ['삼성카드', '신한카드', '네이버페이'];
    // 표시
    ok(won(15000) === '1만 5천 원' && won(20000) === '2만 원' && won(3500) === '3,500원' && won(300000) === '30만 원' && won(12340) === '12,340원', '금액 표시: 1만 5천을 2만으로 올리지 않음');
    ok(josa('에어팟', '이', '가') === '에어팟이' && josa('모니터', '이', '가') === '모니터가' && josa('에어팟 프로 2 (USB-C)', '이', '가').endsWith('가'), '조사');
    // 한 규칙
    ok(ruleAmt(R('x', 'bill', 5, { cap: 20000 }), 300000) === 15000, '5% 계산'); ok(ruleAmt(R('x', 'bill', 5, { cap: 20000 }), 500000) === 20000, '한 번에 최대');
    ok(ruleAmt(R('x', 'instant', 0, { amt: 10000, min: 100000 }), 99999) === 0 && ruleAmt(R('x', 'instant', 0, { amt: 10000, min: 100000 }), 100000) === 10000, '최소 결제 경계');
    ok(ruleAmt(R('x', 'bill', 3), 12345) === 370 && ruleAmt(R('x', 'bill', 1.2), 10000) === 120, '10원 단위 내림, 소수 할인율'); ok(ruleAmt(R('x', 'instant', 0, { amt: 5000 }), 3000) === 3000, '할인이 가격보다 클 수 없음');
    // 한 쇼핑몰
    S.usage = {}; const o = O('naver', 309000, 5000), c = O('coupang', 319000);
    ok(offer(o, ['네이버페이']).final === 288800 && offer(o, ['네이버페이']).payNow === 304000 && offer(o, ['네이버페이']).later === 15200, '적립: 결제창 304,000 / 나중 15,200');
    ok(offer(o, ['네이버페이'], { coupon: true, card: true, point: false }).final === 304000, '적립 끄기'); ok(offer(o, []).final === 304000 && offer(O('naver', 64800, 0, 3000), []).final === 67800, '카드 없음, 배송비');
    const i1 = offer(O('11st', 305000), ['신한카드']); ok(i1.payNow === 295000 && i1.final === 295000 && i1.later === 0, '즉시할인은 결제창에서 바로'); const b1 = offer(c, ['삼성카드']); ok(b1.payNow === 319000 && b1.later === 15950, '청구할인은 나중에');
    ok(offer(O('coupang', 5000, 9000, 0), ['삼성카드']).final === 0, '쿠폰이 가격보다 커도 음수가 안 됨');
    S.usage = { '삼성카드': { m: M, last: 'no', spent: 0, got: 0 } }; const x1 = offer(c, ['삼성카드']); ok(!x1.best && x1.skipped.length === 1, '실적 미달 제외');
    S.usage = { '삼성카드': { m: M, last: 'yes', spent: 0, got: 25000 } }; const x2 = offer(c, ['삼성카드']); ok(x2.best.amt === 5000 && x2.best.capped, '남은 한도만큼');
    S.usage = { '삼성카드': { m: M, last: 'yes', spent: 0, got: 30000 } }; ok(!offer(c, ['삼성카드']).best, '한도 소진 제외');
    S.settings = { ...S.settings, perf: false }; ok(offer(c, ['삼성카드']).best.amt === 15950, '실적 관리 끄면 조건 없이 계산'); S.settings = { ...S.settings, perf: true };
    S.usage = {}; ok(offer(c, ['삼성카드']).best.check && /확인 필요/.test(condText(offer(c, ['삼성카드']).best)), '실적 모름 표시'); ok(offer(c, ['우리카드', '삼성카드', 'KB국민카드']).best.card === '삼성카드', '가장 큰 할인');
    ok(SAMPLES.every((p) => ranking(p, CARDS.map((k) => k.n)).every((v, i, a) => v.final > 0 && (!i || a[i - 1].final <= v.final))), '모든 카드 순위 정렬, 양수');
    // 기록 → 실적·한도
    const T = ymd(); S.records = cleanRecords([{ d: T, card: '삼성카드', s: 'coupang', pay: 100000, got: 5000 }, { d: T, card: '삼성카드', s: 'ssg', pay: 50000, got: 2000, cnt: false }, { d: '2020-01-01', card: '삼성카드', s: 'ssg', pay: 9, got: 9 }]);
    ok(usageOf('삼성카드').spent === 100000 && usageOf('삼성카드').got === 7000, '기록이 실적·받은 할인에 더해짐(실적 제외 결제도 한도는 씀)');
    S.usage = { '삼성카드': { m: M, last: 'yes', spent: -30000, got: 0 } }; ok(usageOf('삼성카드').spent === 70000, '총액을 낮게 고친 값도 유지');
    const pk = perfPick(cardOptions(O('coupang', 300000), ['삼성카드', '신한카드'])); ok(pk && pk.card === '삼성카드' && pk.same, '이 결제로 실적 달성');
    S.usage = { '신한카드': { m: M, last: 'yes', spent: 250000, got: 0 } }; S.records = []; const pk2 = perfPick(cardOptions(O('coupang', 60000), ['삼성카드', '신한카드'])); ok(pk2.card === '신한카드' && !pk2.same && pk2.extra === 1200, '할인 2등이어도 실적을 채우는 카드 안내');
    // 달 바뀜
    const roll = rollUsage(cleanUsage({ '삼성카드': { m: '2026-11', last: 'no', spent: 350000, got: 9000 }, '신한카드': { m: '2026-11', last: 'yes', spent: 100000, got: 1 }, '현대카드': { m: '2026-09', last: 'yes', spent: 900000, got: 1 } }), [], '2026-12');
    ok(roll['삼성카드'].last === 'yes' && roll['삼성카드'].spent === 0 && roll['삼성카드'].got === 0, '달이 바뀌면 0부터, 채운 실적은 충족으로'); ok(!roll['신한카드'] && !roll['현대카드'], '덜 채웠거나 오래된 값은 모름으로');
    ok(rollUsage({}, cleanRecords([{ d: '2026-12-05', card: '삼성카드', pay: 300000, got: 0 }]), '2027-01')['삼성카드'].last === 'yes', '해가 바뀌어도 기록만으로 실적 판단');
    ok(rollUsage(cleanUsage({ '삼성카드': { last: 'no', spent: 5, got: 6 } }), [], M)['삼성카드'].spent === 5, '예전 버전 저장값 유지');
    // 카드 나누기: 모든 경우를 다 세어 본 값과 비교
    S.usage = {}; S.records = []; let x = 77; const rnd = (n) => ((x = (x * 1103515245 + 12345) % 2147483648) >> 8) % n; let same = 0, better = 0; const N = 60;
    for (let t = 0; t < N; t++) {
      const mine = CARDS.map((k) => k.n).sort(() => rnd(3) - 1).slice(0, 3), ps = Array.from({ length: 3 }, (_, i) => ({ id: 'z' + i, name: 'z', offers: Object.keys(STORES).slice(rnd(3), 4 + rnd(3)).map((s) => O(s, 20000 + rnd(60) * 10000, rnd(3) * 3000, rnd(2) * 3000)) }));
      const opt = ps.map((p) => p.offers.flatMap((o) => [null, ...mine].map((n) => ({ pr: o.base - o.coupon, sh: o.ship, n, full: n ? Math.max(0, ...CARD[n].r.filter((r) => r.store === o.s).map((r) => ruleAmt(r, o.base - o.coupon))) : 0 }))));
      let min = Infinity; for (const a of opt[0]) for (const b2 of opt[1]) for (const c2 of opt[2]) { const u = {}; let s = 0; for (const z of [a, b2, c2]) { s += z.pr + z.sh; if (z.n) u[z.n] = (u[z.n] || 0) + z.full; } for (const n in u) s -= Math.min(u[n], CARD[n].mcap || Infinity); min = Math.min(min, s); }
      const r = splitPlan(ps, mine); if (r.total === min && r.rows.reduce((q, z) => q + z.final, 0) === r.total) same++; if (r.gain >= 0) better++;
    }
    ok(same === N && better === N, '카드 나누기 ' + N + '가지가 전수 계산과 같음 (' + same + ')');
    const t0 = performance.now(); splitPlan([...SAMPLES, SAMPLES[0], SAMPLES[1]], CARDS.map((k) => k.n)); ok(performance.now() - t0 < 1500, '8개 × 17장도 1.5초 안');
    // 링크·공유 글·한 줄 입력
    const L = (u) => (parseLink(u) || {}).store;
    ok(L('https://www.coupang.com/vp/products/1') === 'coupang' && L('m.11st.co.kr/products/9') === '11st' && L('https://smartstore.naver.com/a/b') === 'naver' && L('https://naver.me/xAb') === 'naver' && L('https://item.gmarket.co.kr/Item?goodscode=1') === 'gmarket' && L('http://itempage3.auction.co.kr/x') === 'auction', '쇼핑몰 링크');
    ok(parseLink('https://evilcoupang.com/x').store === null && parseLink('에어팟 프로') === null && parseLink('') === null, '가짜 주소·일반 글');
    const sh = parseShare('쿠팡을 추천합니다! 로봇청소기 물걸레 https://link.coupang.com/a/abc'); ok(sh.store === 'coupang' && sh.name === '로봇청소기 물걸레' && sh.url.startsWith('https://link.coupang.com/'), '공유한 글에서 이름과 링크');
    const Q = (q) => JSON.stringify(parseQuick(q)); const E = (store, price, name) => JSON.stringify({ store, price, name });
    ok(Q('쿠팡 89,000') === E('coupang', 89000, '') && Q('쿠팡 기저귀 89000원') === E('coupang', 89000, '기저귀') && Q('모니터 39만 5천원') === E(null, 395000, '모니터') && Q('11번가 12만') === E('11st', 120000, '') && Q('89000') === E(null, 89000, ''), '한 줄 입력');
    ok([ '닌텐도 스위치 2', '27인치 4K', '아이폰 15', '에어팟 프로 2', '', '9'.repeat(40), 'ㅇㅇ', '갤럭시 S24' ].every((q) => parseQuick(q) === null), '모델 번호는 가격으로 안 읽음');
    // 저장값 검증
    ok(JSON.stringify(cleanUsage([1])) === '{}' && JSON.stringify(cleanUsage({ '없는카드': {}, constructor: {}, __proto__: { a: 1 } })) === '{}', '카드 조건 검증'); ok(cleanRecords([null, 1, {}, { d: 'x', card: 'a' }, { d: '2026-12-01', card: 'a', pay: 'abc', s: 'hack' }]).length === 1, '기록 검증');
    const ow = cleanOwn([{ id: '"><img>', name: '<b>x</b>', offers: [{ s: 'coupang', base: 1000, url: 'javascript:alert(1)' }, { s: 'coupang', base: 5 }, { s: 'zz', base: 5 }] }, { name: 'y', offers: [] }, 5]); ok(ow.length === 1 && /^u[a-z0-9]+$/.test(ow[0].id) && ow[0].offers.length === 1 && ow[0].offers[0].url === '', '상품 검증: 위험한 링크·아이디 제거');
    const bn = cleanBenefits({ '삼성카드': { r: [{ store: 'coupang', type: 'bill', rate: 99 }, { store: 'x', type: 'bill', rate: 1 }], color: 99 }, '': {}, 'a': 3 }); ok(Object.keys(bn).length === 1 && bn['삼성카드'].r.length === 1 && bn['삼성카드'].r[0].rate === 50 && bn['삼성카드'].color === 0, '혜택 검증');
    const al = cleanAlerts({ targets: { 1: -3, 2: 'x', 3: 400000 }, hidden: ['2', 'zz'] }); ok(al.targets[1] === 285000 && al.targets[3] === 400000 && al.hidden.join() === '2', '목표가 검증');
    // 백업
    S.ben = cleanBenefits({ '내 카드😀': { color: 3, r: [{ store: 'all', type: 'point', rate: 1.5 }] } }); buildCards(S.ben); S.mine = ['내 카드😀', '토스페이']; S.records = cleanRecords([{ d: T, card: '내 카드😀', s: 'etc', pay: 100, got: 1 }]); S.own = ow; S.targets[1] = 277000; S.hidden = ['4'];
    const code = makeBackup(); S.ben = {}; buildCards({}); S.mine = []; S.records = []; S.own = []; S.targets[1] = 1; S.hidden = [];
    ok(applyBackup(code) && S.mine.join() === '내 카드😀,토스페이' && S.records.length === 1 && S.own.length === 1 && S.targets[1] === 277000 && S.hidden.join() === '4' && CARD['내 카드😀'].r[0].rate === 1.5, '백업 왕복(직접 만든 카드·기록·상품·이모지)');
    ok(applyBackup('CPK1.' + btoa(unescape(encodeURIComponent(JSON.stringify({ mine: ['신한카드'], usage: { '신한카드': { last: 'yes', spent: 5, got: 1 } }, targets: { 1: 5000 }, ruleOn: { 1: false }, settings: { theme: 'neon' } }))))) && S.mine.join() === '신한카드' && usageOf('신한카드').spent === 5 && S.settings.theme === 'system', '예전 버전(0.6) 백업 코드도 읽음');
    ok(['', 'abc', 'CPK1.@@@', 'CPK1.' + btoa('[1]'), 'CPK1.' + btoa('null'), 'CPK1.' + btoa('7')].every((z) => !applyBackup(z)), '망가진 백업 거부');
    // 추천·알림 계획
    S.ben = cleanBenefits(EXB); buildCards(S.ben); S.mine = ['삼성카드', '신한카드', '네이버페이']; S.usage = {};
    S.settings = { ...S.settings, remind: true, perf: true }; const rp = remindPlan(new Date(2026, 11, 3)); ok(rp.length === 2 && new Date(rp[0].at).getDate() === 26 && new Date(rp[1].at).getMonth() === 0, '월말·월초 알림 날짜'); ok(remindPlan(new Date(2026, 11, 30)).length === 1, '지난 알림은 안 보냄'); S.settings.remind = false; ok(!remindPlan().length, '끄면 알림 없음');
    ok(esc('<img src=x onerror=alert(1)>') === '&lt;img src=x onerror=alert(1)&gt;', 'HTML 이스케이프');
    // 상품 이름 → 그림. 모든 그림이 실제로 들어 있는지도 확인
    const want = { '갤럭시 버즈3 프로': 'earbuds', '소니 WH-1000XM6 헤드폰': 'earbuds', '갤럭시 워치8': 'watch', '갤럭시 S26 울트라': 'phone', '아이폰 18 프로': 'phone', '아이패드 에어': 'phone', '맥북 에어 M5': 'laptop', 'LG 그램 노트북 16': 'laptop', '삼성 TV 65인치': 'monitor', 'LG 올레드 evo': 'monitor', '다이슨 V16 청소기': 'vacuum', '위닉스 제습기 17L': 'purifier', '닌텐도 스위치2 본체': 'console', 'PS5 프로': 'console', '비스포크 AI 세탁기': 'washer', 'LG 식기세척기': 'washer', '삼성 김치냉장고': 'fridge', '시디즈 T50 의자': 'chair', '제주 삼다수 2L 24병': 'drink', '스타벅스 캡슐 커피': 'drink', '설화수 크림 60ml': 'beauty', '다이슨 에어랩': 'beauty', '종근당 락토핏 유산균': 'pills', '오메가3 180캡슐': 'pills', '수학 문제집 중3': 'book', '유니클로 후드 집업': 'clothes', '나이키 반팔 티셔츠': 'clothes', '크리넥스 휴지 30롤': 'parcel', '햇반 210g 36개': 'parcel', '레고 테크닉': 'bag', '책상 1200': 'bag', '크림빵 10개입': 'bag', '': 'bag' };
    for (const [n, k] of Object.entries(want)) ok(picOf({ name: n, icon: 'bag' }) === k, '상품 그림: ' + n + ' → ' + picOf({ name: n, icon: 'bag' }));
    const css = document.getElementById('pics').textContent, used = [...new Set([...PIC_KIND.map((k) => k[0]), ...Object.values(PIC_ICON), 'bag', ...'find compare calc drop wish record pig newcard perf limit oldprice backup rank edit wallet paid due empty instant bill ship pay input remind nocard nowish privacy restore theme faq additem sortcheap sortname sortdrop editprice history itemprice coupon shipfee pointon cardon total minpay maxcap lastreq lastyes lastno cardout shotpick shotshare shotpaste reading sure unsure perfon sampleon remindon fontsize themeauto wipe iteminfo gostore bestcombo priceup goaledit goalhit addcart split spread detail monthrec bettercard perfdone needname nodisc unread offline copied'.split(' ')])]; ok(used.every((k) => css.includes('.p-' + k + '{')) && css.split('\n').filter(Boolean).length === used.length + 2, '그림 ' + used.length + '장이 모두 들어 있음');
    // 새 기능 그림 78장이 화면 어딘가에서 실제로 쓰이는지, 메뉴판 칸 색이 CSS에 있는지
    { const code = [...document.scripts].map((x) => x.textContent).join(' '); for (const k of 'find compare calc drop wish record pig newcard perf limit oldprice backup rank edit wallet paid due empty instant bill ship pay input remind nocard nowish privacy restore theme faq additem sortcheap sortname sortdrop editprice history itemprice coupon shipfee pointon cardon total minpay maxcap lastreq lastyes lastno cardout shotpick shotshare shotpaste reading sure unsure perfon sampleon remindon fontsize themeauto wipe iteminfo gostore bestcombo priceup goaledit goalhit addcart split spread detail monthrec bettercard perfdone needname nodisc unread offline copied'.split(' ')) ok(new RegExp("(?:gp|art|pic|tile|tip)\\('" + k + "'|i: '" + k + "'|: '" + k + "'|(?:sw|row)\\('(?:[a-z-]+', ')?" + k + "'|\\? '" + k + "'|opt\\('" + k + "'").test(code), '그림을 화면에서 씀: ' + k);
    ok(Object.entries(TONE).every(([k, t]) => css.includes('.p-' + k + '{') && /^#[0-9A-F]{6}$/i.test(getComputedStyle(document.documentElement).getPropertyValue('--t-' + t).trim())), '메뉴판 칸마다 그림과 색이 있음'); }
    // 조사: 받침, ㄹ 받침, 숫자, 영어
    ok(josa('롯데ON', '이', '가') === '롯데ON이' && josa('쿠팡', '이', '가') === '쿠팡이' && josa('스위치 2', '이', '가') === '스위치 2가' && josa('갤럭시 버즈3', '은', '는') === '갤럭시 버즈3은' && josa('SSG', '이', '가') === 'SSG가', '조사: 이·가, 은·는');
    ok(ro('삼성카드') === '삼성카드로' && ro('내 통장') === '내 통장으로' && ro('생활') === '생활로' && ro('카드 1') === '카드 1로' && ro('카드 3') === '카드 3으로' && ro('마을금고 엠') === '마을금고 엠으로', '조사: 로·으로');
    // 픽이의 설명은 계산한 값과 같아야 해요
    { S.mine = ['삼성카드', '신한카드', '네이버페이']; S.usage = {}; S.records = []; S.settings = { ...S.settings, perf: true }; const op = cardOptions({ s: 'coupang', base: 129000, coupon: 0, ship: 0 }, S.mine), w = whyText(op[0], op, 'coupang').replace(/<[^>]+>/g, ' ');
      ok(op[0].card === '삼성카드' && w.includes('쿠팡에서  5% 를 깎아') && w.includes(fmt(op[0].amt - op[1].amt) + '원') && w.includes('신한카드보다') && w.includes(fmt(op[0].capLeft - op[0].amt) + '원 남아요'), '픽이 설명: 1등 카드 ' + w); const w2 = whyText(op[1], op, 'coupang').replace(/<[^>]+>/g, ' '); ok(w2.includes('삼성카드로 내면') && w2.includes('더 싸요'), '픽이 설명: 다른 카드를 고르면 1등 카드를 알려줌 ' + w2);
      const nv = cardOptions({ s: 'naver', base: 50000, coupon: 0, ship: 0 }, S.mine), w3 = whyText(nv[0], nv, 'naver'); ok(nv[0].card === '네이버페이' && w3.includes('포인트로 쌓아'), '픽이 설명: 적립');
      const say = () => { const l = cardOptions({ s: 'coupang', base: 129000, coupon: 0, ship: 0 }, S.mine); return whyText(l[0], l, 'coupang'); };
      S.usage = { '신한카드': { m: S.month, last: 'yes', spent: 0, got: 99999 } }; ok(say().includes('신한카드는 이번 달 할인 한도를 다 써서 뺐어요.'), '픽이 설명: 한도를 다 써서 빠진 카드 ' + say()); S.usage = { '신한카드': { m: S.month, last: 'no', spent: 0, got: 0 } }; ok(say().includes('신한카드는 지난달 실적을 못 채워 뺐어요.'), '픽이 설명: 실적을 못 채워 빠진 카드 ' + say()); S.usage = {}; S.mine = ['삼성카드', '네이버페이']; ok(say().includes('다른 카드는 여기서 할인이 없어요.'), '픽이 설명: 정말 할인이 없을 때'); S.mine = ['삼성카드']; ok(!/다른 카드|보다/.test(say()), '픽이 설명: 카드가 한 장이면 비교하지 않음'); S.mine = ['삼성카드', '신한카드', '네이버페이']; }
    // 월말 7일 안에는 실적이 남은 카드를 한 장 알려줘요
    { S.first = false; S.usage = {}; const has = tasks().some((x) => x.i === 'due'); ok(has === (daysLeft() <= 7), '실적 마감 알림: ' + daysLeft() + '일 남음'); S.settings.perf = false; ok(!tasks().some((x) => x.i === 'due'), '실적 관리를 끄면 마감 알림 없음'); S.settings.perf = true; }
    // 색을 입히는 3D 카드: 흰 카드와 칩 그림이 있고, 카드는 칩이 있고 간편결제는 없어요. 지운 카드 이름도 오류 없이 그려져요
    ok(css.includes(':root{--c3:url(') && css.includes(':root{--c3c:url('), '색을 입힐 흰 카드와 칩 그림이 있음');
    ok(mcard('삼성카드', 'sm').includes('chip3') && mcard('삼성카드').includes(CARD['삼성카드'].c[1]) && !mcard('네이버페이').includes('chip3') && mcard('없는 카드').includes('mcard'), '작은 카드: 카드만 칩, 자기 색, 없는 카드도 그려짐');
    // 카드 글자가 잘 읽히는지: 밝은 카드에는 짙은 글자, 나머지는 흰 글자(대비 4.5 이상)
    { const L = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0), C = (a, b) => (Math.max(L(a), L(b)) + 0.05) / (Math.min(L(a), L(b)) + 0.05);
    for (const [n, c] of [...CARDS.map((x) => [x.n, x.c]), ...COLORS.map((x) => [x[0], [x[1], x[2]]])]) ok(c.every((x) => C(x, bright(c[1]) ? '#1C2440' : '#FFFFFF') >= 4.5), '카드 글자 대비: ' + n);
    ok(plateOf('x', ['#E9A313', '#FFC53D']).includes(' lt') && !plateOf('x', ['#1D4BB0', '#2F6BE4']).includes(' lt'), '밝은 카드만 짙은 글자'); }
    ok(SAMPLES.every((p) => p.icon in PIC_ICON), '예시 상품마다 그림이 있음');
    return out;
  });
  const fail = res.filter((x) => !x[0]); console.log('단위 검사: 통과', res.length - fail.length, '/', res.length); fail.forEach((x) => console.log('  FAIL', x[1])); console.log('오류:', errs); await b.close();
})();
