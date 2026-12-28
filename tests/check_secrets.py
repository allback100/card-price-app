"""비밀번호·API 키·서명 키가 저장소(지금 파일과 지난 기록 전체)에 올라가지 않았는지 봐요. 찾아도 값은 찍지 않아요.
사용: python3 tests/check_secrets.py"""
import os, re, subprocess, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
git = lambda *a, **k: subprocess.run(['git', *a], cwd=ROOT, capture_output=True, check=True, **k).stdout
RULES = {'OpenAI·Claude 키': rb'\bsk-[A-Za-z0-9_-]{20,}', 'Google 키': rb'\bAIza[0-9A-Za-z_-]{35}', 'GitHub 토큰': rb'\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})', 'AWS 키': rb'\bAKIA[0-9A-Z]{16}\b',
         'Slack 토큰': rb'\bxox[abprs]-[A-Za-z0-9-]{10,}', '개인 키': rb'-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----',
         '적어 둔 비밀번호·키': rb'''(?i)(?:password|passwd|secret|api_?key|access_?token|storepass|keypass)["']?\s*[:=]\s*["'][^"'\s${}<>]{8,}["']'''}
NAMES = re.compile(r'(\.(jks|keystore|p12|pfx|pem|key)|(^|/)\.env(\..+)?|(^|/)(google-services|credentials|service-account.*)\.json)$', re.I)
shallow = git('rev-parse', '--is-shallow-repository').strip() == b'true'
seen = {}
for line in git('rev-list', '--objects', '--all').decode('utf-8', 'replace').splitlines():
    h, _, path = line.partition(' ')
    if path: seen.setdefault(h, path)
bad = sorted({(p, '올리면 안 되는 파일') for p in seen.values() if NAMES.search(p)})
kinds = git('cat-file', '--batch-check=%(objectname) %(objecttype) %(objectsize)', input='\n'.join(seen).encode()).decode().split('\n'); n = 0
for k in kinds:
    if not k: continue
    h, t, size = k.split()
    if t != 'blob' or int(size) > 20_000_000: continue
    n += 1; data = re.sub(rb'base64,[A-Za-z0-9+/=]+', b'', git('cat-file', 'blob', h))
    if b'\0' in data[:8000]: continue
    for name, rx in RULES.items():
        for m in re.finditer(rx, data): bad.append((seen[h] + ':' + str(data.count(b'\n', 0, m.start()) + 1) + ' (' + h[:7] + ')', name))
for x in sorted(set(bad)): print('  ✗', *x)
print(f'비밀 정보 검사: 파일 판본 {n}개, 문제 {len(set(bad))}개' + (' (받아 둔 기록까지만 봤어요. 전체는 git fetch --unshallow 뒤에)' if shallow else ' (지난 기록 전체)')); sys.exit(bool(bad))
