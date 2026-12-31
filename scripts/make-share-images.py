# 탭마다 다른 공유 그림(1200x630)을 만든다. 이미 사이트에 있는 그림과 글만 쓴다.
# 카카오톡은 위아래를 조금 자르므로 글과 얼굴은 가운데 540 높이 안에 둔다. 쓰는 법: python scripts/make-share-images.py
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, H = 1200, 630
INK, SOFT, MOCHA = '#262626', '#554d47', '#855e4c'
def font(size, weight):
    f = ImageFont.truetype('C:/Windows/Fonts/NotoSansKR-VF.ttf', size); f.set_variation_by_name(weight); return f
def pic(path, h, flip=False):
    a = Image.open('public/' + path).convert('RGBA'); a = a.crop(a.getchannel('A').getbbox())
    if flip: a = a.transpose(Image.FLIP_LEFT_RIGHT)
    return a.resize((round(a.width * h / a.height), h), Image.LANCZOS)
def cover(path, x=0.5, y=0.5):
    a = Image.open('public/' + path).convert('RGB'); k = max(W / a.width, H / a.height); a = a.resize((round(a.width * k) + 1, round(a.height * k) + 1), Image.LANCZOS)
    l, t = round((a.width - W) * x), round((a.height - H) * y); return a.crop((l, t, l + W, t + H))
def put(c, a, cx, bottom):
    s = Image.new('RGBA', c.size, (0, 0, 0, 0)); ImageDraw.Draw(s).ellipse((cx - a.width * .38, bottom - 16, cx + a.width * .38, bottom + 14), fill=(60, 40, 20, 70)); c.alpha_composite(s.filter(ImageFilter.GaussianBlur(7))); c.alpha_composite(a, (round(cx - a.width / 2), bottom - a.height))
def words(c, title, line, panel=False):
    d = ImageDraw.Draw(c); size = 92 if len(title) <= 7 else 78
    if panel:
        p = Image.new('RGBA', c.size, (0, 0, 0, 0)); ImageDraw.Draw(p).rounded_rectangle((48, 130, 668, 500), 40, fill=(255, 253, 248, 238)); c.alpha_composite(p)
    x, y = (92, 182) if panel else (84, 176)
    logo = Image.open('public/brand/logo-96.webp').convert('RGBA').resize((56, 56), Image.LANCZOS); c.alpha_composite(logo, (x, y)); d.text((x + 70, y + 28), 'ClassFlow', font=font(34, 'Bold'), fill=MOCHA, anchor='lm')
    d.text((x - 3, y + 142), title, font=font(size, 'Black'), fill=INK, anchor='lm')
    for i, t in enumerate(line.split('\n')): d.text((x, y + 228 + i * 46), t, font=font(33, 'Medium'), fill=SOFT, anchor='lm')
def flat(color, blob):
    c = Image.new('RGBA', (W, H), color); ImageDraw.Draw(c).ellipse((640, 40, 1240, 640), fill=blob); return c
def save(c, name): c.convert('RGB').save(f'public/share/{name}.jpg', quality=88, optimize=True)

c = flat('#faf7f3', '#efe2d8'); put(c, pic('illustrations/teacher.webp', 520), 880, 631); put(c, pic('home/dog.webp', 250), 1085, 600); words(c, '클래스플로우란?', '기능과 사용법을\n한눈에 볼 수 있어요'); save(c, 'about')
c = flat('#f6efe8', '#e6d3c5'); put(c, pic('illustrations/student.webp', 560), 930, 631); words(c, '내 강의실', '듣는 강의와 차시,\n실습 결과가 모여 있어요'); save(c, 'room')
c = cover('ui/trail/meadow.webp').convert('RGBA'); put(c, pic('home/welcome-c2.webp', 400), 860, 580); put(c, pic('home/dog.webp', 270), 1065, 590); words(c, '배움 오솔길', '읽고, 풀고, 한 걸음씩\n이론과 문제를 차근차근', True); save(c, 'practice')
c = cover('home/village.webp', y=.8).filter(ImageFilter.GaussianBlur(3)).convert('RGBA'); put(c, pic('home/yuko.webp', 400), 830, 585); put(c, pic('home/dance-030.webp', 300), 1060, 560); put(c, pic('home/bot.webp', 190), 1000, 280); words(c, '마을', '캐릭터와 같이 공부하는 마을\n친구들과 만나요', True); save(c, 'village')
c = flat('#eef3f7', '#cfe0ec'); put(c, pic('illustrations/teacher.webp', 540), 810, 631); put(c, pic('illustrations/student.webp', 380), 1025, 631); words(c, '실시간 수업', '슬라이드를 함께 보며\n퀴즈에 바로 참여해요'); save(c, 'live')
c = flat('#f3ebe6', '#d9c1b3'); put(c, pic('illustrations/teacher.webp', 565, True), 930, 631); words(c, '내 수업', '수업을 만들고\n차시와 자료를 관리해요'); save(c, 'courses')
c = flat('#fbf3dc', '#f2dc9c'); put(c, pic('home/throne.webp', 480), 930, 585); put(c, pic('home/crown.webp', 105), 930, 135); words(c, '레벨 랭킹', '누가 가장 많이 걸었을까요?\n이번 순위를 확인해요'); save(c, 'ranking')
c = flat('#f3eef7', '#ddd0ea'); put(c, pic('home/dance-011.webp', 300), 710, 520); put(c, pic('home/dance-097.webp', 300), 1085, 520); put(c, pic('home/dance-007.webp', 390), 900, 590); words(c, '내 캐릭터', '캐릭터를 모으고\n옷장을 꾸며 보세요'); save(c, 'characters')
c = flat('#e9edf6', '#c3cfe6'); c.alpha_composite(pic('space/fx/comet.webp', 190), (650, 60)); put(c, pic('home/rare-089.webp', 390), 800, 590); put(c, pic('home/rare-057.webp', 300), 1035, 590); words(c, '서비스 발사대', '우리가 만든 서비스를\n써 보고 도와줘요'); save(c, 'launch')
