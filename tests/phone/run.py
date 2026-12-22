"""가상 안드로이드 폰에서 앱을 눌러 보는 검사. 사용: python3 run.py <apk>
화면 글자는 uiautomator로 읽고, 단계마다 화면 사진을 phone-out/에 남긴다."""
import glob, os, re, subprocess, sys, time, xml.etree.ElementTree as ET

PKG = 'io.github.allback100.cardprice'
OUT = 'phone-out'; os.makedirs(OUT, exist_ok=True)
HERE = os.path.dirname(os.path.abspath(__file__)); SHOTS = os.path.join(HERE, '..', 'shots')
results, seq = [], [0]

def adb(*a, check=False, timeout=60):
    r = subprocess.run(['adb', *a], capture_output=True, timeout=timeout)
    if check and r.returncode: raise RuntimeError(r.stderr.decode()[:400])
    return r.stdout.decode('utf-8', 'replace') + r.stderr.decode('utf-8', 'replace')
def sh(cmd, **k): return adb('shell', cmd, **k)

def snap(name):
    seq[0] += 1; p = f'{OUT}/{seq[0]:02d}_{name}.png'
    with open(p, 'wb') as f: f.write(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True, timeout=60).stdout)

def alive():
    if 'device' in adb('get-state'): return
    print('❌ 가상 폰이 꺼졌어요'); open(f'{OUT}/result.txt', 'w').write('가상 폰이 도중에 꺼짐\n' + '\n'.join(('성공 ' if o else '실패 ') + n for n, o, _ in results)); sys.exit(2)

def nodes():
    alive()
    for _ in range(4):
        out = sh('uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; cat /sdcard/ui.xml')
        i = out.find('<?xml')
        if i >= 0:
            try: return [n.attrib for n in ET.fromstring(out[i:out.rfind('>') + 1]).iter('node')]
            except ET.ParseError: pass
        time.sleep(1)
    return []
def label(n): return ((n.get('text') or '') + ' ' + (n.get('content-desc') or '')).strip()
def find(pat, ns=None):
    for n in ns if ns is not None else nodes():
        if re.search(pat, label(n)): return n
    return None
def wait(pat, sec=60):
    end = time.time() + sec
    while time.time() < end:
        n = find(pat)
        if n: return n
        time.sleep(1.5)
    return None
def tap(n):
    a = list(map(int, re.findall(r'\d+', n['bounds']))); sh(f'input tap {(a[0] + a[2]) // 2} {(a[1] + a[3]) // 2}'); time.sleep(1.2)
def step(name, ok, note=''):
    results.append((name, bool(ok), note)); print(('✅' if ok else '❌'), name, note, flush=True); snap(('ok_' if ok else 'fail_') + re.sub(r'\W+', '_', name))
def texts(): return ' | '.join(label(n) for n in nodes() if label(n))[:900]

def start(): sh(f'am start -W -n {PKG}/.MainActivity')
def share_image(i): return sh(f'am start -W -a android.intent.action.SEND -t image/png --eu android.intent.extra.STREAM content://media/external/images/media/{i} --grant-read-uri-permission -n {PKG}/.MainActivity')

def main(apk):
    sh('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global animator_duration_scale 0; svc power stayon true')
    sh('input keyevent 82')
    # 0) 예전 APK 위에 덮어 설치: 서명이 같고 저장한 정보가 남는지
    old = 'old/card-price-app.apk'
    if os.path.exists(old):
        sign = sorted(glob.glob(os.environ.get('ANDROID_HOME', '') + '/build-tools/*/apksigner'))[-1]
        cert = lambda p: re.findall(r'certificate SHA-256 digest: (\w+)', subprocess.run([sign, 'verify', '--print-certs', p], capture_output=True, text=True).stdout)[:1]
        a, b = cert(old), cert(apk); step('예전 APK와 서명이 같음', a and a == b, f'{a} / {b}')
        r = adb('install', old, timeout=240).strip().splitlines()[-1]; print('예전 앱 설치:', r)
        if 'Success' in r:
            # 예전 앱은 실제 폰용(arm64)이라 가상 폰에서는 켜지 않고 설치만 해요
            was = sh(f'dumpsys package {PKG} | grep -E "versionName|firstInstallTime"'); r = adb('install', '-r', apk, timeout=240).strip().splitlines()[-1]; now = sh(f'dumpsys package {PKG} | grep -E "versionName|firstInstallTime"')
            f = lambda x: re.findall(r'firstInstallTime=(.*)', x)[:1]; step('예전 앱 위에 덮어 설치', 'Success' in r and f(was) == f(now), re.sub(r'\s+', ' ', was + ' → ' + now)[:200])
    print(adb('install', '-r', apk, timeout=240).strip())
    print('WebView:', sh('dumpsys webviewupdate | grep -i "current webview package"').strip())
    adb('logcat', '-c')

    start(); ok = wait(r'어떤 카드로', 90); step('앱이 켜지고 홈이 보임', ok, '' if ok else texts())
    ver = sh(f'dumpsys package {PKG} | grep versionName').strip(); print(ver)

    # 캡처 넣어 두기
    sh('mkdir -p /sdcard/Pictures'); ids = {}
    for f in sorted(os.listdir(SHOTS)):
        if f.endswith('.png'): adb('push', os.path.join(SHOTS, f), '/sdcard/Pictures/' + f); sh(f'content call --uri content://media --method scan_file --arg /storage/emulated/0/Pictures/{f}')
    for m in re.finditer(r'_id=(\d+), _display_name=(\S+)', sh('content query --uri content://media/external/images/media --projection _id:_display_name')): ids[m.group(2)] = m.group(1)
    print('사진', ids)
    import json; truth = {t['file']: t for t in json.load(open(os.path.join(SHOTS, 'truth.json'), encoding='utf-8'))}
    pngs = [f for f in sorted(ids) if f in truth and truth[f].get('total')]
    won = lambda f: f"{truth[f]['total']:,}원을 읽었어요"

    # 1) 켜져 있을 때 공유
    a = pngs[0]; print(share_image(ids[a]).strip()[:300]); ok = wait(re.escape(won(a)), 120); step('켜진 앱으로 캡처 공유', ok, won(a) if ok else texts())
    # 2) 꺼져 있을 때 공유
    b = pngs[1]; sh(f'am force-stop {PKG}'); time.sleep(1); share_image(ids[b]); ok = wait(re.escape(won(b)), 120); step('꺼진 앱으로 캡처 공유', ok, won(b) if ok else texts())
    left = sh(f'run-as {PKG} ls cache 2>&1').strip(); print('임시 폴더:', left[:200])
    # 3) 글 공유
    sh(f"am start -W -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT '쿠팡 89,000' -n {PKG}/.MainActivity"); ok = wait(r'가장 이득인 카드', 40); step('글 공유 (쿠팡 89,000)', ok, '' if ok else texts())
    # 4) 앱 안에서 사진 고르기
    sh(f'am force-stop {PKG}'); start(); wait(r'어떤 카드로', 60); n = wait(r'결제창 캡처로 계산하기', 20)
    if n:
        tap(n); time.sleep(3); snap('사진고르기'); ns = nodes(); print('고르는 화면:', ' | '.join(label(x) for x in ns if label(x))[:500])
        pick = next((x for x in ns if re.search(r'(Photo taken|사진|\.png|IMG)', label(x)) and x.get('clickable') == 'true'), None) or next((x for x in ns if re.search(r'\.png', label(x))), None)
        if pick: tap(pick); time.sleep(1.5); d = find(r'^(Add|Done|Select|완료|추가|Open|선택)'); d and tap(d)
        ok = wait(r'원을 읽었어요', 90); step('앱 안에서 사진 고르기', ok, '' if ok else texts())
    else: step('앱 안에서 사진 고르기', False, '단추를 못 찾음: ' + texts())
    # 5) 뒤로가기: 첫 화면까지 가고, 한 번 더 누르면 앱이 닫힘
    for _ in range(4): sh('input keyevent 4'); time.sleep(.8)
    step('뒤로가기로 앱 닫힘', PKG not in sh('dumpsys activity activities | grep -E "ResumedActivity|topResumed"'))
    # 6) 월말 알림: 켜기 → 권한 허용 → 날짜를 옮겨 실제로 울리는지
    start(); wait(r'어떤 카드로', 60); g = wait(r'^설정$', 20)
    if g:
        tap(g); time.sleep(1.5)
        for _ in range(6):
            sw = find(r'월말 실적 알림')
            if sw: break
            sh('input swipe 540 1700 540 900 300'); time.sleep(1)
        ns = nodes(); sws = [x for x in ns if re.search(r'월말 실적 알림', label(x))]; sw = next((x for x in sws if x.get('checkable') == 'true' or 'Switch' in x.get('class', '') or 'Toggle' in x.get('class', '')), sws[-1] if sws else None)
        if sw: tap(sw); time.sleep(2); snap('알림권한'); al = find(r'^(Allow|허용)$'); al and tap(al); time.sleep(2)
        al = sh(f'dumpsys alarm | grep -A3 {PKG} | head -40'); planned = PKG in al; step('월말 알림 예약됨', planned, re.sub(r'\s+', ' ', al)[:200] if planned else texts())
        adb('root'); time.sleep(3); adb('wait-for-device'); y, m = int(sh('date +%Y')), int(sh('date +%m')); import calendar; last = calendar.monthrange(y, m)[1]
        sh('settings put global auto_time 0'); sh(f'date {m:02d}{last - 5:02d}1020{y}.00'); print('시계:', sh('date').strip()); hit = ''
        for _ in range(60):
            hit = sh(f'dumpsys notification --noredact | grep -E "NotificationRecord.*{PKG}|android.title=|android.text=" | head -8')
            if PKG in hit: break
            time.sleep(3)
        sh('cmd statusbar expand-notifications'); time.sleep(2); step('월말 알림이 실제로 뜸', PKG in hit, re.sub(r'\s+', ' ', hit)[:260] or sh('date').strip()); sh('cmd statusbar collapse')
    else: step('월말 알림 예약됨', False, '설정 단추를 못 찾음: ' + texts())
    log = adb('logcat', '-d', '-v', 'brief'); open(f'{OUT}/logcat.txt', 'w').write(log)
    crash = [l for l in log.splitlines() if re.search(r'FATAL EXCEPTION|ANR in ' + PKG + r'|E/ReactNativeJS', l)]; step('멈춤·오류 기록 없음', not crash, ' / '.join(crash[:3]))
    bad = [r for r in results if not r[1]]; open(f'{OUT}/result.txt', 'w').write('\n'.join(('성공 ' if o else '실패 ') + n + ' ' + t for n, o, t in results) + '\n' + ver)
    print(f'\n{len(results) - len(bad)}/{len(results)} 성공'); sys.exit(1 if bad else 0)

main(sys.argv[1])
