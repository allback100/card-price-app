"""가상 안드로이드 폰에서 앱을 눌러 보는 검사. 사용: python3 run.py <apk>
화면 글자는 uiautomator로 읽고, 단계마다 화면 사진을 phone-out/에 남긴다."""
import collections, glob, json, os, re, struct, subprocess, sys, time, zlib, xml.etree.ElementTree as ET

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

# 앱을 켜는 순간을 빠르게 이어 찍기: 그림 파일로 바꾸지 않은 화면 원본을 읽어요
def frame():
    b = subprocess.run(['adb', 'exec-out', 'screencap'], capture_output=True, timeout=30).stdout; w, h = struct.unpack('<II', b[:8]); return w, h, b[len(b) - w * h * 4:]
def look(f):  # 위아래 막대를 뺀 화면에서 가장 많은 색과 그 비율, 하얀 점(카드)의 비율
    w, h, px = f; c = collections.Counter(); white = 0
    for y in range(h // 10, h * 92 // 100, max(1, h // 100)):
        for x in range(w // 25, w * 24 // 25, max(1, w // 50)): i = (y * w + x) * 4; r, g, b = px[i], px[i + 1], px[i + 2]; c[(r, g, b)] += 1; white += min(r, g, b) > 205
    t = sum(c.values()); (col, n), = c.most_common(1); return '#%02X%02X%02X' % col, n / t, white / t
def save(f, name):
    w, h, px = f; rows = b''.join(b'\0' + px[y * w * 4:(y + 1) * w * 4] for y in range(h)); chunk = lambda k, d: struct.pack('>I', len(d)) + k + d + struct.pack('>I', zlib.crc32(k + d)); seq[0] += 1
    open(f'{OUT}/{seq[0]:02d}_{name}.png', 'wb').write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(rows, 1)) + chunk(b'IEND', b''))
def opening(dark):
    """앱을 처음부터 켜면서 화면을 이어 찍어요. 빈 화면(거의 한 가지 색)이 없고, 하늘색 바탕의 돼지 화면이 나와야 해요"""
    sh(f'am force-stop {PKG}; cmd uimode night ' + ('yes' if dark else 'no')); time.sleep(3); sh('input keyevent 3'); time.sleep(2); home = look(frame()); shots = []; kinds = []; last = None
    kind = lambda s: '빈 화면' if s[2] > .995 else '카드' if s[1] == '#C0DFFD' and s[2] > .6 else '바탕' if s[1] == home[0] else '앱'
    t0 = time.time(); sh(f'am start -n {PKG}/.MainActivity')
    while time.time() - t0 < 40 and kinds[-4:] != ['앱'] * 4: f = frame(); shots.append((round(time.time() - t0, 1), *look(f), f)); kinds.append(kind(shots[-1]))
    for k, s in zip(kinds, shots):
        if k != last: save(s[4], f'켜는중_{"어두운폰" if dark else "밝은폰"}_{s[0]}초_{k}')
        last = k
    save(shots[-1][4], f'켜는중_{"어두운폰" if dark else "밝은폰"}_끝'); print('  ', ' '.join(f'{s[0]}초:{k}({s[1]} {s[2]:.3f} {s[3]:.3f})' for k, s in zip(kinds, shots)))
    step(f'켤 때 돼지 화면이 보이고 빈 화면이 없음 ({"어두운 폰" if dark else "밝은 폰"})', '카드' in kinds and '빈 화면' not in kinds and kinds[-1] == '앱', ' '.join(f'{k}×{kinds.count(k)}' for k in dict.fromkeys(kinds)))

def seam(name, menu=None):
    """시계 자리와 제스처 막대 자리가 화면과 같은 색으로 이어지는지: 왼쪽 가장자리의 점 네 개를 봐요"""
    time.sleep(2); w, h, px = frame(); at = lambda y: '#%02X%02X%02X' % tuple(px[(y * w + 8) * 4:(y * w + 8) * 4 + 3]); a, b, c, d = at(6), at(300), at(h - 70), at(h - 6)
    same = lambda x, y: all(abs(int(x[i:i + 2], 16) - int(y[i:i + 2], 16)) <= 3 for i in (1, 3, 5))  # 흰 칸의 옅은 그림자만큼은 달라도 돼요(눈에 안 보여요)
    step(name, same(a, b) and same(c, d) and (menu is None or same(d, menu)), f'위 {a} {b} · 아래 {c} {d}')

def alive():
    if 'device' in adb('get-state'): return
    print('❌ 가상 폰이 꺼졌어요'); open(f'{OUT}/result.txt', 'w').write('가상 폰이 도중에 꺼짐\n' + '\n'.join(('성공 ' if o else '실패 ') + n for n, o, _ in results)); sys.exit(2)

def nodes():
    alive()
    for _ in range(4):
        out = sh('uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; cat /sdcard/ui.xml')
        i = out.find('<?xml')
        if i >= 0:
            try: ns = [n.attrib for n in ET.fromstring(out[i:out.rfind('>') + 1]).iter('node')]
            except ET.ParseError: time.sleep(1); continue
            if not any(re.search(r"isn't responding|keeps stopping|응답하지 않", label(n)) for n in ns): return ns
            box = next((n for n in ns if re.fullmatch(r'Wait|대기', label(n))), None) or next((n for n in ns if re.fullmatch(r'Close app|앱 닫기', label(n))), None)
            print('  (가상 폰의 응답 없음 창을 치움)'); box and tap(box)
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
# 진짜 공유처럼 사진을 읽을 권한까지 같이 넘겨요. grant=False면 권한 없이(열 수 없는 사진), extra는 추가 표시
def share_image(i, grant=True, extra=''):
    u = f'content://media/external/images/media/{i}'
    return sh(f'am start -W -a android.intent.action.SEND -t image/png --eu android.intent.extra.STREAM {u} {extra} ' + (f'-d {u} --grant-read-uri-permission ' if grant else '') + f'-n {PKG}/.MainActivity')
# 가상 폰이 막 켜진 뒤에는 구글 서비스가 업데이트하고 스스로 다시 시작하면서, 그 서비스를 쓰던 앱을 안드로이드가 같이 꺼요. 그때만 한 번 더 해 봐요
outside = [0]
def attempt(do):
    for _ in range(2):
        ok = do(); n = len(re.findall(r'Killing \d+:' + re.escape(PKG) + r'\S* .*depends on provider', adb('logcat', '-d', '-v', 'brief'))); new = n > outside[0]; outside[0] = n
        if ok or not new: break
        print('  (구글 서비스가 다시 시작하면서 앱이 함께 꺼짐 → 한 번 더)')
    return ok
# 앱 안 웹 화면에 직접 물어보기(화면 글자 읽기 도구가 새로 뜬 웹 화면을 못 읽을 때가 있어요)
def js(code, sec=60): return subprocess.run(['node', os.path.join(HERE, 'cdp.js'), code], capture_output=True, text=True, timeout=sec).stdout.strip()
def pid(): return sh(f'pidof {PKG}').strip()
# 구글 서비스는 업데이트하면 스스로 꺼졌다 켜져요. 그때 거기에 '꼭 필요함'으로 연결된 앱은 안드로이드가 같이 꺼요.
# 앱을 켜는 동안 그런 연결이 생기는지 살피고, 때를 바꿔 가며 구글 서비스를 진짜로 꺼 봐요.
# 옛 웹 엔진(가상 폰 안드로이드 14의 113)은 켜질 때 구글 글꼴을 스스로 쥐고 놓지 않아서 꺼져요. 우리 앱이 막을 수 없는 부분이라,
# 옛 엔진에서는 우리 앱 부품(이모지 글꼴)이 연결하지 않는지만 봐요. 새 엔진(안드로이드 15의 124부터 확인)에서는 한 번도 꺼지지 않아야 해요
GMS = 'com.google.android.gms'
def google():
    adb('root'); time.sleep(3); adb('wait-for-device'); held, lost, times = {}, [], (1, 2, 3, 4, 6, 9)
    engine = int((re.findall(r'(\d+)\.\d+\.\d+\.\d+', sh('dumpsys webviewupdate | grep -i "current webview package"')) or [0])[0])
    for d in times:
        sh(f'am force-stop {PKG}'); end = time.time() + 30
        while time.time() < end and not sh(f'pidof {GMS}.persistent').strip(): time.sleep(1)
        time.sleep(2); sh(f'am start -n {PKG}/.MainActivity'); end = time.time() + d
        while time.time() < end:
            name = ''
            for l in sh(f'dumpsys activity -a -p {GMS} providers').splitlines():
                m = re.search(r'ContentProviderRecord\{\S+ \S+ (\S+?)\}', l); name = m.group(1) if m else name
                m = re.search(re.escape(PKG) + r'\S* s(\d+)/(\d+) u\d+/\d+', l)
                if m and int(m.group(2)): held[name] = max(held.get(name, 0), int(m.group(1)))
            time.sleep(.2)
        was = pid(); sh(f'kill -9 $(pidof {GMS}.persistent {GMS})'); time.sleep(2.5); now = pid(); print(f'  켜고 {d}초 뒤 구글 서비스 끔: 앱 {was} → {now}')
        if not was or was != now: lost.append(d)
    ours = adb('logcat', '-d', '-v', 'brief').count('[emojicompat-emoji-font]')
    old = lost and engine < 124
    step('우리 앱 부품은 구글 서비스에 물려 있지 않음 (옛 웹 엔진이 물려 있어 앱은 꺼짐)' if old else '구글 서비스가 다시 시작해도 앱이 안 꺼짐', not ours and (old or not lost), f'{len(times)}번 중 {len(lost)}번 같이 꺼짐 · 웹 엔진 {engine} · 우리 앱의 글꼴 요청 {ours}번 · 쥐고 있는 연결 {held}')

def main(apk):
    sh('settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global animator_duration_scale 0; svc power stayon true')
    # 다른 앱의 '응답 없음' 창 끄기(화면 설정을 한 번 바꿔야 적용돼요). 켜진 직후라 잠깐 기다려요
    sh('settings put global hide_error_dialogs 1; cmd uimode night yes'); time.sleep(2); sh('cmd uimode night no; input keyevent 82'); time.sleep(20)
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

    # 새 아이콘이 있는 바탕 화면을 사진으로 남겨요(사람이 눈으로 보려고)
    sh('input keyevent 3'); time.sleep(3); snap('앱_아이콘')
    start(); ok = wait(r'어떤 카드로', 90); note = ''
    # 막 켠 가상 폰에서는 구글 서비스가 스스로 다시 켜지면서, 옛 웹 엔진(113)이 물려 있는 우리 앱도 같이 꺼질 때가 있어요. 폰 기록에 그 까닭이 적혀 있을 때만 한 번 더 켜고, 결과에 적어요
    if not ok and re.search(r'Killing \d+:' + re.escape(PKG) + r'.*depends on provider com\.google\.android\.gms', adb('logcat', '-d')): note = '처음에는 구글 서비스와 함께 꺼져서 한 번 더 켰음'; start(); ok = wait(r'어떤 카드로', 60)
    step('앱이 켜지고 홈이 보임', ok, note if ok else note + ' ' + texts())
    opening(True); seam('제스처 막대 자리가 아래 메뉴와 이어짐 (어두운 폰)', '#18243A'); opening(False); seam('제스처 막대 자리가 아래 메뉴와 이어짐 (밝은 폰)', '#FFFFFF'); sh(f'am force-stop {PKG}'); start(); wait(r'어떤 카드로', 60)
    ver = sh(f'dumpsys package {PKG} | grep versionName').strip(); print(ver)
    perms = sorted(set(re.findall(r'android\.permission\.(\w+)', re.split(r'install permissions', sh(f'dumpsys package {PKG}').split('requested permissions:')[-1])[0]))); bad = [x for x in perms if re.search(r'CAMERA|RECORD_AUDIO|STORAGE|READ_MEDIA|ALERT_WINDOW|LOCATION|CONTACTS', x)]; step('카메라·사진 권한을 요구하지 않음', perms and not bad, ', '.join(perms))
    step('구글 계정으로 자동 백업하지 않음', 'ALLOW_BACKUP' not in sh(f'dumpsys package {PKG} | grep -i "flags="'))

    # 캡처 넣어 두기
    sh('mkdir -p /sdcard/Pictures'); ids = {}
    for f in sorted(os.listdir(SHOTS)):
        if f.endswith('.png'): adb('push', os.path.join(SHOTS, f), '/sdcard/Pictures/' + f); sh(f'content call --uri content://media --method scan_file --arg /storage/emulated/0/Pictures/{f}')
    adb('push', os.path.join(SHOTS, 'naver.png'), '/sdcard/Pictures/never.png'); sh('content call --uri content://media --method scan_file --arg /storage/emulated/0/Pictures/never.png')
    for m in re.finditer(r'_id=(\d+), _display_name=(\S+)', sh('content query --uri content://media/external/images/media --projection _id:_display_name')): ids[m.group(2)] = m.group(1)
    print('사진', ids)
    import json; truth = {t['file']: t for t in json.load(open(os.path.join(SHOTS, 'truth.json'), encoding='utf-8'))}
    pngs = [f for f in sorted(ids) if f in truth and truth[f].get('total')]
    won = lambda f: f"{truth[f]['total']:,}원을 읽었어요"

    # 1) 켜져 있을 때 공유
    a = pngs[0]; ok = attempt(lambda: (print(share_image(ids[a]).strip()[:300]), wait(re.escape(won(a)), 120))[1]); step('켜진 앱으로 캡처 공유', ok, won(a) if ok else texts())
    # 2) 꺼져 있을 때 공유
    b = pngs[1]; ok = attempt(lambda: (sh(f'am force-stop {PKG}'), time.sleep(1), share_image(ids[b]), wait(re.escape(won(b)), 90))[-1]); step('꺼진 앱으로 캡처 공유', ok, won(b) if ok else texts())
    # 2-1) 최근 앱 목록에서 다시 연 것처럼 켜면(0x00100000) 예전 사진을 또 읽지 않아야 해요
    sh(f'am force-stop {PKG}'); time.sleep(1); share_image(ids[b], extra='-f 0x10100000'); ok = wait(r'어떤 카드로', 60); time.sleep(6); again = find(r'원을 읽었어요|읽고 있어요|사진을 열고|공유한 사진'); step('다시 열 때 예전 사진을 또 읽지 않음', ok and not again, '' if ok and not again else texts())
    # 2-2) 열 수 없는 사진을 받아도 꺼지지 않고 안내가 나와야 해요
    was = pid(); share_image(ids['never.png'], grant=False); ok = wait(r'공유한 사진을 열지 못했어요', 40); step('못 여는 사진이면 안내하고 안 꺼짐', ok and was and was == pid(), f'{was} → {pid()}' if ok else texts())
    # 3) 글 공유
    sh(f"am start -W -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT '쿠팡 89,000' -n {PKG}/.MainActivity"); ok = wait(r'84,550원', 40); step('글 공유 (쿠팡 89,000)', ok, '' if ok else texts())
    # 3-1) 파일 앱에서 사진을 길게 눌러 공유 → 최저픽 고르기(사람이 하는 그대로)
    c = pngs[-1]; sh(f'am force-stop {PKG}'); sh('mkdir -p /sdcard/Download'); adb('push', os.path.join(SHOTS, c), '/sdcard/Download/' + c); sh(f'content call --uri content://media --method scan_file --arg /storage/emulated/0/Download/{c}')
    sh('am start -W -a android.intent.action.VIEW_DOWNLOADS'); f = wait(re.escape(c), 40)
    if f:
        a = list(map(int, re.findall(r'\d+', f['bounds']))); x, y = (a[0] + a[2]) // 2, (a[1] + a[3]) // 2; sh(f'input swipe {x} {y} {x} {y} 1200'); time.sleep(2); snap('파일_고름')
        b1 = wait(r'^(Share|공유)$', 15); b1 and tap(b1); time.sleep(3); snap('공유_목록'); me = wait(r'^최저픽$', 15)
        if not me: sh('input swipe 360 1300 360 400 300'); time.sleep(2); me = wait(r'^최저픽$', 10)
        me and tap(me); ok = me and wait(re.escape(won(c)), 120); step('파일 앱에서 공유 → 최저픽', ok, won(c) if ok else ('공유 단추 ' + str(bool(b1)) + ' · 목록의 최저픽 ' + str(bool(me)) + ' · ' + texts()))
    else: step('파일 앱에서 공유 → 최저픽', False, '파일을 못 찾음: ' + texts())
    # 3-2) 아래쪽 입력 칸을 눌렀을 때 글자판(키보드)에 가려지지 않는지
    box = lambda n: list(map(int, re.findall(r'\d+', n['bounds']))) if n else [0, 0, 0, 0]; web = lambda ns: next((x for x in ns if 'WebView' in x.get('class', '')), None); edit = lambda ns: [x for x in ns if 'EditText' in x.get('class', '')]
    sh('settings put secure show_ime_with_hard_keyboard 1'); sh(f'am force-stop {PKG}'); start(); wait(r'어떤 카드로', 60); n = wait(r'가격 직접 넣기', 20); n and tap(n); m = wait(r'\+ 상품 이름', 20)
    if m:
        tap(m); time.sleep(2); ns = nodes(); w0 = box(web(ns))[3]; e = max(edit(ns), key=lambda x: box(x)[1], default=None); e and tap(e); time.sleep(5); snap('글자판'); ns = nodes(); w1 = box(web(ns))[3]; foc = next((x for x in edit(ns) if x.get('focused') == 'true'), None)
        shown = bool(re.search(r'mInputShown=true|mIsInputViewShown=true', sh('dumpsys input_method'))); step('글자판이 입력 칸을 가리지 않음', shown and foc and w1 < w0 - 200 and box(foc)[3] <= w1, f'글자판 {shown} · 웹 화면 아래 끝 {w0} → {w1} · 입력 칸 {box(foc)[1]}~{box(foc)[3]}'); sh('input keyevent 4')
    else: step('글자판이 입력 칸을 가리지 않음', False, '입력 칸을 못 찾음: ' + texts())
    # 4) 앱 안에서 사진 고르기
    sh(f'am force-stop {PKG}'); start(); wait(r'어떤 카드로', 60); n = wait(r'캡처 사진 넣기', 20)
    if n:
        tap(n); wait(r'Photo taken|\.png|사진', 20); time.sleep(1); snap('사진고르기'); ns = nodes(); print('고르는 화면:', ' | '.join(label(x) for x in ns if label(x))[:500])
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
        tap(g); time.sleep(1.5); seam('메뉴 없는 화면은 아래까지 바탕색')
        def switch():
            sws = [x for x in nodes() if re.search(r'월말 실적 알림', label(x))]
            return next((x for x in sws if x.get('checkable') == 'true' or 'Switch' in x.get('class', '') or 'Toggle' in x.get('class', '')), sws[-1] if sws else None)
        low = lambda n: int(re.findall(r'\d+', n['bounds'])[3]); sw = switch()
        for _ in range(5):
            if sw and 200 < low(sw) < 1350: break
            sh('input swipe 360 1200 360 800 500'); time.sleep(1.5); sw = switch()
        print('  스위치:', sw and (sw['bounds'], sw.get('class'), sw.get('checked')))
        if sw: tap(sw); time.sleep(2); snap('알림권한'); al = find(r'^(Allow|허용)$'); al and tap(al); time.sleep(2)
        al = sh(f'dumpsys alarm | grep -A3 {PKG} | head -40'); planned = PKG in al; step('월말 알림 예약됨', planned, re.sub(r'\s+', ' ', al)[:200] if planned else texts())
        adb('root'); time.sleep(3); adb('wait-for-device'); y, m = int(sh('date +%Y')), int(sh('date +%m')); import calendar; last = calendar.monthrange(y, m)[1]
        # 안드로이드는 이런 알림을 10시부터 11시 사이에 다른 알람과 묶어서 울려요. 11시까지는 꼭 울려야 하니 시계를 10:59:30으로 옮기고 기다려요
        # (더 뒤로 옮기면, 켜진 지 얼마 안 된 가상 폰에서는 마감 계산이 음수가 돼서 안 울려요. 실제 폰에서는 생기지 않는 일이에요)
        sh('settings put global auto_time 0'); d = last - 5
        if int(sh('date +%d')) > d or (int(sh('date +%d')) == d and int(sh('date +%H')) >= 10): y, m, d = (y + (m == 12), m % 12 + 1, 1)  # 마감 5일 전이 지났으면 다음 알림인 다음 달 1일로
        sh(f'date {m:02d}{d:02d}1059{y}.30'); print('시계:', sh('date').strip()); hit = ''
        for _ in range(60):
            hit = sh(f'dumpsys notification --noredact | grep -E "NotificationRecord.*{PKG}|android.title=|android.text=" | head -8')
            if PKG in hit: break
            time.sleep(3)
        sh('cmd statusbar expand-notifications'); time.sleep(2); step('월말 알림이 실제로 뜸', PKG in hit, re.sub(r'\s+', ' ', hit)[:260] or sh('date').strip()); sh('cmd statusbar collapse')
        # 7) 메모리가 부족해서 안드로이드가 웹 화면만 끈 것처럼 만들면, 빈 화면으로 남지 않고 다시 떠야 해요(설정 화면 → 홈이 새로 뜸)
        time.sleep(2); at = wait(r'^화면색$', 20); was = pid(); ps = sh('ps -A -o PID,NAME | grep sandboxed_process').strip(); print('웹 화면 프로세스:', ps[:200])
        for l in ps.splitlines(): sh('kill -9 ' + l.split()[0])
        ok = wait(r'어떤 카드로', 30) or '어떤 카드로' in js("(document.querySelector('#app') || {}).innerText || ''"); step('웹 화면이 꺼져도 다시 뜸', at and ps and ok and was == pid(), '' if ok else texts())
    else: step('월말 알림 예약됨', False, '설정 단추를 못 찾음: ' + texts())
    # 7-2) 의견 보내기: 문의 주소면 메일 앱으로 넘기고(메일 앱이 없으면 안내만), 다른 주소는 막고, 앱은 안 꺼짐
    start(); wait(r'어떤 카드로', 60); was = pid(); mails = lambda: sh('logcat -d -s ActivityTaskManager').count('dat=mailto:'); m0 = mails(); js("location.href = 'mailto:someone@example.com?subject=x'; 1"); time.sleep(3); m1 = mails(); other = m1 > m0  # 폰 기록은 지우지 않아요(맨 끝의 멈춤·오류 검사와 원인 찾기에 써요)
    js("window.__mf = 0; window.__mailFail = () => { window.__mf = 1; }; location.href = 'mailto:allback100@naver.com?subject=test'; 1"); time.sleep(4); sent = mails() > m1; snap('메일'); none = js('String(window.__mf)').strip().endswith('1')
    step('의견 보내기가 메일 앱으로 넘어감(없으면 안내)', (sent or none) and not other and was and was == pid(), f'메일 앱 열림 {sent} · 안내 {none} · 다른 주소 열림 {other}'); sh('input keyevent 3')
    # 7-3) 목표선 끌기: 손가락으로 그래프의 파란 선을 내리면 목표가가 내려가고, 화면은 같이 밀리지 않음
    start(); wait(r'어떤 카드로', 60)
    js("(() => { const A = window.__app; A.S.pid = '1'; A.S.draft = 0; A.go('goal'); return 1; })()"); time.sleep(1.5); top = box(web(nodes()))
    g = json.loads(js("(() => { const r = document.getElementById('gline').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2, devicePixelRatio, scrollY, +document.getElementById('goal-v').textContent.replace(/,/g, '')]); })()") or '[]')
    if g:
        x, y = int(top[0] + g[0] * g[2]), int(top[1] + g[1] * g[2]); sh(f'input swipe {x} {y} {x} {y + int(40 * g[2])} 700'); time.sleep(1); snap('목표선')
        h = json.loads(js("JSON.stringify([scrollY, window.__app.S.draft, +document.getElementById('goal-v').textContent.replace(/,/g, '')])")); step('목표선을 손가락으로 끌어 내림', h[1] and h[1] < g[4] and h[1] == h[2] and h[0] == g[3], f'{g[4]:,} → {h[1]:,}원 · 화면 밀림 {g[3]} → {h[0]}')
    else: step('목표선을 손가락으로 끌어 내림', False, '목표가 화면을 못 엶')
    # 8) 구글 서비스가 업데이트로 다시 시작하는 상황
    google()
    log = adb('logcat', '-d', '-v', 'brief'); open(f'{OUT}/logcat.txt', 'w').write(log)
    crash = [l for l in log.splitlines() if re.search(r'Process: ' + PKG + r'|ANR in ' + PKG + r'|E/ReactNativeJS', l)]; step('멈춤·오류 기록 없음', not crash, ' / '.join(crash[:3]))
    bad = [r for r in results if not r[1]]; open(f'{OUT}/result.txt', 'w').write('\n'.join(('성공 ' if o else '실패 ') + n + ' ' + t for n, o, t in results) + '\n' + ver)
    print(f'\n{len(results) - len(bad)}/{len(results)} 성공'); sys.exit(1 if bad else 0)

if __name__ == '__main__': main(sys.argv[1])
