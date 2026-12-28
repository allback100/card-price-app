// 업데이트 시험: 예전 버전에서 저장한 정보가 새 버전에도 그대로 남는지, 예전 버전으로 되돌려도 열리는지
// 사용: node tests/t13_upgrade.js [예전 버전의 커밋, 기본 origin/main]
const { execFileSync } = require('child_process'), { chromium, BEN } = require('./lib');
const ref = process.argv[2] || 'origin/main', old = execFileSync('git', ['show', ref + ':index.html'], { cwd: __dirname + '/..', maxBuffer: 1e8 }).toString();
const ver = (h) => (h.match(/const VERSION = '([^']+)'/) || [])[1];
(async () => {
  const b = await chromium.launch(); let ok = 0, bad = 0, on = false; const t = (n, c, x = '') => { c ? ok++ : bad++; if (!c) console.log('  ✗', n, x); };
  // 저장해 둔 화면(서비스워커)이 끼어들면 예전 버전 대신 새 버전이 열려요. 그래서 막아 둬요
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); await p.route(/fonts\.g/, (r) => r.abort());
  await p.route('**/index.html', (r) => (on ? r.fulfill({ contentType: 'text/html; charset=utf-8', body: old }) : r.continue()));
  const load = async (o) => { on = o; await p.goto('about:blank'); await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForTimeout(200); }, dump = () => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('card-price-app-v1:')).sort().map((k) => [k, localStorage.getItem(k)])));
  await load(true); const v0 = await p.evaluate(() => VERSION); t('예전 버전이 열림', v0 === ver(old), v0);
  const code = await p.evaluate((ben) => { const s = window.__app.S, T = ymd(); s.ben = cleanBenefits({ ...(0, eval)('(' + ben + ')'), '내 카드😀': { color: 3, req: 300000, mcap: 10000, r: [{ store: 'all', type: 'point', rate: 1.5 }] } }); buildCards(s.ben); save.ben(); setMine(['삼성카드', '신한카드', '내 카드😀']);
    s.usage = { '신한카드': { m: s.month, last: 'no', spent: 12345, got: 678 } }; save.usage(); s.records = cleanRecords(Array.from({ length: 30 }, (_, i) => ({ id: 'r' + i, d: T, card: '삼성카드', s: 'coupang', name: '물건 ' + i, pay: 1000 + i, got: i }))); save.records();
    s.own = cleanOwn([{ id: 'utest1', name: '드라이어', offers: [{ s: 'coupang', base: 489000, at: T, url: 'https://www.coupang.com/vp/1' }], log: [{ d: T, v: 489000 }] }]); save.own(); s.targets.utest1 = 480000; s.hidden = ['2']; save.alerts(); setSetting({ theme: 'dark', size: 'large', perf: false }); return makeBackup(); }, BEN);
  const view = () => p.evaluate(() => { const s = window.__app.S, { bk, ...set } = s.settings; return JSON.stringify([s.mine, s.ben, s.usage, s.records, s.own, s.targets, s.hidden, set]); });
  const a = await view(), d0 = await dump();
  await load(false); const v1 = await p.evaluate(() => VERSION); t('새 버전이 열림', v1 !== undefined); t('카드·혜택·실적·기록·상품·목표가·설정이 그대로', await view() === a);
  t('열기만 해서는 저장된 값이 안 바뀜', JSON.stringify(await dump()) === JSON.stringify(d0));
  t('어둡게·크게도 그대로', await p.evaluate(() => document.documentElement.dataset.theme === 'dark' && document.documentElement.dataset.size === 'large'));
  await p.evaluate(() => { document.querySelector('[data-act="tab"][data-arg="cards"]').click(); }); t('화면도 열림', /삼성카드/.test(await p.locator('#app').innerText()));
  await p.evaluate(() => { localStorage.clear(); }); await load(false); t('예전 버전의 백업 코드로 전부 복구', await p.evaluate((c) => applyBackup(c), code) && await view() === a);
  const code1 = await p.evaluate(() => makeBackup());
  await load(true); t('문제가 생겨 예전 버전으로 되돌려도 그대로', await view() === a); t('새 버전의 백업 코드를 예전 버전도 읽음', await p.evaluate((c) => { localStorage.clear(); return applyBackup(c); }, code1) && await view() === a);
  console.log(`업데이트 시험 ${v0} → ${v1} → ${v0}: ${ok}/${ok + bad} 통과 · 오류:`, errs); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
