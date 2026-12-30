// 공통: 페이지 열기(외부 요청 차단), 오류 수집
const { chromium } = require('playwright');
const URL = process.env.APP_URL || 'http://127.0.0.1:8765/index.html';
// 실제 글꼴로 검사하기(글자 폭까지 진짜와 같게): FONTS=폴더. 그 폴더에서 npm i @fontsource/jua @fontsource/gothic-a1
const fs = require('fs'), path = require('path');
async function fonts(page) {
  const dir = (n) => path.join(process.env.FONTS, 'node_modules/@fontsource', n), head = { 'access-control-allow-origin': '*' };
  const css = [['jua', ['400']], ['gothic-a1', ['500', '700', '800']]].map(([n, ws]) => ws.map((w) => fs.readFileSync(path.join(dir(n), w + '.css'), 'utf8').replace(/url\(\.\/files\/([^)]+)\)/g, 'url(https://fonts.gstatic.com/' + n + '/$1)')).join('')).join('');
  await page.route(/fonts\.googleapis\.com/, (r) => r.fulfill({ contentType: 'text/css', headers: head, body: css }));
  await page.route(/fonts\.gstatic\.com/, (r) => { const m = r.request().url().match(/com\/([^/]+)\/(.+)$/); return r.fulfill({ headers: head, body: fs.readFileSync(path.join(dir(m[1]), 'files', m[2])) }); });
}
async function open(b, { width = 390, height = 844, theme = 'light', size = 'normal', init = '', colorScheme, dpr = 1 } = {}) {
  const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, colorScheme });
  await ctx.addInitScript(([t, s, extra]) => { try { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.setItem('card-price-app-v1:settings', JSON.stringify({ theme: t, size: s })); } } catch (e) {} if (extra) (0, eval)(extra); }, [theme, size, init]);
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.route('**/*', (r) => (r.request().url().startsWith('http://127.0.0.1') ? r.continue() : r.abort()));
  if (process.env.FONTS) await fonts(page);
  await page.goto(URL); await page.waitForTimeout(120); if (process.env.FONTS) await page.evaluate(() => document.fonts.ready);
  return { ctx, page, errs };
}
// 검사용 데이터: 내가 넣은 상품·기록·직접 만든 카드까지 채운 상태
const BEN = require('./benefits');
const SEED = `(() => { const S = window.__app.S, T = ymd();
  S.ben = cleanBenefits({ ...(${BEN}), '내 생활비 카드 이름이 길어요': { color: 6, req: 400000, mcap: 25000, r: [{ store: 'all', type: 'bill', rate: 1.2 }, { store: 'coupang', type: 'instant', rate: 7, cap: 15000, min: 30000 }] } }); buildCards(S.ben);
  S.mine = ['삼성카드', '신한카드', '네이버페이', '내 생활비 카드 이름이 길어요']; S.first = false; S.usage = { '신한카드': { m: S.month, last: 'no', spent: 0, got: 0 } };
  S.records = cleanRecords([{ id: 'r1', d: T, card: '삼성카드', s: 'coupang', name: '기저귀 대용량 특가 아주 긴 상품 이름 테스트', pay: 1289000, got: 30000 }, { id: 'r2', d: T, card: '신한카드', s: '11st', name: '', pay: 214000, got: 10000, cnt: false }]);
  S.own = cleanOwn([{ id: 'utest1', name: '다이슨 헤어드라이어 슈퍼소닉 뉴럴 특별 한정판', offers: [{ s: 'coupang', base: 489000, at: '2026-12-01' }, { s: 'ssg', base: 499000, coupon: 20000, ship: 3000, at: '2026-12-01' }], log: [{ d: '2026-11-20', v: 492000 }, { d: '2026-12-01', v: 478000 }] }]); S.targets.utest1 = 480000; S.hidden = []; S.cart = ['utest1', '1', '3']; })()`;
const RD = { n: '내 생활비 카드 이름이 길어요', isNew: true, custom: true, name: '새 카드', color: 2, req: 300000, mcap: 0, r: [{ store: 'all', type: 'bill', unit: '%', val: '1.5', cap: 10000, min: 0 }, { store: 'coupang', type: 'instant', unit: '원', val: '5,000', cap: 0, min: 50000 }] };
const C0 = { s: 'coupang', base: 0, coupon: 0, ship: 0, name: '', pid: null, url: '', more: false, pick: null, link: false, shot: null, edit: false, said: false };
// 결제창 캡처: 읽는 중 / 확실·카드 할인 있음(입력 칸 접힘) / 확인 필요·쇼핑몰 모름·후보 여럿 / 오류
const IMG = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="110"><rect width="900" height="110" fill="#fff"/><text x="30" y="72" font-size="44">총 결제금액</text><text x="640" y="72" font-size="44">1,194,000원</text></svg>');
const SHOT1 = { img: IMG, res: { store: 'lotteon', total: 1194000, base: 1299000, coupon: 60000, ship: 5000, cardOff: 50000, sure: true, page: false, cands: [{ v: 1299000, label: '상품 금액' }] } };
const SHOT2 = { img: IMG, res: { store: null, total: 1194000, base: 1194000, coupon: 0, ship: 0, cardOff: 0, sure: false, page: true, cands: [{ v: 1299000, label: '상품 금액' }, { v: 98900, label: '' }, { v: 12900, label: '항목을 더한 값' }] } };
const MANY = Array.from({ length: 12 }, (_, i) => ({ id: 'm' + i, d: '2026-12-01', card: '삼성카드', s: 'coupang', name: '', pay: 1000, got: 10, cnt: true }));
const SCREENS = [['home'], ['home', { records: MANY, bk: { at: '2026-01-02', sig: 'x', later: '' } }], ['settings', { records: MANY, bk: { at: '', sig: '', later: '' }, fb: '관심상품 글자가 너무 작아요. 아주긴단어를띄어쓰지않고계속이어서적으면어떻게되는지도봐요' }], ['calc', { c: { ...C0, shot: { busy: true, msg: '글자 읽기 도구를 준비해요', pct: 34, first: true } } }], ['calc', { c: { ...C0, s: 'lotteon', base: 1299000, coupon: 60000, ship: 5000, shot: SHOT1 } }], ['calc', { c: { ...C0, base: 1194000, shot: SHOT2 } }], ['calc', { c: { ...C0, shot: { err: '글자 읽기 도구를 받지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.' } } }], ['calc', { c: C0 }], ['calc', { c: { ...C0, base: 1289000, coupon: 10000, ship: 3000, name: '아주 긴 상품 이름을 넣어 본 경우', more: true } }], ['calc', { c: { ...C0, s: 'etc', base: 89000, link: true } }], ['calc', { c: { ...C0, base: 1289000, name: '홈에서 물어본 아주 긴 상품 이름', said: true } }], ['product', { pid: '1', open: '11st' }], ['product', { pid: 'utest1', open: 'ssg' }], ['product', { pid: '6' }], ['results', { hits: [], notFound: '냉장고' }], ['results', { hits: ['3', '4', 'utest1'], q: '청' }], ['goal', { pid: '3' }], ['goal', { pid: 'utest1' }], ['wish', { wishFilter: 'all' }], ['cart'], ['cards', { cardTab: 'cards' }], ['cards', { cardTab: 'records' }], ['cards', { cardTab: 'records', recOpen: 'r1' }], ['calc', { c: { ...C0, s: 'coupang', base: 189000, said: true }, detail: true }], ['goal', { pid: 'utest1', draft: 455000 }], ['pick'], ['cardinfo', { cinfo: '삼성카드', uDraft: null }], ['rules', { rd: RD, rerr: '카드 이름을 넣어 주세요.' }], ['settings', { backup: 'CPK1.' + 'eyJtaW5lIjpbXX0'.repeat(10), backupIn: true }], ['settings', { asking: true }], ['quick', { qk: { n: '하나카드', s: ['coupang', 'ssg'], rate: '5', type: 'bill', err: '몇 % 할인되는지 골라 주세요.' }, mine: ['하나카드', 'IBK기업은행카드'] }],
  ['home', { first: true, own: [], records: [] }], ['home', { start: true, mine: ['하나카드', 'IBK기업은행카드'] }], ['home', { start: true }], ['product', { pid: 'utest1', pdet: true, ropt: true }], ['cart', { cart: ['utest1', '1', '3', '4', '6'] }], ['cart', { cart: ['1'] }], ['cardinfo', { cinfo: '내 생활비 카드 이름이 길어요', uDraft: null, uedit: true }], ['cardinfo', { cinfo: '하나카드', uDraft: null }],
  ['rules', { rd: RD, ropen: 1 }], ['rules', { rd: RD, ropen: -1 }], ['settings', { sopen: 'faq' }], ['settings', { sopen: 'fb' }], ['settings', { sopen: 'info' }]];
async function show(page, sc, extra) {
  await page.evaluate(([sc, extra, seed]) => { (0, eval)(seed); const A = window.__app; Object.assign(A.S, { backup: '', backupIn: false, asking: false, link: null, fromStore: null, open: null, draft: 0, hover: null, rerr: '', bk: { at: '', sig: '', later: '' }, fb: '', detail: false, recOpen: '', start: false, pdet: false, ropt: false, uedit: false, ropen: 0, sopen: '', nf: { s: 'coupang', base: 0 } }, structuredClone(extra || {})); A.S.screen = sc; A.render(); }, [sc, extra, SEED]);
}
module.exports = { fonts, BEN, chromium, URL, open, SCREENS, show, SEED };
