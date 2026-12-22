"""앱 안에서 사진을 고를 때만 자세히 보는 진단. 사용: python3 pick.py <apk>"""
import json, os, re, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from run import *

def js(code, sec=60): return subprocess.run(['node', os.path.join(HERE, 'cdp.js'), code], capture_output=True, text=True, timeout=sec).stdout.strip()
LOOK = """(async () => { const f = (window.__d || {}).files && window.__d.files[0]; if (!f) return '파일 없음'; const o = { name: f.name, size: f.size, type: f.type, lm: f.lastModified }, say = (e) => String(e && e.name) + ': ' + String(e && e.message);
  try { const b = await f.arrayBuffer(); o.arrayBuffer = b.byteLength; o.head = [...new Uint8Array(b.slice(0, 8))].join(); } catch (e) { o.arrayBufferErr = say(e); }
  try { const b = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.length); r.onerror = () => no(r.error); r.readAsDataURL(f); }); o.fileReader = b; } catch (e) { o.fileReaderErr = say(e); }
  try { const r = await fetch(URL.createObjectURL(f)); o.blobFetch = (await r.blob()).size; } catch (e) { o.blobFetchErr = say(e); }
  try { const m = await createImageBitmap(f); o.bitmap = m.width + 'x' + m.height; } catch (e) { o.bitmapErr = say(e); }
  try { const im = new Image(); im.src = URL.createObjectURL(f); await im.decode(); o.img = im.naturalWidth; } catch (e) { o.imgErr = say(e); }
  return JSON.stringify(o); })()"""

def choose(which, nth):
    print(js("(() => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; document.body.appendChild(i); window.__d = i; i.click(); return '고르기 창 열기'; })()"))
    md = wait(which, 15); md and tap(md); time.sleep(4); snap('고르기'); ns = nodes(); print('  화면:', ' | '.join(label(x) for x in ns if label(x))[:300])
    ps = [x for x in ns if re.search(r'Photo taken|\.png', label(x))]; print('  사진 수', len(ps))
    if ps: tap(ps[min(nth, len(ps) - 1)]); time.sleep(2); d = find(r'^(Add|Done|Select|완료|추가|Open|선택)'); d and tap(d); time.sleep(2)
    print('  결과', nth, js(LOOK)); snap('고른_뒤')

apk = sys.argv[1]
sh('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global animator_duration_scale 0; svc power stayon true; settings put global hide_error_dialogs 1; cmd uimode night yes'); time.sleep(2); sh('cmd uimode night no; input keyevent 82'); time.sleep(15)
print(adb('install', '-r', apk, timeout=240).strip()); print('WebView:', sh('dumpsys webviewupdate | grep -i "current webview package"').strip()); adb('logcat', '-c')
for f in ('naver.png', 'ssg.png'): adb('push', os.path.join(SHOTS, f), '/sdcard/Pictures/' + f); sh(f'content call --uri content://media --method scan_file --arg /storage/emulated/0/Pictures/{f}')
start(); print('홈', bool(wait(r'어떤 카드로', 90))); print('기기', js('navigator.userAgent')); time.sleep(3)
choose(r'^(Media|미디어)$', 0); choose(r'^(Media|미디어)$', 1)
# 앱의 단추로도 한 번
n = wait(r'결제창 캡처로 계산하기', 20); n and tap(n); md = wait(r'^(Media|미디어)$', 15); md and tap(md); time.sleep(4); ns = nodes(); ps = [x for x in ns if re.search(r'Photo taken|\.png', label(x))]; ps and tap(ps[0]); time.sleep(12); snap('앱_단추로'); print('앱 결과', js("JSON.stringify((() => { const s = window.__app.S.c.shot || {}; return { err: s.err, total: s.res && s.res.total, busy: s.busy }; })())"))
open(f'{OUT}/logcat.txt', 'w').write(adb('logcat', '-d', '-v', 'brief'))
