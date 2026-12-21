// 공통: 페이지 열기(외부 요청 차단), 오류 수집
const { chromium } = require('playwright');
const URL = 'http://127.0.0.1:8765/index.html';
async function open(b, { width = 390, height = 844, theme = 'light', size = 'normal', init = '', colorScheme } = {}) {
  const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: 1, colorScheme });
  await ctx.addInitScript(([t, s, extra]) => { try { localStorage.setItem('card-price-app-v1:settings', JSON.stringify({ theme: t, size: s })); } catch (e) {} if (extra) (0, eval)(extra); }, [theme, size, init]);
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push('console: ' + m.text()); });
  await page.route('**/*', (r) => (r.request().url().startsWith('http://127.0.0.1') ? r.continue() : r.abort()));
  await page.goto(URL); await page.waitForTimeout(120);
  return { ctx, page, errs };
}
const SCREENS = [['home'], ['product', { pid: 1, open: '11st' }], ['product', { pid: 6 }], ['notfound', { notFound: '냉장고', link: null }], ['notfound', { notFound: 'x', link: { store: 'naver', host: 'smartstore.naver.com' } }], ['goal', { pid: 3 }], ['wish'], ['alerts', { alertTab: 'inbox' }], ['alerts', { alertTab: 'rules' }], ['cards'], ['settings', { backup: 'CPK1.' + 'eyJtaW5lIjpbXX0'.repeat(10), backupIn: true }], ['settings', { asking: true }], ['cardinfo', { cinfo: '삼성카드', uDraft: { last: 'unknown', spent: 210000, got: 5000 } }]];
async function show(page, sc, extra) {
  await page.evaluate(([sc, extra]) => { const A = window.__app; Object.assign(A.S, { backup: '', backupIn: false, asking: false, link: null }, extra || {}); A.S.screen = sc; A.render(); }, [sc, extra]);
}
module.exports = { chromium, URL, open, SCREENS, show };
