"""앱을 켤 때 어느 단계에서 시간이 걸리는지 재는 진단. 사용: python3 start.py <apk>
폰 시계 기준으로: 누름 → 앱 코드 시작 → 첫 화면(파란 바탕의 카드) → 웹 요청 → 웹 받음 → 웹 첫 그림 → 덮개 걷힘"""
import json, os, re, sys, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from run import *

def main(apk):
    sh('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global animator_duration_scale 0; svc power stayon true; settings put global hide_error_dialogs 1; cmd uimode night yes'); time.sleep(2); sh('cmd uimode night no; input keyevent 82'); time.sleep(20)
    print(adb('install', '-r', apk, timeout=240).strip()); now = lambda: int(re.findall(r'\d{13}', sh('date +%s%N'))[0]); rows = []
    for k in range(5):
        sh(f'am force-stop {PKG}'); time.sleep(5); adb('logcat', '-c'); t0 = now(); sh(f'am start -n {PKG}/.MainActivity'); gone = None
        # 화면을 자주 찍으면 가상 폰이 느려져서 0.7초에 한 번만 봐요. 덮개가 걷히면 화면에 여러 색이 나와요
        while now() - t0 < 30000:
            a = now(); c, share, _ = look(frame())
            if c == '#EDF4FE' and share < .8: gone = a - t0; break
            time.sleep(.7)
        time.sleep(2); w = json.loads(js("(() => { const n = performance.getEntriesByType('navigation')[0], p = performance.getEntriesByType('paint'), f = (x) => Math.round(performance.timeOrigin + x); return JSON.stringify({ 요청: f(0), 받기시작: f(n.responseStart), 받음: f(n.responseEnd), 해석끝: f(n.domInteractive), 첫그림: p.length ? f(p[p.length - 1].startTime) : 0, 크기: n.transferSize, sw: !!navigator.serviceWorker.controller }); })()"))
        log = adb('logcat', '-d', '-v', 'epoch'); at = lambda pat: next((round(float(m.group(1)) * 1000) - t0 for m in re.finditer(r'^\s*(\d+\.\d+)\s.*' + pat, log, re.M)), None)
        r = {'코드시작': at(r'ReactNativeJS.*Running "main"'), '첫화면': at(r'Displayed ' + re.escape(PKG)), **{x: (y - t0 if isinstance(y, int) and not isinstance(y, bool) and y > 1e12 else y) for x, y in w.items()}, '덮개걷힘(±0.7초)': gone}; rows.append(r); print(k + 1, r, flush=True); open(f'{OUT}/result.txt', 'a').write(json.dumps(r, ensure_ascii=False) + '\n')
    snap('마지막'); open(f'{OUT}/logcat.txt', 'w').write(adb('logcat', '-d', '-v', 'time'))

try: main(sys.argv[1])
except Exception: t = traceback.format_exc(); print(t); open(f'{OUT}/result.txt', 'a').write(t); sys.exit(1)
