"""Blender로 만든 그림(out/*.png)을 앱에 넣어요. 사용: python build.py [out 폴더]
 - index.html의 <style id="pics">에 상품·빈 화면·홈 그림을 채워요
 - 앱 아이콘, 시작 화면, 웹 아이콘, 링크 미리보기(og.jpg), 스토어 그림을 만들어요"""
import base64, io, os, re, sys
import numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out')
load = lambda n: Image.open(os.path.join(OUT, n + '.png')).convert('RGBA')
fit = lambda im, w: im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def soften(im):  # 작게 줄인 뒤 살짝 또렷하게
    a = im.getchannel('A'); rgb = im.convert('RGB').filter(ImageFilter.UnsharpMask(1.0, 45, 2)); rgb.putalpha(a); return rgb
def fade(im, edge=.30):  # 바닥 그림자가 그림 끝에서 네모나게 잘려 보이지 않게, 가장자리로 갈수록 흐리게(물건은 그대로)
    a = np.asarray(im).astype('float32').copy(); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; d = np.minimum(np.minimum(x, w - 1 - x) / w, np.minimum(y, h - 1 - y) / h) / edge; d = np.clip(d, 0, 1); d = d * d * (3 - 2 * d); A = a[..., 3] / 255; solid = np.clip((A - .72) / .2, 0, 1); a[..., 3] *= d * (1 - solid) + solid; return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
def blur(x, r):  # 네모 평균을 가로·세로로 두 번
    for _ in range(2):
        for ax in (0, 1):
            p = np.pad(x, [(r + 1, r) if k == ax else (0, 0) for k in (0, 1)], mode='edge').cumsum(ax); n = p.shape[ax]; x = (p.take(range(2 * r + 1, n), ax) - p.take(range(0, n - 2 * r - 1), ax)) / (2 * r + 1)
    return x
def smooth(im, r=7, cut=.05):  # 바닥 그림자만 부드럽게. 물건은 빼고 평균을 내서 가장자리에 띠가 생기지 않고, 아주 옅은 그림자는 지워요
    a = np.asarray(im).astype('float32').copy(); al = a[..., 3] / 255; solid = np.asarray(Image.fromarray((np.clip((al - .55) / .2, 0, 1) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(7))).astype('float32') / 255; w = 1 - solid
    s = np.clip((blur(al * w, r) / np.maximum(blur(w, r), 1e-3) - cut) / (1 - cut), 0, 1); a[..., 3] = (al * solid + s * w) * 255; a[(solid < .5) & (al < .5), :3] = (14, 12, 10); return Image.fromarray(np.clip(a, 0, 255).round().astype('uint8'))
def webp(im, q=80):  # 투명도는 줄이지 않아요. 줄이면 옅은 그림자에 계단 같은 띠가 생겨요
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, alpha_quality=100, method=6); return b.getvalue()
def dark(w, h, cx=.28, cy=.18, a='#2B2D34', b='#0B0C0E'):  # 검은 배경: 한쪽이 살짝 밝은 그라데이션
    y, x = np.mgrid[0:h, 0:w]; d = np.clip(np.hypot(x / w - cx, (y / h - cy) * h / w) / 1.05, 0, 1)[..., None]; d = d * d * (3 - 2 * d); A, B = (np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)]) for c in (a, b))
    im = A * (1 - d) + B * d + np.random.default_rng(1).normal(0, .7, (h, w, 1)); return Image.fromarray(np.clip(im, 0, 255).astype('uint8')).convert('RGBA')
def over(fg, bg): b = bg.copy(); b.alpha_composite(fg); return b
def place(im, size, width, bg=None):  # 가운데에 놓기(width = 그림이 차지하는 폭)
    box = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox(); im = im.crop(box); im = fit(im, round(size * width)); b = bg.copy() if bg else Image.new('RGBA', (size, size)); b.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2)); return b

THUMB = 'earbuds monitor vacuum purifier console chair bag parcel phone laptop drink beauty washer fridge clothes book watch pills'.split()
EMPTY = dict(ebag='e_bag', ewallet='e_wallet', ereceipt='e_receipt', esearch='e_search', guide='guide')
css, total = [], 0
def put(name, im, w, q):
    global total
    d = webp(soften(fit(im, w)), q); total += len(d); css.append('.p-%s{background-image:url(data:image/webp;base64,%s)}' % (name, base64.b64encode(d).decode()))
for n in THUMB: put(n, smooth(load('t_' + n)), 240, 80)
for k, n in EMPTY.items(): put(k, fade(smooth(load('t_' + n), 9)), 372, 80)
put('hero', load('b_hero'), 460, 84)
# 작은 카드: 흰 금속 카드(밝기만 남김)와 칩. 앱이 카드마다 자기 색을 곱해서 입혀요
bl, ch = load('b_blank'), load('b_blankchip'); box = bl.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox(); a = np.asarray(bl.crop(box)).astype('float32'); g = a[..., :3].mean(2); v = np.clip(g / np.percentile(g[a[..., 3] > 240], 93), 0, 1) ** .9 * 255
for name, im in (('c3', Image.fromarray(np.dstack([v, v, v, a[..., 3]]).astype('uint8'))), ('c3c', ch.crop(box))):
    im = fit(im, 344); b = io.BytesIO(); im.save(b, 'WEBP', quality=82, alpha_quality=92, method=6); d = b.getvalue(); total += len(d); css.append(':root{--%s:url(data:image/webp;base64,%s)}' % (name, base64.b64encode(d).decode())); print(name, im.size, len(d) // 1024, 'KB')
p = os.path.join(ROOT, 'index.html'); s = open(p, encoding='utf-8').read(); a = s.index('<style id="pics">\n') + len('<style id="pics">\n'); b = s.index('</style>', a); s = s[:a] + '\n'.join(css) + '\n' + s[b:]; open(p, 'w', encoding='utf-8').write(s); print('그림', len(css), '장', total // 1024, 'KB · index.html', len(s) // 1024, 'KB')

if os.path.exists(os.path.join(OUT, 'b_icon.png')):
    big = over(load('b_icon'), dark(1024, 1024)); rgb = big.convert('RGB'); A = os.path.join(ROOT, 'app', 'assets'); rgb.save(os.path.join(A, 'icon.png'), optimize=True)
    for z in (512, 192): rgb.resize((z, z), Image.LANCZOS).save(os.path.join(ROOT, 'icon-%d.png' % z), optimize=True)
    solo = load('b_solo'); place(solo, 1024, .50).save(os.path.join(A, 'adaptive-icon.png'), optimize=True); place(solo, 1024, .36).save(os.path.join(A, 'splash.png'), optimize=True)
    dark(1024, 1024, .36, .3).convert('RGB').save(os.path.join(A, 'adaptive-back.png'), optimize=True)
    place(solo, 512, .66, dark(512, 512)).convert('RGB').save(os.path.join(ROOT, 'icon-maskable-512.png'), optimize=True)
if os.path.exists(os.path.join(OUT, 'b_banner.png')):
    f = over(load('b_banner'), dark(2048, 1024, .5, .35, '#30323A', '#08090B')).convert('RGB'); S = os.path.join(HERE, '..', 'store'); os.makedirs(S, exist_ok=True)
    f.crop((0, 12, 2048, 1012)).resize((1024, 500), Image.LANCZOS).save(os.path.join(S, 'feature-1024x500.png'), optimize=True); f.crop((49, 0, 1999, 1024)).resize((1200, 630), Image.LANCZOS).save(os.path.join(ROOT, 'og.jpg'), quality=86, optimize=True, progressive=True)
