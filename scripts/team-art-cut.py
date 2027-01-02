# 팀 페이지 그림 나누기 (CLS-21). 사용: python scripts/team-art-cut.py generated/team-art
# 마젠타 바탕을 지우고, 붙어 있는 덩어리를 가까운 칸에 모아 아이콘마다 160px webp로 저장한다.
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

W, OUT, SIZE = sys.argv[1], 'public/ui/team', 160
SETS = {
    'stages': (3, 2, [f'stage-{i}' for i in range(1, 7)]),
    'parts': (3, 2, ['members', 'rules', 'links', 'daily', 'docs', 'empty']),
    'icons': (4, 3, [f'icon-{n}' for n in 'puppy kitten bear rabbit penguin fox frog owl rocket star cactus toast'.split()]),
}
board = []
for name, (cols, rows, names) in SETS.items():
    rgb = np.asarray(Image.open(f'{W}/{name}/out.png').convert('RGB')).astype(float)
    h, w = rgb.shape[:2]
    key = np.median(np.concatenate([rgb[:8].reshape(-1, 3), rgb[-8:].reshape(-1, 3)]), axis=0)
    alpha = np.clip((np.linalg.norm(rgb - key, axis=2) - 60) / 90, 0, 1)
    # 가장자리에 섞인 바탕색을 덜어 낸다
    a = np.maximum(alpha, 1e-3)[..., None]
    clean = np.where(alpha[..., None] < 1, np.clip((rgb - key * (1 - a)) / a, 0, 255), rgb)
    lab, n = ndimage.label(ndimage.binary_dilation(alpha > .15, iterations=6))
    boxes, size = ndimage.find_objects(lab), ndimage.sum(alpha > .15, lab, range(1, n + 1))
    cells = {}
    for i, b in enumerate(boxes):
        if size[i] < 150:
            continue
        cy, cx = (b[0].start + b[0].stop) / 2, (b[1].start + b[1].stop) / 2
        cells.setdefault(min(rows - 1, int(cy / h * rows)) * cols + min(cols - 1, int(cx / w * cols)), []).append(i)
    assert len(cells) == len(names), (name, sorted(cells))
    for c, item in enumerate(names):
        mask = np.isin(lab, [i + 1 for i in cells[c]])
        px = np.dstack([clean, np.where(mask, alpha, 0) * 255]).astype('uint8')
        ys, xs = np.nonzero(mask & (alpha > .15))
        edge = ys.min() < 3 or xs.min() < 3 or ys.max() > h - 4 or xs.max() > w - 4
        im = Image.fromarray(px, 'RGBA').crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        im.thumbnail((SIZE - 8, SIZE - 8), Image.LANCZOS)
        sq = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
        sq.paste(im, ((SIZE - im.width) // 2, (SIZE - im.height) // 2))
        sq.save(f'{OUT}/{item}.webp', quality=88, method=6)
        board.append(sq)
        print(item, im.size, '가장자리 닿음' if edge else '', len(cells[c]))
hero = Image.open(f'{W}/hero/out.png').convert('RGB')
hero.thumbnail((960, 960), Image.LANCZOS)
hero.save(f'{OUT}/hero.webp', quality=78, method=6)
print('hero', hero.size)
sheet = Image.new('RGB', (8 * 170, 3 * 170 + 640), '#f0e9e0')
for i, im in enumerate(board):
    sheet.paste(im, (i % 8 * 170 + 5, i // 8 * 170 + 5), im)
sheet.paste(hero, (0, 515))
sheet.save(f'{W}/sheet.png')
