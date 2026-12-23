// 가상 폰의 앱 안 웹 화면에서 자바스크립트를 실행해 결과를 돌려줘요. node cdp.js '<식>'
// (가상 폰처럼 개발용 안드로이드에서만 되고, 실제 폰에 설치한 앱에서는 안 돼요)
const { execFileSync } = require('child_process'); const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8' });
(async () => {
  const E = process.env, pid = E.SOCK ? '' : adb('shell', 'pidof io.github.allback100.cardprice').trim().split(/\s+/)[0]; adb('forward', 'tcp:9333', 'localabstract:' + (E.SOCK || 'webview_devtools_remote_' + pid)); // SOCK, MATCH: 크롬 같은 다른 앱을 볼 때
  const list = await (await fetch('http://127.0.0.1:9333/json')).json(), page = list.find((x) => x.type === 'page' && new RegExp(E.MATCH || 'card-price-app').test(x.url)) || list[0]; if (!page) throw new Error('웹 화면을 못 찾음');
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('연결 실패')); });
  const out = await new Promise((ok) => { ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id === 1) ok(m); }; ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: process.argv[2], awaitPromise: true, returnByValue: true, userGesture: true } })); });
  const r = out.result || {}; console.log(r.exceptionDetails ? '오류: ' + (r.exceptionDetails.exception || {}).description : typeof r.result.value === 'string' ? r.result.value : JSON.stringify(r.result && r.result.value)); ws.close(); process.exit(0);
})().catch((e) => { console.log('오류: ' + e.message); process.exit(1); });
