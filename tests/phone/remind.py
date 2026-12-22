"""월말 알림만 자세히 보는 진단. 사용: python3 remind.py <apk>"""
import calendar, json, os, re, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from run import *

def js(code, sec=60): return subprocess.run(['node', os.path.join(HERE, 'cdp.js'), code], capture_output=True, text=True, timeout=sec).stdout.strip()
def look(name):
    d = sh('dumpsys alarm'); print(f'--- {name} · 시계 {sh("date").strip()} · 켜진 지 {sh("cat /proc/uptime").split()[0]}초')
    for m in re.finditer(r'\n( *)(RTC\w*|ELAPSED\w*) #\d+: Alarm\{[^\n]*' + re.escape(PKG) + r'\}((?:\n\1 +[^\n]*)+)', d): print('  예약:', re.sub(r'\s+', ' ', m.group(0))[:700])
    for l in d.splitlines():
        if re.search(r'Next wakeup|next non-wake|nowRTC|Num time change|max wake|mPendingIdle|idle-until', l, re.I): print('   ', l.strip()[:200])
    n = sh(f'dumpsys notification --noredact | grep -E "NotificationRecord.*{PKG}"').strip(); print('  떠 있는 알림:', n[:160] or '없음'); print('  웹이 보낸 예약 요청:', js('JSON.stringify(window.__log || [])'))

apk = sys.argv[1]
sh('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global animator_duration_scale 0; svc power stayon true; settings put global hide_error_dialogs 1; cmd uimode night yes'); time.sleep(2); sh('cmd uimode night no; input keyevent 82'); time.sleep(20)
print(adb('install', '-r', apk, timeout=240).strip()); adb('root'); time.sleep(3); adb('wait-for-device'); adb('logcat', '-c')
start(); print('홈', bool(wait(r'어떤 카드로', 90))); time.sleep(2)
print(js("""(() => { window.__log = []; const f = window.ReactNativeWebView.postMessage.bind(window.ReactNativeWebView), t0 = performance.now(); window.ReactNativeWebView.postMessage = (m) => { try { const o = JSON.parse(m); if (o.type === 'remind') window.__log.push([Math.round(performance.now() - t0), new Date().toISOString(), o.ask, (o.list || []).map((x) => new Date(x.at).toISOString())]); } catch (e) {} return f(m); }; return '엿보기 준비'; })()"""))
js("window.__app.go('settings')"); time.sleep(1); js("document.querySelector('[data-act=remind]').click()"); al = wait(r'^(Allow|허용)$', 15); al and tap(al); time.sleep(3); look('예약 직후')
time.sleep(5); look('5초 뒤')
y, m = int(sh('date +%Y')), int(sh('date +%m')); last = calendar.monthrange(y, m)[1]; sh('settings put global auto_time 0'); sh(f'date {m:02d}{last - 5:02d}1000{y}.20'); time.sleep(2); look('시계 옮긴 직후')
for s in (15, 30, 60, 90): time.sleep(s); look(f'{s}초 더 뒤')
snap('알림'); open(f'{OUT}/logcat.txt', 'w').write(adb('logcat', '-d', '-v', 'time')); open(f'{OUT}/alarm.txt', 'w').write(sh('dumpsys alarm'))
