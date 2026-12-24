"""GPT로 만든 그림(src/)을 잘라서 앱에 넣어요.
준비: pip install pillow numpy scipy  /  사용: python build.py
 - index.html 맨 끝의 <style id="pics">: 상품 18, 기능 그림 78, 카드마다 색을 입히는 흰 카드
 - 앱 아이콘, 켤 때 화면, 알림 아이콘, 웹 아이콘, 링크 미리보기(og.jpg), 스토어 배너
그림을 바꾸려면 src/의 파일을 같은 이름으로 바꾸고 다시 돌려요."""
import base64, io, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
ICON = 'icon-b'                      # 앱 아이콘: icon-a(정면 카드), icon-b(기울어진 카드), icon-c(단순한 모양)
TILE = np.array([234, 242, 253.])    # 상품 사진 뒤 연한 하늘색
BLUE = np.array([29, 100, 226.])     # 아이콘과 켤 때 화면의 파랑 = #1D64E2 (app.json, App.js와 같은 값)
src = lambda n: np.asarray(Image.open(os.path.join(HERE, 'src', n + '.webp')).convert('RGB')).astype('float32')
pic = lambda a: Image.fromarray(np.clip(np.round(a), 0, 255).astype('uint8'))
def fit(im, w, h=None): return im.resize((w, h or round(im.height * w / im.width)), Image.LANCZOS)
def sharp(im):  # 작게 줄인 뒤 살짝 또렷하게
    if im.mode != 'RGBA': return im.filter(ImageFilter.UnsharpMask(1, 40, 2))
    a = im.getchannel('A'); im = im.convert('RGB').filter(ImageFilter.UnsharpMask(1, 40, 2)); im.putalpha(a); return im
def small(im, z):  # 투명한 그림 줄이기: 색과 투명도를 따로 줄여서, 안 보이는 곳의 색이 가장자리에 섞이지 않게
    o = im.convert('RGB').resize((z, z), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 40, 2)); o.putalpha(im.getchannel('A').resize((z, z), Image.LANCZOS)); return o
def webp(im, q): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, alpha_quality=90, method=6, exact=True); return b.getvalue()
def objects(a, thr, grow=4, area=900):  # 흰 배경에 떨어져 있는 물건들의 자리(왼쪽 위부터 줄 순서로)
    m = (254 - a.min(2)) > thr; lab, _ = nd.label(nd.binary_dilation(m, iterations=grow)); out = []
    for i, s in enumerate(nd.find_objects(lab), 1):
        me = m[s] & (lab[s] == i)
        if me.sum() > area: y, x = np.where(me); out.append((s[1].start + x.min(), s[0].start + y.min(), s[1].start + x.max() + 1, s[0].start + y.max() + 1, lab == i))
    rows = round(len(out) ** .5) if len(out) == 9 else 3; h = a.shape[0] / rows; return sorted(out, key=lambda b: (int((b[1] + b[3]) / 2 // h), b[0]))
def soft(mask, colors, keep=1):  # 딱 잘린 가장자리를 부드럽게 하고, 가장자리에 묻은 배경색은 안쪽 색으로 바꿔요
    core = nd.binary_erosion(mask, iterations=2); i = nd.distance_transform_edt(~core, return_distances=False, return_indices=True); al = nd.gaussian_filter((nd.binary_erosion(mask, iterations=keep) if keep else mask).astype('float32'), .8)
    return np.where(core[..., None], colors, colors[i[0], i[1]]), al
def rgba(c, al): return pic(np.dstack([c, al * 255]))
def crop(im, pad=0): b = im.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox(); return im.crop((b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad))
def biggest(m, n=1): lab, k = nd.label(m); size = nd.sum(m, lab, range(1, k + 1)); return np.isin(lab, np.argsort(size)[::-1][:n] + 1)

# ───── 상품 18개: 연한 하늘색 칸에 얹은 정사각형 사진 ─────
PRODUCTS = ('earbuds monitor vacuum purifier console chair bag parcel phone'.split(), 'laptop drink beauty washer fridge clothes book watch pills'.split())
def products():
    out = {}
    for sheet, names in enumerate(PRODUCTS, 1):
        a = src('products-%d' % sheet); found = objects(a, 10); assert len(found) == 9, len(found)
        for name, (x0, y0, x1, y1, me) in zip(names, found):
            side = round(max(x1 - x0, y1 - y0) * 1.2); cx, cy = (x0 + x1) // 2, (y0 + y1) // 2; near = nd.binary_dilation(me, iterations=26); one = np.where(near[..., None], a, 254.); big = np.pad(one, ((side, side), (side, side), (0, 0)), constant_values=254.); y, x = cy - side // 2 + side, cx - side // 2 + side
            out[name] = pic(np.minimum(big[y:y + side, x:x + side] / 253.5, 1) * TILE)
    return out
# ───── 기능 그림 78개: 한 장에 6개씩. 물건이 동그라미 밖으로 나온 부분까지 살리고, 동그라미는 여섯 가지 색 중 하나로 고르게 맞춰요 ─────
# 같은 색 칸(index.html의 --t-*)에 놓으면 동그라미가 안 보이고, 어두운 칸에서는 깨끗한 동그라미로 보여요
FUNC = [s.split() for s in ('find compare calc drop wish record', 'pig newcard perf limit oldprice backup', 'rank edit wallet paid due empty', 'instant bill ship pay input remind', 'nocard nowish privacy restore theme faq',
    'additem sortcheap sortname sortdrop editprice history', 'itemprice coupon shipfee pointon cardon total', 'minpay maxcap lastreq lastyes lastno cardout', 'shotpick shotshare shotpaste reading sure unsure',
    'perfon sampleon remindon fontsize themeauto wipe', 'iteminfo gostore bestcombo priceup goaledit goalhit', 'addcart split spread detail monthrec bettercard', 'perfdone needname nodisc unread offline copied')]
TONE = {'sky': '#C0DFFD', 'cream': '#FEEFD7', 'pink': '#FEDAE6', 'lime': '#E5FBCF', 'lav': '#E6DBFD', 'peach': '#FEE6D6'}
hexv = lambda h: np.array([int(h[j:j + 2], 16) for j in (1, 3, 5)], 'float32')
def largest(m, area): lab, k = nd.label(m); return np.isin(lab, [j + 1 for j, v in enumerate(nd.sum(m, lab, range(1, k + 1))) if v > area])
def pieces(a):  # 흰 종이에서 그림 6개를 떼어 내기(왼쪽 위부터)
    H, W = a.shape[:2]; solid = nd.binary_closing(a.min(2) < 244, iterations=2); lab, n = nd.label(nd.binary_dilation(solid, iterations=3)); size = nd.sum(solid, lab, range(1, n + 1)); keep = [i + 1 for i, v in enumerate(size) if v > 20000]; assert len(keep) == 6, len(keep)
    com = {i: nd.center_of_mass(lab == i) for i in keep}; keep.sort(key=lambda i: (com[i][0] > H / 2, com[i][1]))
    for i in keep:
        me = nd.binary_fill_holes((lab == i) & solid); y, x = np.nonzero(me); p = 34; s = np.s_[max(0, y.min() - p):y.max() + p, max(0, x.min() - p):x.max() + p]; yield a[s], me[s]
def disc(A, M):
    sat = A.max(2) - A.min(2); light = (A.min(2) > 170) & (sat > 12) & (sat < 95); past = np.median(A[light], 0); q = largest(np.abs(A - past).max(2) < 16, 300); yy, xx = np.nonzero(q); cx, cy = (xx.min() + xx.max()) / 2, (yy.min() + yy.max()) / 2; r = max(xx.max() - xx.min(), yy.max() - yy.min()) / 2
    T = hexv(min(TONE.values(), key=lambda v: np.abs(hexv(v) - past).sum())); Y, X = np.mgrid[0:A.shape[0], 0:A.shape[1]]; h = np.hypot(X - cx, Y - cy)
    c = (A @ past) / (past @ past); flat = (np.abs(A - c[..., None] * past).max(2) < 17) & (c > .45)  # 바탕(그림자 진 곳 포함)
    grey = (sat < 14) & (A.min(2) > 140); out = h > r - 4                                             # 동그라미 밖: 흰 바탕과 회색 그림자
    obj = np.where(out, M & ~grey, ~flat); obj &= ~((np.abs(h - r) < 8) & (A.min(2) > 200) & (sat < 70)); obj = nd.binary_opening(obj, iterations=2); obj = nd.binary_fill_holes(nd.binary_closing(obj, iterations=3) & (h > r - 40)) | obj; obj = largest(obj, 250); oa = nd.gaussian_filter(obj.astype('float32'), .8)
    core = nd.binary_erosion(obj, iterations=1); ix = nd.distance_transform_edt(~core, return_distances=False, return_indices=True); C = np.where((core | (h < r - 14))[..., None], A, A[ix[0], ix[1]])
    lab, _ = nd.label(flat & (h < r - 2)); edge = np.unique(lab[(h > r - 16) & (h < r - 4) & flat]); cnt = np.bincount(lab.ravel()); back = nd.binary_opening(np.isin(lab, [e for e in edge if e and cnt[e] > 400]), iterations=1)
    near = (np.clip((h - (r - 70)) / 50, 0, 1) * nd.gaussian_filter(back.astype('float32'), 1))[..., None]; dim = np.where(c < .94, np.clip(c / .985, 0, 1), 1.)[..., None]  # 바탕에 이어진 곳만, 가장자리로 갈수록 정한 색으로
    col = A * (1 - near) + T * dim * near; col = np.where((h > r - 14)[..., None], T * dim * (1 - oa[..., None]) + C * oa[..., None], col)
    # 동그라미 테두리에 섞인 색을 그림자로 잘못 보지 않게, 테두리 자리는 바로 바깥의 그림자 값을 써요
    d = np.clip(r - 1.5 - h, 0, 1); sh = np.where(obj, 0, np.clip((253. - A.mean(2)) / 253., 0, 1)); i = nd.distance_transform_edt(h < r + 6, return_distances=False, return_indices=True); sh = nd.gaussian_filter(np.where(out, sh[i[0], i[1]], 0) * nd.binary_dilation(M, iterations=30) * (1 - d), .8); sh[sh < .015] = 0; a1 = np.maximum(d, oa); al = a1 + sh * (1 - a1)
    col = (col * a1[..., None] + np.array([20, 26, 40.]) * (sh * (1 - a1))[..., None]) / np.maximum(al, 1e-3)[..., None]; col = np.where((al < .02)[..., None], T, col)  # 안 보이는 곳도 같은 색으로 둬야, 줄일 때 동그라미 둘레에 선이 안 생겨요
    im = pic(np.dstack([col, al * 255])); bb = im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
    R = int(max(r + 2, *(abs(v) for v in (bb[0] - cx, bb[2] - cx, bb[1] - cy, bb[3] - cy)))); o = Image.new('RGBA', (2 * R, 2 * R), (*map(int, T), 0)); o.paste(im, (round(R - cx), round(R - cy))); return o
def funcs(): return {n: disc(*x) for i, names in enumerate(FUNC, 1) for n, x in zip(names, pieces(src('func-%d' % i)))}
# ───── 카드 한 장: 카드 몸은 밝기만 남기고(앱이 색을 곱해요), 칩은 따로 ─────
def card():
    a = src('card'); body = biggest(nd.binary_closing((a[..., 2] - a[..., 0] >= 4) & (a.mean(2) < 247), iterations=3)); body = nd.gaussian_filter(nd.binary_opening(nd.binary_fill_holes(body), iterations=6).astype('float32'), 4) > .5; chip = nd.binary_fill_holes(nd.binary_closing(biggest(nd.binary_opening((a[..., 2] - a[..., 0] < 7) & nd.binary_erosion(body, iterations=30), iterations=2)), iterations=8)); chip = nd.binary_dilation(chip, iterations=3)
    c, al = soft(body, a); g = c.mean(2); base = np.median(g[nd.binary_erosion(body, iterations=40) & ~chip]); y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]; light = 1 + .06 * np.clip(1 - np.hypot((x - 330) / 900, (y - 250) / 620), 0, 1)
    g = np.where(nd.binary_dilation(chip, iterations=3), base, g); v = np.clip(g / base * .94 * light, 0, 1) * 255; im = rgba(np.dstack([v, v, v]), al); b = im.getchannel('A').getbbox(); cc, ca = soft(chip, np.clip(a * 1.04, 0, 255), 0); return im.crop(b), rgba(cc, ca).crop(b)
# ───── 아이콘: 물건만(같은 파랑 위에 놓으면 원래 그림과 같아요), 흰색 한 가지 모양 ─────
def icon():
    a = src(ICON); d = np.sqrt(((a - BLUE) ** 2).sum(2)); al = np.clip((nd.gaussian_filter(d, .8) - 5) / 16, 0, 1); al *= biggest(nd.binary_dilation(al > .1, iterations=3)); return rgba(a, al)
def glyph(n=1024, gap=.034):
    """알림 아이콘과 '테마 아이콘'용 흰색 한 가지 모양: 기울어진 카드 + 아래 화살표"""
    z = n * 4; new = lambda: Image.new('L', (z, z), 0); P = lambda *v: [(x * z, y * z) for x, y in v]
    def arrow(fat):  # fat만큼 통통하게
        im = new(); q = ImageDraw.Draw(im); w = (.05 + fat) * 2 * z; pts = P((.565, .665), (.785, .665), (.675, .775)); q.polygon(pts, fill=255); q.line(pts + pts[:2], fill=255, width=round(w), joint='curve'); [q.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=255) for x, y in pts]
        q.rounded_rectangle([(.675 - .075 - fat) * z, (.455 - fat) * z, (.675 + .075 + fat) * z, .7 * z], (.05 + fat) * z, fill=255); return im
    card = new(); q = ImageDraw.Draw(card); q.rounded_rectangle([.182 * z, .268 * z, .79 * z, .702 * z], .085 * z, fill=255); q.rounded_rectangle([.262 * z, .375 * z, .41 * z, .5 * z], .034 * z, fill=0); card = card.rotate(11.6, Image.BICUBIC, center=(.486 * z, .485 * z))
    m = np.asarray(card).astype(int) * (np.asarray(arrow(gap)) < 128) // 1; m = np.maximum(m, np.asarray(arrow(0))); al = Image.fromarray(m.astype('uint8')).resize((n, n), Image.LANCZOS); im = Image.new('RGBA', (n, n), (255, 255, 255, 0)); im.putalpha(al); return im
def center(im, size, reach, bg=None):  # 가운데에서 가장 먼 점이 reach(그림 폭의 비율) 안에 들어오게 놓기
    im = crop(im); al = np.asarray(im.getchannel('A')) > 60; y, x = np.nonzero(al); pts = np.stack([x, y], 1)[:: max(1, len(x) // 20000)].astype('float32'); c = np.array([im.width / 2, im.height / 2])
    for _ in range(200): dist = np.hypot(*(pts - c).T); far = pts[dist.argmax()]; c += (far - c) * .02
    k = reach * size / np.hypot(*(pts - c).T).max(); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); o = Image.new('RGBA', (size, size), bg or (0, 0, 0, 0)); o.alpha_composite(im, (round(size / 2 - c[0] * k), round(size / 2 - c[1] * k))); return o

# ───── 앱에 넣기 ─────
SIZE = {**dict.fromkeys('wish pig perf rank drop wallet nocard nowish empty find calc record newcard edit theme paid split goaledit goalhit spread history nodisc'.split(), 280), 'compare': 380}   # 크게 나오는 그림(나머지는 작게, 132)
def main():
    P, F, (body, chip) = products(), funcs(), card(); css, total = [], 0
    def put(rule, im, q):
        nonlocal total
        d = webp(im, q); total += len(d); css.append(rule % ('url(data:image/webp;base64,%s)' % base64.b64encode(d).decode()))
    for n, im in P.items(): put('.p-' + n + '{background-image:%s}', sharp(fit(im, 252, 252)), 82)
    for n, im in F.items(): z = SIZE.get(n, 132); put('.p-' + n + '{background-image:%s}', small(im, z), 70 if z > 200 else 66)
    put(':root{--c3:%s}', fit(body, 330), 80); put(':root{--c3c:%s}', fit(chip, 330), 84)
    p = os.path.join(ROOT, 'index.html'); s = open(p, encoding='utf-8').read(); a = s.index('<style id="pics">\n') + len('<style id="pics">\n'); b = s.index('</style>', a); s = s[:a] + '\n'.join(css) + '\n' + s[b:]; open(p, 'w', encoding='utf-8').write(s); print('그림', len(css), '장', total // 1024, 'KB · index.html', len(s.encode()) // 1024, 'KB')
    # 아이콘: 웹은 받은 그림 그대로, 안드로이드는 물건과 바탕을 따로(폰이 어떤 모양으로 잘라도 물건이 안 잘리게)
    A = os.path.join(ROOT, 'app', 'assets'); full = pic(src(ICON)); fg = icon(); save = lambda im, *n, **k: im.save(os.path.join(*n), optimize=True, **k)
    save(fit(full, 1024, 1024), A, 'icon.png'); [save(fit(full, z, z), ROOT, 'icon-%d.png' % z) for z in (512, 192)]; save(fit(full, 512, 512), ROOT, 'icon-maskable-512.png')
    # Expo가 앱을 만들 때 반투명한 점을 한 번 더 어둡게 해서 그림자 둘레에 선이 생겨요. 그래서 시작 그림과 아이콘은 바탕까지 칠한, 투명한 곳이 없는 그림으로 줘요
    y, x = np.mgrid[0:1024, 0:1024] / 1024; k = 1.05 - .1 * np.clip(np.hypot(x - .35, y - .28), 0, 1)[..., None]; back = pic(BLUE * k); save(back, A, 'adaptive-back.png')
    on = back.convert('RGBA'); on.alpha_composite(center(fg, 1024, .3)); save(on.convert('RGB'), A, 'adaptive-icon.png'); save(center(fg, 660, .5, (*map(int, BLUE), 255)).convert('RGB'), A, 'splash.png'); save(center(glyph(), 1024, .28), A, 'adaptive-mono.png'); save(center(glyph(), 96, .47), A, 'notify.png')
    b = pic(src('store')); w, h = b.size; T = os.path.join(HERE, '..', 'store'); os.makedirs(T, exist_ok=True); hh = round(w * 500 / 1024); save(b.crop((0, (h - hh) // 2 - 6, w, (h - hh) // 2 - 6 + hh)).resize((1024, 500), Image.LANCZOS), T, 'feature-1024x500.png'); ww = round(h * 1200 / 630); save(b.crop(((w - ww) // 2, 0, (w - ww) // 2 + ww, h)).resize((1200, 630), Image.LANCZOS), ROOT, 'og.jpg', quality=88, progressive=True)
if __name__ == '__main__': main()
