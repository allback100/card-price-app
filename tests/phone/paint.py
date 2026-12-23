"""웹 화면을 처음 그리는 시간을 효과별로 비교하는 진단. 사용: python3 paint.py <apk>(안 씀)
가상 폰의 크롬으로 예전 화면, 지금 화면, 효과를 하나씩 뺀 화면을 번갈아 처음부터 열어요."""
import http.server, json, os, re, sys, threading, time, traceback, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from run import *
SHELL = 'com.android.chrome'; W = 'paint'; os.makedirs(W, exist_ok=True)

def pages():
    now = open(os.path.join(HERE, '..', '..', 'index.html'), encoding='utf-8').read(); add = lambda css: now.replace('</head>', f'<style>{css}</style></head>', 1); font = lambda s: re.sub(r'<link href="https://fonts\.googleapis[^>]*>', '', s)
    P = {'지금': now, '예전(0.8.0)': urllib.request.urlopen('https://raw.githubusercontent.com/allback100/card-price-app/75c1edf/index.html').read().decode(), '카드 그림자 뺌': add('.mcard{filter:none!important}'), '카드 색 입히기 뺌': add('.mcard::before{background-image:linear-gradient(115deg,var(--c1),var(--c0))!important;background-blend-mode:normal!important;-webkit-mask:none!important;mask:none!important}'), '그림 모두 뺌': add('.pic,.mcard{display:none!important}'), '흐림(탭 막대) 뺌': add('*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}'), '웹 글꼴 뺌': font(now)}
    for i, k in enumerate(P): open(f'{W}/p{i}.html', 'w', encoding='utf-8').write(P[k])
    return list(P)

def main():
    sh('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; svc power stayon true; settings put global hide_error_dialogs 1; cmd uimode night yes'); time.sleep(2); sh('cmd uimode night no; input keyevent 82'); time.sleep(20)
    if SHELL not in sh('pm list packages'): raise RuntimeError('크롬이 없음')
    sh("echo '_ --disable-fre --no-default-browser-check --no-first-run --disable-features=Translate' > /data/local/tmp/chrome-command-line; am set-debug-app --persistent com.android.chrome")
    names = pages(); H = type('H', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}); threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1', 8765), lambda *a: H(*a, directory=W)).serve_forever, daemon=True).start(); print(adb('reverse', 'tcp:8765', 'tcp:8765'))
    got = {n: [] for n in names}; os.environ['SOCK'] = 'chrome_devtools_remote'
    for k in range(4):
        for i, n in enumerate(names):
            sh(f'am force-stop {SHELL}'); time.sleep(1.5); adb('logcat', '-c'); sh(f'am start -n {SHELL}/com.google.android.apps.chrome.Main -a android.intent.action.VIEW -d http://127.0.0.1:8765/p{i}.html?{k}'); time.sleep(10); os.environ['MATCH'] = f'/p{i}.html.{k}$'
            r = js("(() => { const n = performance.getEntriesByType('navigation')[0], p = performance.getEntriesByType('paint').pop(); return JSON.stringify([Math.round(n.domInteractive), p ? Math.round(p.startTime) : 0, document.title]); })()", 20); skip = re.findall(r'Skipped (\d+) frames', adb('logcat', '-d')); print(k, n, r, skip, flush=True)
            try: d, p, _ = json.loads(r); p and got[n].append(p - d)
            except Exception: pass
            if not k and i < 2: snap('본문_' + str(i))
    for n in names: line = f"{n}: 해석이 끝난 뒤 첫 그림까지 {sorted(got[n])} ms"; print(line); open(f'{OUT}/result.txt', 'a').write(line + '\n')

try: main()
except Exception:
    t = traceback.format_exc(); print(t); open(f'{OUT}/result.txt', 'a').write(t); sys.exit(1)
