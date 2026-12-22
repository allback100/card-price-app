from kit import *
def metal(name, c, r=.32): return mat(name, c, metal=1, rough=r, bump=(9, .05, (1, 26, 1)))
def the_card(**k):
    a = dict(tri='#0D0B08', thick=.46, tri_s=2.15, tri_at=(2.2, -.35), chip_s=1.35, chip_at=(-2.3, .55)); a.update(k); return card(gold(.27), **a)
def fitcam(fill, aspect=1.0, cam=(0, 0, 30), lens=98):
    from models import frame; import models
    return frame(cam, (0, 0, 0), fill, aspect)
def icon(size, spp): reset(size, spp); studio(); catcher(-1.9); the_card(rot=(-15, -13, 9), loc=(0, .05, .5)); fitcam(.84)
def solo(size, spp): reset(size, spp); studio(); the_card(rot=(-15, -13, 9), loc=(0, .05, .5)); fitcam(.94)
def hero(size, spp):
    reset(size, spp, w=int(size * 1.36)); studio(1.05, 1.25, 1.5); g = the_card(rot=(-15, -13, 1), loc=(-.9, -1.1, 1.3)); edge = dict(thick=.4, edge=.075, chipon=False)
    card(metal('navy', '#2F4B8C', .36), rot=(-15, -13, 17), loc=(.1, .35, .1), **edge); card(metal('green', '#136B3E', .36), rot=(-15, -13, 33), loc=(.75, 1.75, -1.1), **edge); fitcam(.97, 1.36)
def banner(size, spp):
    s = reset(size, spp, w=size * 2); studio(1.0, 1.2, 1.2, k=1.35); catcher(-3.2, 90)
    for k in range(-4, 5):
        if k == 0: continue
        a = abs(k); c = metal('d%d' % k, '#2B2E36' if a % 2 else '#33435F', .33); card(c, rot=(-15, -13, 9 - k * 7.5), loc=(k * 4.25, .55 - a * a * .24, -a * .75), thick=.4, edge=.07, chipon=False)
    area((14, 20, 16), (6, 0, 0), 12, 1500, '#DCE4FF', 5); area((26, 2, 7), (8, 0, 0), 3, 900, '#FFE3AE', 14)
    the_card(rot=(-15, -13, 9), loc=(-.25, .3, 2.4)); camera((0, 0, 40), (0, .1, 0), lens=54)
def blank(size, spp, part='card'):  # 색을 입힐 흰 금속 카드(칩 없이)와, 색을 입히지 않을 칩을 같은 자리에서 따로
    s = reset(size, spp, w=int(size * 1.5)); s.view_settings.view_transform = 'Standard'; studio(.62, .8, 1.3); e = card(metal('w', '#FFFFFF', .33), rot=(-15, -13, 9), thick=.46, chipon=part == 'chip', chip_s=1.5, chip_at=(-2.2, .45), edge=.07); fitcam(.96, 1.5)
    for o in s.objects:
        if part == 'chip' and o.type == 'MESH' and o.name.startswith('card'): o.visible_camera = False
def blankchip(size, spp): blank(size, spp, 'chip')
if __name__ == '__main__':
    n, size, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); globals()[n](size, spp); save('b_' + n + (sys.argv[4] if len(sys.argv) > 4 else ''))
