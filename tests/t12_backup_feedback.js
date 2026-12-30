// 백업 알림과 의견 보내기
const { chromium, open } = require('./lib');
(async () => {
  const b = await chromium.launch(); let ok = 0, bad = 0; const t = (n, c, x = '') => { c ? ok++ : bad++; if (!c) console.log('  ✗', n, x); };
  const { ctx, page: p, errs } = await open(b); await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:8765' });
  const T = () => p.locator('#app').innerText(), toast = () => p.locator('#toast').innerText(), act = (a) => p.locator('#app [data-act="' + a + '"]'), S = (f, a) => p.evaluate(f, a);
  const home = () => S(() => { window.__app.S.stack = []; window.__app.S.screen = 'home'; window.__app.render(); });
  const fill = (n) => S((n) => { const s = window.__app.S; setMine(['삼성카드']); s.records = cleanRecords(Array.from({ length: n }, (_, i) => ({ id: 'r' + i, d: ymd(), card: '삼성카드', s: 'coupang', pay: 1000 * (i + 1), got: 10 }))); save.records(); }, n);
  // 언제 알려주나
  await home(); t('처음에는 백업 알림 없음', await act('gobackup').count() === 0);
  await S(() => { window.__app.S.ben = cleanBenefits({ '삼성카드': { r: [] } }); buildCards(window.__app.S.ben); save.ben(); });
  await fill(3); await home(); t('4개까지는 조용함', await act('gobackup').count() === 0);
  await fill(4); await home(); t('5개부터 알려줌', await act('gobackup').count() === 1 && /아직 백업하지 않았어요/.test(await T()) && /5개가 사라져요/.test(await act('gobackup').getAttribute('aria-label')));
  t('다른 알림이 많아도 홈에 보임', await S(() => { const s = window.__app.S, o = [s.own, s.targets]; s.own = cleanOwn([1, 2, 3, 4].map((i) => ({ id: 'uz' + i, name: '상품' + i, offers: [{ s: 'coupang', base: 1000 }] }))); s.targets = { ...s.targets, uz1: 9999, uz2: 9999, uz3: 9999, uz4: 9999 }; window.__app.render(); const r = !!document.querySelector('.task[data-act=gobackup]') && document.querySelectorAll('.task').length === 3; [s.own, s.targets] = o; window.__app.render(); return r; }));
  await act('gobackup').click(); await p.waitForTimeout(150); t('누르면 백업 칸이 바로 보임', await S(() => { const r = document.getElementById('backup').getBoundingClientRect(); return window.__app.S.screen === 'settings' && r.top > -5 && r.top < innerHeight / 2; }));
  // 만들기만 하면 백업이 아님, 복사해야 백업
  await act('bkmake').click(); t('코드를 만들기만 하면 아직', await S(() => !window.__app.S.bk.at)); const code = await p.inputValue('#bkout');
  await act('bkcopy').click(); await p.waitForTimeout(150); t('복사하면 백업으로 기록', await S(() => window.__app.S.bk.at === ymd() && JSON.parse(localStorage.getItem(K.bk)).at === ymd()) && /붙여 넣어/.test(await toast()) && /바뀐 내용이 없어요/.test(await T()));
  t('복사된 글이 코드와 같음', await S(() => navigator.clipboard.readText()) === code && await p.inputValue('#bkout') === code);
  await home(); t('백업하면 홈 알림이 사라짐', await act('gobackup').count() === 0);
  await p.reload(); await p.waitForTimeout(150); t('다시 열어도 유지', await act('gobackup').count() === 0 && await S(() => !!window.__app.S.bk.at));
  const old = (days) => S((d) => { const x = new Date(); x.setDate(x.getDate() - d); window.__app.S.bk.at = ymd(x); }, days);
  await old(40); await home(); t('40일 지나도 바뀐 게 없으면 조용함', await act('gobackup').count() === 0);
  await fill(6); await old(29); await home(); t('바뀌어도 29일이면 조용함', await act('gobackup').count() === 0);
  await old(30); await home(); t('바뀌고 30일이면 알려줌', /백업한 지 30일 됐어요/.test(await T()));
  await act('gobackup').click(); await act('bklater').click(); await home(); t('30일 뒤에 다시: 바로 사라짐', await act('gobackup').count() === 0 && await S(() => JSON.parse(localStorage.getItem(K.bk)).later === ymd()));
  await S(() => { const x = new Date(); x.setDate(x.getDate() - 30); window.__app.S.bk.later = ymd(x); }); await home(); t('30일 뒤 다시 알려줌', await act('gobackup').count() === 1);
  await act('gobackup').click(); await act('bk').click(); await home(); t('설정에서 끄면 안 나옴', await act('gobackup').count() === 0); await p.reload(); await p.waitForTimeout(150); t('끈 설정이 저장됨', await S(() => window.__app.S.settings.bk === false));
  t('망가진 값에도 멀쩡함', await S(() => [null, 5, [], { at: 'x', sig: {}, later: 7 }, { at: '<b>' }].every((v) => { const c = cleanBk(v); return c.at === '' && c.later === ''; })));
  t('예전 백업 코드(백업 알림 설정이 없는)도 읽고, 알림은 켜짐', await S(() => applyBackup('CPK1.' + toB64(JSON.stringify({ mine: ['신한카드'], settings: { theme: 'light' } }))) && window.__app.S.settings.bk === true));
  // 의견 보내기
  await S(() => { window.__app.go('settings'); }); await p.locator('#app [data-act=sopen][data-arg=fb]').click(); await act('fbcopy').click(); t('빈 의견은 안 보냄', /먼저 적어/.test(await toast()) && await S(() => document.activeElement.id === 'fbtext'));
  await p.fill('#fbtext', '글자가 작아요 & 100%\n둘째 줄 <b>'); await act('set').first().click(); t('다시 그려도 쓴 글 유지', await p.inputValue('#fbtext') === '글자가 작아요 & 100%\n둘째 줄 <b>');
  const u = new URL(await S(() => fbUrl())); const body = u.searchParams.get('body');
  t('받는 사람·제목·내용', u.pathname === 'allback100@naver.com' && u.searchParams.get('subject') === '최저픽 의견' && body.startsWith('글자가 작아요 & 100%\r\n둘째 줄 <b>') && body.includes('최저픽 2.') && body.includes('(웹)'), body);
  t('카드·기록은 안 들어감', !/신한|삼성|CPK1|\d,\d{3}/.test(body), body);
  await act('fbcopy').click(); await p.waitForTimeout(100); t('글 복사', (await S(() => navigator.clipboard.readText())).startsWith('글자가 작아요 & 100%'));
  await act('fbmail').click(); await p.waitForTimeout(150); t('메일 단추를 눌러도 앱 화면은 그대로', await S(() => window.__app.S.screen === 'settings') && /안 열리면/.test(await toast()));
  await S(() => { window.ReactNativeWebView = { postMessage() {} }; window.__CPA_NATIVE = { remind: true, code: 7 }; window.__app.render(); }); t('예전 폰 앱(7)에서는 메일 단추 대신 복사만', await act('fbmail').count() === 0 && await act('fbcopy').count() === 1 && /allback100@naver\.com/.test(await T()));
  await S(() => { window.__CPA_NATIVE = { remind: true, mail: true, code: 9 }; window.__app.render(); }); t('새 폰 앱(9)에서는 메일 단추', await act('fbmail').count() === 1 && /폰 앱 9/.test(await S(() => fbText())));
  await S(() => window.__mailFail()); t('메일 앱이 없을 때 안내', /복사/.test(await toast()));
  await act('askreset').click(); await act('doreset').click(); t('모두 지우면 백업 날짜도 지움', await S(() => !localStorage.getItem(K.bk) && !window.__app.S.bk.at && window.__app.S.fb === ''));
  console.log(`백업 알림·의견 보내기 ${ok}/${ok + bad} 통과 · 오류:`, errs); await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
