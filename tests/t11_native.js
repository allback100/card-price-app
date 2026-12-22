// 폰 앱(app/App.js)의 알림 예약 규칙: 가짜 알림 도구를 넣고 schedule()만 떼어 내 검사
const fs = require('fs'), path = require('path'); const src = fs.readFileSync(path.join(__dirname, '../app/App.js'), 'utf8'), a = src.indexOf('async function schedule('), code = src.slice(a, src.indexOf('\n}\n', a) + 2);
let ok = 0, bad = 0; const t = (n, c, x = '') => { c ? ok++ : bad++; if (!c) console.log('  ✗', n, x); }, H = 3600000;
const phone = (have = [], granted = true, answer = true) => { const p = { list: have.map((at, i) => ({ identifier: 'old' + i, trigger: { type: 'date', value: at } })), asked: 0, n: 0 };
  p.api = { AndroidImportance: { DEFAULT: 3 }, SchedulableTriggerInputTypes: { DATE: 'date' }, getAllScheduledNotificationsAsync: async () => p.list.slice(), cancelScheduledNotificationAsync: async (id) => { p.list = p.list.filter((x) => x.identifier !== id); }, setNotificationChannelAsync: async () => {}, getPermissionsAsync: async () => ({ granted }), requestPermissionsAsync: async () => { p.asked++; return { granted: answer }; }, scheduleNotificationAsync: async (r) => { p.list.push({ identifier: 'new' + p.n++, trigger: { type: 'date', value: r.trigger.date }, content: r.content }); } };
  p.schedule = new Function('Notifications', 'CHANNEL', code + '; return schedule;')(p.api, 'perf'); return p; };
(async () => { const now = Date.now(), item = (d, title = '제목') => ({ at: now + d, title, body: '내용' }), ids = (p) => p.list.map((x) => x.identifier).join();
  let p = phone([now + 5 * H]); t('새로 예약하면 예전 예약은 지움', (await p.schedule([item(H), item(2 * H)], false)) === true && ids(p) === 'new0,new1', ids(p));
  p = phone([now - 10 * 60000, now + 5 * H]); await p.schedule([item(9 * H)], false); t('시각이 지났는데 아직 안 울린 알림은 남김', ids(p) === 'old0,new0', ids(p));
  p = phone([now - 2 * H]); await p.schedule([item(9 * H)], false); t('1시간 넘게 지난 알림은 지움', ids(p) === 'new0', ids(p));
  p = phone([now - 10 * 60000, now + H]); t('알림을 끄면 모두 지움', (await p.schedule([], true)) === true && !p.list.length, ids(p));
  p = phone([], false, false); t('권한을 거절하면 예약하지 않음', (await p.schedule([item(H)], true)) === false && !p.list.length && p.asked === 1);
  p = phone([], false, true); t('켤 때만 권한을 물어봄', (await p.schedule([item(H)], false)) === false && !p.asked);
  p = phone(); await p.schedule([item(-H), { at: 'x', title: 'a', body: 'b' }, null, { at: now + H }, ...[1, 2, 3, 4, 5, 6].map((k) => item(k * H, 'ㄱ'.repeat(200)))], false); t('이상한 값은 버리고 4개까지만', p.list.length === 4 && p.list.every((x) => x.content.title.length === 80), p.list.length);
  p = phone([now + H]); t('목록이 아니어도 멀쩡함', (await p.schedule('x', false)) === true && !p.list.length); console.log(`폰 앱 알림 규칙 ${ok}/${ok + bad} 통과`); process.exit(bad ? 1 : 0); })();
