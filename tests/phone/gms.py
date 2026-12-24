"""구글 서비스가 다시 시작할 때 앱이 같이 꺼지는지만 빠르게 보는 검사. 사용: python3 gms.py <apk>"""
import collections, re, sys, time
import run

if __name__ == '__main__':
    print(run.adb('install', '-r', sys.argv[1], timeout=240).strip()); time.sleep(20); run.adb('logcat', '-c')
    run.start(); run.wait(r'어떤 카드로', 90); run.google()
    print('안드로이드', run.sh('getprop ro.build.version.release').strip(), '· 웹 엔진', run.sh('dumpsys webviewupdate | grep -i "current webview package"').strip())
    log = run.adb('logcat', '-d', '-v', 'brief'); print('구글 글꼴 요청:', dict(collections.Counter(re.findall(r'FontLog.*?Received query (.+?), URI', log))))
    open(f'{run.OUT}/logcat.txt', 'w').write(log)
    bad = [r for r in run.results if not r[1]]; open(f'{run.OUT}/result.txt', 'w').write('\n'.join(('성공 ' if o else '실패 ') + n + ' ' + t for n, o, t in run.results) + '\n'); sys.exit(1 if bad else 0)
