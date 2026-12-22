// 결제창 캡처 읽기: 견본 10장 정확도, 넣는 방법(고르기·붙여넣기·끌어놓기·공유·폰 앱), 취소·오류·인터넷 끊김, 사진이 남지 않는지
// 견본(shots/)은 쇼핑몰 화면을 흉내 내 만든 가짜 화면이에요.
const { chromium, open, URL } = require('./lib'); const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, 'shots'), T = JSON.parse(fs.readFileSync(path.join(DIR, 'truth.json'), 'utf8')), file = (n) => path.join(DIR, n), b64 = (n) => fs.readFileSync(file(n)).toString('base64');
let ok = 0, bad = 0; const t = (n, c, x = '') => { c ? ok++ : bad++; if (!c) console.log('  ✗', n, x); };
const done = (p, ms = 45000) => p.waitForFunction(() => window.__app.S.c.shot && !window.__app.S.c.shot.busy, null, { timeout: ms });
const st = (p) => p.evaluate(() => { const c = window.__app.S.c, s = c.shot || {}; return { screen: window.__app.S.screen, s: c.s, base: c.base, coupon: c.coupon, ship: c.ship, err: s.err, r: s.res, img: (s.img || '').length }; });
const say = (p) => p.evaluate(() => document.querySelector('#app').innerText);
(async () => { const b = await chromium.launch();
  const A = async () => { // 정확도와 화면
    const { page: p, errs } = await open(b);
    for (const x of T) { await p.setInputFiles('#shotfile', file(x.file)); await done(p); const r = await st(p);
      if (x.none) { t(x.file + ' 금액 없음 안내', !!r.err && /찾지 못했어요/.test(r.err)); continue; }
      t(x.file + ' 금액', r.r && r.r.total === x.total, JSON.stringify(r.r && r.r.total)); t(x.file + ' 쇼핑몰', r.s === x.store, r.s); t(x.file + ' 계산값', r.base - r.coupon + r.ship === x.total + x.card, [r.base, r.coupon, r.ship].join());
      t(x.file + ' 확실 표시가 틀리지 않음', !r.r.sure || r.r.total === x.total); const s = await say(p); t(x.file + ' 읽은 금액 글자', s.includes(x.total.toLocaleString('ko-KR') + '원을 읽었어요')); t(x.file + ' 카드 할인 안내', !!x.card === /이미 빠져 있어요/.test(s));
      t(x.file + ' 입력 칸 접힘', !(await p.$('#cbase'))); t(x.file + ' 잘라낸 사진', r.img > 500); }
    // 고치기 → 다른 쇼핑몰 → 금액 직접 수정
    await p.setInputFiles('#shotfile', file('coupang.jpg')); await done(p); await p.click('[data-act=shotedit]'); t('고치기: 입력 칸 열림', !!(await p.$('#cbase'))); t('고치기: 초점 이동', await p.evaluate(() => document.activeElement.dataset.act === 'cstore'));
    await p.click('[data-act=cstore][data-arg="11st"]'); await p.fill('#cbase', '12345'); let r = await st(p); t('고친 값', r.s === '11st' && r.base === 12345);
    const picks = await p.$$eval('[data-act=shotpick]', (e) => e.map((x) => +x.dataset.arg)); t('다른 금액 후보', picks.length > 1, picks.join()); await p.click('[data-act=shotpick] >> nth=0'); r = await st(p); t('후보 고르기', r.base - r.coupon + r.ship === picks[0]);
    // 캡처 → 기록
    await p.setInputFiles('#shotfile', file('coupang.jpg')); await done(p); await p.click('[data-act=paid]'); t('캡처에서 결제 기록', await p.evaluate(() => { const r = window.__app.S.records; return r.length === 1 && r[0].s === 'coupang' && r[0].card === '삼성카드'; }));
    await p.click('[data-act=undo]'); r = await st(p); t('기록 되돌리면 캡처 결과도 돌아옴', r.screen === 'calc' && r.r && r.r.total === 57780);
    // 이름 없이 저장 → 이름 칸을 열어 줌
    await p.click('[data-act=saveprice]'); t('이름 없이 저장하면 이름 칸이 열림', await p.evaluate(() => document.activeElement.id === 'cname'));
    await p.click('[data-act=home]'); await p.click('[data-act=newcalc]'); t('새 계산은 캡처를 비움', !(await st(p)).r);
    t('저장소에 사진이 안 남음', await p.evaluate(() => !JSON.stringify({ ...localStorage }).includes('data:image'))); t('오류 없음', !errs.length, errs.join(' | ')); await p.context().close(); };
  const B = async () => { // 넣는 방법과 오류
    const { page: p, errs } = await open(b); const out = []; p.on('request', (q) => { const u = q.url(); if (!/^(data:|blob:)/.test(u) && (q.method() !== 'GET' || !u.startsWith('http://127.0.0.1'))) out.push(q.method() + ' ' + u.slice(0, 60)); });
    const fire = (type, n, extra = '') => p.evaluate(([type, d, n, extra]) => { const f = new File([Uint8Array.from(atob(d), (x) => x.charCodeAt(0))], n, { type: 'image/' + (n.endsWith('png') ? 'png' : 'jpeg') }), dt = new DataTransfer(); dt.items.add(f); if (extra) dt.setData('text/plain', extra); const e = type === 'paste' ? new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }) : new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }); (document.activeElement || document.body).dispatchEvent(e); }, [type, b64(n), n, extra]);
    await fire('paste', '11st.jpg'); await done(p); t('붙여넣기(Ctrl+V)', (await st(p)).r.total === 15670); await p.click('[data-act=home]');
    await fire('drop', 'gmarket.jpg'); await done(p); t('끌어다 놓기', (await st(p)).r.total === 214000); t('화면 낭독기 안내', /214,000원을 읽었어요\. .+/.test(await p.textContent('#say')), await p.textContent('#say')); await p.evaluate(() => { const dt = new DataTransfer(); dt.items.add(new File(['a'], 'a.txt', { type: 'text/plain' })); document.body.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); }); t('사진이 아닌 파일을 놓으면 안내', /사진 파일만/.test(await p.textContent('#toast'))); await p.click('[data-act=home]');
    await p.focus('#q'); await fire('paste', '11st.jpg', '쿠팡 89,000'); await p.waitForTimeout(300); t('글을 붙여 넣을 때는 가로채지 않음', (await st(p)).screen === 'home');
    // 폰 앱에서 조각으로 넘어오는 사진
    await p.evaluate((d) => { const u = 'data:image/jpeg;base64,' + d; window.__shotBuf = null; for (let i = 0; i < u.length; i += 30000) window.__shot(u.slice(i, i + 30000), i + 30000 >= u.length); }, b64('lotteon.jpg')); await done(p); t('폰 앱에서 공유', (await st(p)).r.total === 1262020);
    for (const x of ['', 'abc', 'data:text/html;base64,PGI+', 'data:image/png;base64,@@@@', '<img src=x onerror=alert(1)>']) await p.evaluate((x) => { window.__shotBuf = null; window.__shot(x, true); }, x); await p.waitForTimeout(500); t('이상한 값에도 멀쩡함', !errs.length, errs.join()); t('공유한 사진이 깨졌으면 안내', (await st(p)).screen === 'calc' && /공유한 사진을 열지 못했어요/.test(await say(p)) && !!(await p.$('.banner.err [data-act=shot]')));
    await p.evaluate(() => { window.ReactNativeWebView = { postMessage() {} }; window.__CPA_NATIVE = { remind: true, share: true }; }); await p.click('[data-act=newcalc]').catch(() => p.evaluate(() => window.__app.go('calc', { tab: true }))); const pc = await p.evaluate(() => PC); t('넣는 방법 안내', pc ? /Ctrl\+V/.test(await p.evaluate(() => { window.__app.S.c = NOCALC(); window.__app.render(); return document.querySelector('.hint').innerText; })) : true); await p.evaluate(() => { delete window.ReactNativeWebView; delete window.__CPA_NATIVE; });
    // 그만두기 → 다시 읽기, 읽는 중 다른 계산 시작
    await p.setInputFiles('#shotfile', file('naver.png')); await p.waitForSelector('[data-act=shotstop]'); await p.click('[data-act=shotstop]'); t('그만두기', !(await p.evaluate(() => window.__app.S.c.shot))); await p.setInputFiles('#shotfile', file('naver.png')); await done(p); t('그만둔 뒤 다시 읽기', (await st(p)).r.total === 372200);
    await p.setInputFiles('#shotfile', file('ssg.png')); await p.click('[data-act=home]'); await p.click('[data-act=newcalc]'); await p.waitForTimeout(4000); let r = await st(p); t('읽는 중 새 계산을 시작하면 섞이지 않음', !r.r && !r.base);
    await p.setInputFiles('#shotfile', file('coupang.jpg')); await p.setInputFiles('#shotfile', file('gmarket.jpg')); await done(p); await p.waitForTimeout(2500); t('연달아 넣으면 마지막 사진만', (await st(p)).r.total === 214000, JSON.stringify((await st(p)).r && (await st(p)).r.total));
    // 오류 안내
    const give = async (name, type, body) => { await p.setInputFiles('#shotfile', { name, mimeType: type, buffer: Buffer.from(body, 'base64') }); await done(p); return (await st(p)).err || ''; };
    t('사진이 아닌 파일', /사진 파일만/.test(await give('a.txt', 'text/plain', 'aGk='))); t('깨진 사진', /열 수 없어요/.test(await give('a.png', 'image/png', 'aGk='))); t('너무 작은 사진', /너무 작아서/.test(await give('a.png', 'image/png', 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')));
    t('오류 뒤 다시 고르기 단추', /다른 사진 고르기/.test(await say(p))); await p.setInputFiles('#shotfile', file('11st.jpg')); await done(p); t('오류 뒤 정상 읽기', (await st(p)).r.total === 15670); t('사진을 밖으로 보내지 않음', !out.length, out.join()); t('오류 없음', !errs.length, errs.join(' | ')); await p.context().close();
    // 도구를 못 받을 때
    const q = await (await b.newContext({ serviceWorkers: 'block' })).newPage(); await q.goto(URL); await q.route('**/ocr/**', (r) => r.abort()); await q.setInputFiles('#shotfile', file('11st.jpg')); await done(q); t('도구를 못 받으면 안내', /받지 못했어요/.test((await st(q)).err));
    await q.unroute('**/ocr/**');
    for (const f of ['kor.traineddata.gz', 'tesseract-core-simd-lstm.wasm.js', 'worker.min.js']) { const h = (r) => (f.startsWith('kor') ? r.fulfill({ status: 503, body: '' }) : r.abort()); await q.route('**/ocr/' + f, h); const t0 = Date.now(); await q.setInputFiles('#shotfile', file('11st.jpg')); await done(q); const e = (await st(q)).err; t('받다가 끊기면 바로 안내: ' + f, /받지 못했어요/.test(e) && Date.now() - t0 < 12000, e + ' ' + (Date.now() - t0) + 'ms'); await q.unroute('**/ocr/' + f, h); }
    await q.setInputFiles('#shotfile', file('11st.jpg')); await done(q); t('다시 연결되면 읽기', ((await st(q)).r || {}).total === 15670); await q.context().close(); };
  const C = async () => { // 설치한 웹앱: 공유와 오프라인
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage(); await p.goto(URL); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    const post = async (o) => { await Promise.all([p.waitForNavigation(), p.evaluate(([o, d]) => { const f = document.createElement('form'); f.method = 'post'; f.action = './share'; f.enctype = 'multipart/form-data'; for (const k of ['title', 'text', 'url']) if (o[k]) { const i = document.createElement('input'); i.name = k; i.value = o[k]; f.append(i); } if (d) { const i = document.createElement('input'), dt = new DataTransfer(); i.type = 'file'; i.name = 'shot'; dt.items.add(new File([Uint8Array.from(atob(d), (x) => x.charCodeAt(0))], 's.jpg', { type: 'image/jpeg' })); i.files = dt.files; f.append(i); } document.body.append(f); f.submit(); }, [o, o.shot ? b64(o.shot) : ''])]); };
    await post({ shot: 'coupang.jpg' }); await done(p); t('설치한 웹앱으로 캡처 공유', (await st(p)).r.total === 57780); t('공유한 사진을 바로 지움', await p.evaluate(async () => !(await (await caches.open('cpa-share')).match('shot')))); t('주소에 흔적이 없음', !(await p.evaluate(() => location.search)));
    await post({ title: '에어팟', text: '쿠팡 289,000' }); await p.waitForTimeout(500); let r = await st(p); t('설치한 웹앱으로 글 공유', r.screen === 'calc' && r.base === 289000 && r.s === 'coupang', JSON.stringify(r));
    t('읽기 도구가 저장됨', await p.evaluate(async () => (await (await caches.open('cpa-ocr-v1')).keys()).length >= 4)); await ctx.setOffline(true); await p.reload(); await p.setInputFiles('#shotfile', file('11st.jpg')); await done(p); r = await st(p); t('인터넷 없이도 읽기', r.r && r.r.total === 15670, r.err); await ctx.close(); };
  const D = async () => { // 폰(손가락) 화면에서의 안내 문구
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(); await p.route(/fonts\.g/, (r) => r.abort()); await p.goto(URL); const hint = () => p.evaluate(() => { window.__app.go('calc', { tab: true }); return document.querySelector('.hint').innerText; });
    let h = await hint(); t('그냥 웹에서는 공유 안내 없음', !/공유/.test(h) && !/Ctrl/.test(h), h); await p.evaluate(() => { window.ReactNativeWebView = { postMessage() {} }; window.__CPA_NATIVE = { share: true }; }); h = await hint(); t('폰 앱에서는 공유 안내', /공유 → 최저픽/.test(h), h); const press = async (n) => { await p.evaluate((n) => { window.__sent = []; window.ReactNativeWebView = { postMessage: (m) => window.__sent.push(JSON.parse(m).type) }; window.__CPA_NATIVE = n; window.__app.go('calc', { tab: true }); }, n); let files = 0; const on = () => files++; p.on('filechooser', on); await p.click('[data-act=shot]'); await p.waitForTimeout(400); p.off('filechooser', on); return [await p.evaluate(() => window.__sent.includes('pick')), files]; };
    let k = await press({ share: true, pick: true }); t('새 앱에서는 폰의 사진 고르기 화면', k[0] && !k[1], k.join()); k = await press({ share: true }); t('예전 앱에서는 파일 고르기', !k[0] && k[1] === 1, k.join()); await ctx.close(); };
  const E = async () => { // 읽기 규칙: 만들면서 실제로 틀렸던 모양들. '글자@80'은 읽기 도구의 자신감
    const { page: p } = await open(b), q = (...rows) => p.evaluate((rows) => { const ws = []; rows.forEach((r, i) => { let x = 20; r.split(' ').forEach((w) => { const m = /^(.*)@(\d+)$/.exec(w), s = m ? m[1] : w; ws.push({ t: s, c: m ? +m[2] : 92, x0: x, x1: x + s.length * 14, y0: 40 * i, y1: 40 * i + 22 }); x += s.length * 14 + 10; }); }); const r = window.shotParse(ws); return { total: r.total, base: r.base, coupon: r.coupon, ship: r.ship, card: r.cardOff, sure: r.sure, store: r.store }; }, rows), is = (n, r, w) => t('규칙: ' + n, Object.keys(w).every((k) => r[k] === w[k]), JSON.stringify(r));
    is('흐린 합계에 끼어든 숫자는 계산한 값으로', await q('쿠팡 주문/결제', '총 상품 금액 574,000 원', '총 할인 금액 -57,400 원', '최종 결제 금액 5416,600@20 원', '5416,600@15 원 결제 하기'), { total: 516600, base: 574000, coupon: 57400, sure: false });
    is('할부 금액은 합계가 아님', await q('상품 금액 2,479,000 원', '쿠폰 할인 -74,370 원', '배송비 +2,500 원', '총 결제 금액', '200,594 원 (12 개', '총 2,407,130@45 원 결제 하기'), { total: 2407130, ship: 2500 });
    is('단추 옆 적립금은 합계가 아님', await q('쿠팡 주문/결제', '주문 금액 445,400 원', '즉시 할인 -13,360 원', '총 배송비 +2,500 원', '결제 하기', '4,311 원'), { total: 434540 });
    is('이름을 못 읽어도 카드 할인은 따로', await q('주 무 금 럭 39,890 원', '배 측 비 +3,000 원', '가트 즉시 코이 -2,790 원', '총 결제 금액 40,100 원', '40,100 원 결제 하기'), { total: 40100, base: 39890, ship: 3000, card: 2790, coupon: 0, sure: true });
    is('비슷한 다른 숫자가 있으면 확인 필요', await q('쿠팡 주문/결제', '344,610@42 원', '상품 금액 344,620@85 원', '총 결제 금액 344,620@87 원'), { total: 344620, sure: false });
    is('할인이 없어도 둘 다 또렷하면 확인됨', await q('쿠팡 주문/결제', '상품 금액 45,000 원', '총 결제 금액 45,000 원'), { total: 45000, sure: true });
    is('흐린 숫자끼리 같으면 확인 필요', await q('쿠팡 주문/결제', '상품 금액 45,000@60 원', '총 결제 금액 45,000@70 원'), { total: 45000, sure: false });
    is('쉼표 앞에 끼어든 기호', await q('롯데ON 상품', '판매가 92/,100@52 원'), { total: 92100, store: 'lotteon' });
    is('결제 수단의 네이버페이는 쇼핑몰이 아님', await q('옥션 주문번호 1234567', '결제 금액 30,000 원', '결제 수단 네이버페이'), { store: 'auction' });
    is('네이버페이만 보이면 네이버', await q('네이버페이 주문서', '총 결제 금액 30,000 원'), { store: 'naver', total: 30000 }); await p.context().close(); };
  await Promise.all([A(), B(), C(), D(), E()]); await b.close(); console.log(`캡처 읽기 ${ok}/${ok + bad} 통과`); process.exit(bad ? 1 : 0); })();
