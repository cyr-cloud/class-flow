# 빈칸 놀이터 문제은행(PRAC-08, 2026-12-14): 자료실의 파이썬 기초 밖 문제를 PRAC-07 카테고리대로 나눠 담는다.
# 사용자 「다른 문제들도 카테고리마다 분류해서 넣어봐」.
#
# 읽는 것: library-site/dist/data.json(목록) · library-site/dist/materials/<id>.json(본문). 둘 다 git 밖(비공개)이다.
# 만드는 것: content/practice/bank.json(서버 전용 — 정답·해설이 들어 있다) · generated/practice-bank-report.json(뺀 문제 목록)
#
#   python scripts/build-practice-bank.py <library-site/dist 경로>
#
# 넣는 기준
#   - 출처가 「자체 제작」인 문제만. 정답 칸(정답 코드·정답·해설 등 제목)이 있는 실습과 객관식 퀴즈만 넣는다.
#     정답 칸이 없는 따라 하기 안내(설치·단계별 가이드)는 문제가 아니라서 뺀다.
#   - 문제 글에 그림이 있으면 뺀다(그림이 문제의 핵심일 수 있고 사람 검토 전이다). 다만 「출력 예시」 칸의 그림은 지우고 안내만 남긴다. 정답 쪽 그림은 지우고 「(그림 생략)」.
#   - 링크는 글자만 남긴다(노션·드라이브·개인 저장소 주소가 새지 않게). 맨 주소는 지운다. 내려받기 링크·준비 파일 칸도 지운다.
#   - 열쇠·토큰처럼 보이는 글자가 있으면 그 문제는 뺀다.
#   - 제목·머리글·정답 표시의 꾸밈 이모지는 지운다(새 화면 문구 이모지 금지).
import json, re, sys, hashlib, collections
from pathlib import Path

DIST = Path(sys.argv[1] if len(sys.argv) > 1 else 'library-site/dist')
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'content/practice/bank.json'
REPORT = ROOT / 'generated/practice-bank-report.json'

ANSWER_HEAD = re.compile(r'^(#{1,4})\s*[^\n]*?(정답|해설 보기|모범 답|예시 답|답안)[^\n]*$', re.M)
KEY = re.compile(r'(sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{30,}|AIza[0-9A-Za-z_-]{30,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}|xox[bap]-[A-Za-z0-9-]{20,})')
EMOJI = re.compile('[\U0001F000-\U0001FAFF☀-➿⬀-⯿️‍]')
IMG = re.compile(r'!\[[^\]]*\]\([^)]*\)|<img[^>]*>', re.I)

# 대분류 > 과목. 파이썬 기초(3단계)는 기존 화면이 맡고, 여기서는 그 밖 과목만 담는다.
SUBJECTS = [
    ('coding', 'python-more', '파이썬 활용', '3단계로 바꾸지 못한 파이썬 실습 · API · 자동화'),
    ('coding', 'java', '자바 기초', '변수 · 조건 · 반복 · 메서드 · 클래스 · 컬렉션 · Spring'),
    ('coding', 'sql', 'SQL', '조회 · 조건 · 집계 · 결합 · 서브쿼리 · 윈도 함수'),
    ('coding', 'data', '데이터분석', 'Numpy · Pandas · 시각화 · 머신러닝 평가'),
    ('coding', 'web', '웹 개발', 'HTML · CSS · JavaScript · 서버'),
    ('coding', 'llm', 'LLM · Agent', 'LLM 활용 · 에이전트 · RAG'),
    ('coding', 'cloud', '클라우드 · 배포', 'Firebase · AWS · 배포'),
    ('coding', 'git', 'Git · 협업', '버전 관리 · GitHub 협업'),
    ('prompt', 'prompt-work', '업무 문서 · 요약', '요약 · 검토 · 보고서 프롬프트'),
    ('prompt', 'prompt-visual', '디자인 · 이미지', '시각 자료 · 이미지 · 콘텐츠 제작'),
    ('domain', 'manufacturing', '제조 · 반도체', '공정 · 센서 · 불량 · 품질 용어'),
    ('domain', 'marketing', '마케팅', 'GA4 · 광고 · 퍼널 · 고객 분석'),
]
SUBJECT_IDS = {s[1] for s in SUBJECTS}

def subject_of(x, text):
    c = x['category']
    t = f"{x.get('collection','')} {x['title']} {x.get('stageLabel') or ''}"
    if c == 'Java': return 'java'
    if c == 'SQL':
        return 'java' if 'Java' in t else 'sql'
    if c == '데이터분석': return 'data'
    if c == '웹 개발': return 'web'
    if c == 'Agent': return 'llm'
    if c == 'Git·협업': return 'git'
    if c == '클라우드':
        return 'git' if 'Git' in t else 'cloud'
    if c == '마케팅 분석':
        return 'cloud' if 'Firebase' in t and 'Analytics' not in t else 'marketing'
    if c == '파이썬 기초':
        return 'data' if re.search(r'모델|평가지표|교차검증|불량|조정 다이얼', t) else 'python-more'
    if c == 'AI 활용':
        if re.search(r'Google Ads|광고|마케팅', t): return 'marketing'
        if re.search(r'결측치|파생 변수|그룹 집계|데이터 결합|평가지표|교차검증|260814|260819|260821', t): return 'data'
        if re.search(r'공정|센서|불량|리콜|라인|도장|충전|260810|260812', t): return 'manufacturing'
        if re.search(r'시각|이미지|디자인|콘텐츠', t): return 'prompt-visual'
        return 'prompt-work'
    return None

def clean(md):
    md = md.replace('\r\n', '\n')
    md = re.sub(r'^> 출처:[^\n]*\n+', '', md)
    # 준비 파일 칸(내려받기 링크 묶음)은 통째로 지운다
    md = re.sub(r'^## 준비 파일\n.*?(?=^## |\Z)', '', md, flags=re.M | re.S)
    md = re.sub(r'^## 연결된 준비 실습\n.*?(?=^## |\Z)', '', md, flags=re.M | re.S)
    md = re.sub(r'\[([^\]]*)\]\((?:downloads/|\.\.?/)[^)]*\)', r'\1', md)
    md = re.sub(r'(?<!!)\[([^\]]+)\]\([^)]+\)', r'\1', md)  # 링크는 글자만
    md = re.sub(r'<https?://[^>]+>', '', md)
    md = re.sub(r'(?<![\w/"\'`=])https?://(?!(?:localhost|127\.0\.0\.1|example\.com))[^\s)>\]`"\']+', '', md)
    # 강사 개인 배포 주소·저장소 그림 주소·실제 도메인은 예시 주소로(코드 안도 포함)
    md = md.replace('yura-secret-diary', 'my-secret-diary').replace('my-watchlist-yura', 'my-watchlist')  # 강사 실제 Firebase 프로젝트 이름
    md = re.sub(r'(?:https?://)?[\w.-]*yura[\w.-]*\.web\.app', 'my-app.web.app', md)
    md = re.sub(r'https?://(?:lh3\.googleusercontent\.com|firebasestorage\.googleapis\.com)[^\s)\'"`<>]*', 'https://example.com/image.png', md)
    md = re.sub(r'https?://(?:www\.)?youtube\.com[^\s)\'"`<>]*', 'https://example.com/video', md)
    md = re.sub(r'https?://(?:www\.)?heartconnect\.com', 'https://example.com', md)
    md = '\n'.join((EMOJI.sub('', l).replace('  ', ' ') if l.lstrip().startswith(('#', '👉', '🔎', '✅', '💡')) or EMOJI.match(l.lstrip()[:1] or ' ') else l) for l in md.split('\n'))
    md = re.sub(r'\n{3,}', '\n\n', md).strip()
    return md

# 그림(2026-12-14 사용자 「그림 이미 있는거 있잖아」): 자료실 assets에 있는 그림만 쓴다. 외부 주소 그림(남의 사이트)·없는 파일·
# 막힌 그림(blocked-image-hashes.json)·사람이 보고 뺀 그림(scripts/practice-img-rejected.txt)은 쓰지 않는다.
# 쓰는 그림은 webp(긴 변 1400px)로 줄여 content/practice/img/에 두고, 로그인 회원만 /api/practice/bank/img/로 받는다.
import hashlib as _h
IMG_REF = re.compile(r'!\[([^\]]*)\]\(([^)\s]*)[^)]*\)|<img[^>]*src="([^"]+)"[^>]*>', re.I)
IMG_OUT = ROOT / 'content/practice/img'
BLOCKED = set()
_bp = DIST.parent / 'private-import' / 'blocked-image-hashes.json'
if _bp.exists(): BLOCKED = set(json.load(open(_bp, encoding='utf-8')))
_rp = ROOT / 'scripts/practice-img-rejected.txt'
REJECTED = {l.split()[0] for l in _rp.read_text(encoding='utf-8').splitlines() if l.strip() and not l.startswith('#')} if _rp.exists() else set()
USED_IMAGES = {}  # sha -> (원본 경로, 쓰인 곳)

def _image(src, where):
    """쓸 수 있으면 화면 주소, 아니면 None"""
    src = src.split('?')[0].split('#')[0]
    if re.match(r'^[a-z]+:', src, re.I) or not src: return None
    f = (DIST / src).resolve()
    if not f.is_file() or DIST.resolve() not in f.parents: return None
    sha = _h.sha256(f.read_bytes()).hexdigest()
    if sha in BLOCKED or sha[:16] in REJECTED: return None
    USED_IMAGES.setdefault(sha[:16], (f, []))[1].append(where)
    return f'/api/practice/bank/img/{sha[:16]}.webp'

def keep_images(md, where, strict):
    """strict(문제 쪽): 못 쓰는 그림이 하나라도 있으면 None. 정답 쪽: 못 쓰는 그림은 「(그림 생략)」"""
    bad = []
    def rep(m):
        alt, src = (m.group(1) or ''), (m.group(2) or m.group(3) or '')
        url = _image(src, where)
        if url: return f'![{alt or "그림"}]({url})'
        bad.append(src)
        return '(그림 생략)'
    # 코드 블록·`코드` 안의 <img> 는 그림이 아니라 코드라 그대로 둔다
    parts = re.split(r'(```.*?```|`[^`\n]+`)', md, flags=re.S)
    out = ''.join(p if p.startswith('`') else IMG_REF.sub(rep, p) for p in parts)
    return None if (strict and bad) else out

OUTPUT_HEAD = re.compile(r'출력|실행 결과|결과 화면|결과 예시|화면 예시')

def drop_output_images(md):
    """출력 예시 칸의 그림은 문제를 푸는 데 꼭 필요하지 않아 지우고 안내만 남긴다. 그 밖의 그림은 남겨 둔다(아래에서 문제를 뺀다)"""
    out, head = [], ''
    for line in md.split('\n'):
        h = re.match(r'^#{1,4}\s*(.*)$', line)
        if h: head = h.group(1)
        if IMG.search(line) and OUTPUT_HEAD.search(head):
            line = IMG_REF.sub(lambda m: m.group(0) if _image(m.group(2) or m.group(3) or '', 'probe') else '(출력 예시 그림은 생략했어요)', line)
        out.append(line)
    return '\n'.join(out)

def split_answer(md):
    m = ANSWER_HEAD.search(md)
    if not m: return None
    return md[:m.start()].strip(), md[m.end():].strip()

def stable_id(x, n=None):
    h = hashlib.sha1((x['id'] + (f'#{n}' if n is not None else '')).encode()).hexdigest()[:10]
    return f'LB-{h}'

CIRCLE = '①②③④⑤⑥⑦⑧⑨'

def parse_quiz(md):
    """「### Q1. …」 단위로 나눠 ①~④ 보기와 「정답: ③」을 읽는다. 하나라도 못 읽으면 그 문항은 뺀다"""
    out = []
    parts = re.split(r'^###\s*Q(\d+)[.)]?\s*', md, flags=re.M)
    for i in range(1, len(parts) - 1, 2):
        body = parts[i + 1]
        body = re.split(r'^---\s*$|^##\s', body, flags=re.M)[0] if False else body
        head, _, rest = body.partition('\n')
        a = re.search(r'\*\*정답\s*[:：]\s*([①-⑨])\s*\*\*|정답\s*[:：]\s*\**\s*([①-⑨])', rest)
        if not a: continue
        pre, post = rest[:a.start()], rest[a.end():]
        opts = re.findall(r'^\s*[-*]?\s*\**([①-⑨])\**\s*(.+)$', pre, flags=re.M)
        if len(opts) < 2: continue
        letters = [o[0] for o in opts]
        if letters != list(CIRCLE[:len(letters)]): continue
        correct = CIRCLE.index(a.group(1) or a.group(2))
        if correct >= len(opts): continue
        stem = re.sub(r'^\s*[-*]?\s*\**[①-⑨]\**\s*.+$', '', pre, flags=re.M)
        # 원문은 정답 보기에 굵게·✅ 표시가 있다. 화면에 정답이 새지 않게 모두 지운다
        options = [EMOJI.sub('', re.sub(r'\*\*', '', o[1])).strip() for o in opts]
        explain = re.split(r'^---\s*$|^#{2,3}\s', post, flags=re.M)[0].strip()
        out.append({'title': EMOJI.sub('', re.sub(r'\*\*', '', head)).strip(), 'stem': stem.strip(), 'options': options, 'correct': correct, 'explain': explain})
    return out

def parse_single(md):
    """CSS 퀴즈 꼴: 「1. …」 보기 + 「정답: 3)」"""
    a = re.search(r'정답:?\**\s*(\d)\)', md)
    pre = md.split('### 정답', 1)[0]
    opts = re.findall(r'^(\d)\.\s+(.+)$', pre, flags=re.M)
    if not a or len(opts) < 2: return None
    k = int(a.group(1)) - 1
    if not (0 <= k < len(opts)) or [o[0] for o in opts] != [str(i + 1) for i in range(len(opts))]: return None
    stem = re.sub(r'^\d\.\s+.+$', '', pre, flags=re.M).strip()
    explain = re.sub(r'^.*?정답:?\**\s*\d\)[^\n]*\n', '', md.split('### 정답', 1)[1] if '### 정답' in md else '', flags=re.S).strip()
    explain = re.sub(r'^[^\w(]*\**해설:?\**\s*', '', explain).strip().rstrip('-').strip()
    return {'stem': stem, 'options': [o[1].strip() for o in opts], 'correct': k, 'explain': explain}

def main():
    data = json.load(open(DIST / 'data.json', encoding='utf-8'))
    converted = {p['title'] for p in json.load(open(ROOT / 'content/practice/python-basics.json', encoding='utf-8'))['problems']}
    items, skipped = [], collections.Counter()
    skipped_list = []
    def skip(x, why):
        skipped[why] += 1
        skipped_list.append({'code': x.get('code'), 'title': x['title'], 'category': x['category'], 'why': why})
    for x in data:
        if x['tab'] not in ('practice', 'quiz'): skip(x, '문제가 아닌 자료(스킬·참고 사이트)'); continue
        if not str(x.get('origin', '')).startswith('자체 제작'): skip(x, '자체 제작이 아님'); continue
        if x['category'] == '파이썬 기초' and x['title'] in converted: continue  # 이미 3단계로 들어감
        md = json.load(open(DIST / 'materials' / f"{x['id']}.json", encoding='utf-8'))['markdown']
        raw = md
        md = clean(md)
        subject = subject_of(x, md)
        if subject not in SUBJECT_IDS: skip(x, '맞는 과목 없음'); continue
        if KEY.search(raw): skip(x, '열쇠·토큰처럼 보이는 글자'); continue
        quiz_unit = re.sub(r'\s*[—·-]\s*(개념 확인 퀴즈.*|정답·해설)$', '', x.get('collection') or '').strip()
        if not quiz_unit or quiz_unit.startswith('개념 확인') or '설문' in quiz_unit or re.match(r'^\d{6}', quiz_unit): quiz_unit = '개념 확인 퀴즈'
        unit = x.get('stageLabel') or (quiz_unit if x['tab'] == 'quiz' else re.sub(r'\s*—.*$', '', x.get('collection') or '기타'))
        unit = EMOJI.sub('', unit).strip()
        if x['tab'] == 'quiz':
            qs = parse_quiz(md)
            if qs:
                for n, q in enumerate(qs):
                    if IMG.search(''.join(q['options'])): skipped['퀴즈 문항: 보기가 그림'] += 1; continue
                    stem = keep_images(q['stem'], x['title'], True)
                    if stem is None: skipped['퀴즈 문항: 쓸 수 없는 그림'] += 1; continue
                    q['stem'] = stem
                    items.append({'id': stable_id(x, n), 'origin': '자체 제작', 'subject': subject, 'unit': unit, 'kind': 'choice', 'order': (x.get('categoryOrder') or 0) * 100 + n,
                                  'title': EMOJI.sub('', q['title']).strip()[:120], 'problem': q['stem'], 'options': q['options'], 'correct': q['correct'],
                                  'answer': keep_images(q['explain'], x['title'] + ' (정답)', False)})
                continue
            one = parse_single(md)
            if one:
                stem = keep_images(one['stem'], x['title'], True)
                if stem is None: skip(x, '쓸 수 없는 그림(외부 주소·없는 파일·막힌 그림)'); continue
                one['stem'] = stem
                items.append({'id': stable_id(x), 'origin': '자체 제작', 'subject': subject, 'unit': unit, 'kind': 'choice', 'order': (x.get('categoryOrder') or 0) * 100,
                              'title': EMOJI.sub('', x['title']).strip()[:120], 'problem': one['stem'], 'options': one['options'], 'correct': one['correct'],
                              'answer': keep_images(one['explain'], x['title'] + ' (정답)', False)})
                continue
            # 보기를 못 읽은 퀴즈는 읽기 + 정답 보기로(아래)
        parts = split_answer(md)
        if not parts: skip(x, '정답 칸이 없는 따라 하기 안내'); continue
        problem, answer = parts
        problem = drop_output_images(problem)
        if len(problem) < 20 or len(answer) < 5: skip(x, '문제나 정답이 비어 있음'); continue
        problem = keep_images(problem, x['title'], True)
        if problem is None: skip(x, '쓸 수 없는 그림(외부 주소·없는 파일·막힌 그림)'); continue
        items.append({'id': stable_id(x), 'origin': '자체 제작', 'subject': subject, 'unit': unit, 'kind': 'read', 'order': (x.get('categoryOrder') or 0) * 100,
                      'title': EMOJI.sub('', x['title']).strip()[:120], 'problem': problem, 'answer': keep_images(answer, x['title'] + ' (정답)', False)})
    ids = [i['id'] for i in items]
    assert len(ids) == len(set(ids)), 'id 겹침'
    items.sort(key=lambda i: ([s[1] for s in SUBJECTS].index(i['subject']), i['order']))
    for i in items: del i['order']
    OUT.write_text(json.dumps({'version': 1, 'subjects': [{'group': g, 'id': i, 'name': n, 'blurb': b} for g, i, n, b in SUBJECTS], 'items': items}, ensure_ascii=False, indent=1), encoding='utf-8')
    REPORT.parent.mkdir(exist_ok=True)
    REPORT.write_text(json.dumps({'skipped': skipped, 'list': skipped_list}, ensure_ascii=False, indent=1), encoding='utf-8')
    # 실제로 남은 문제에서 쓰는 그림만 만든다
    from PIL import Image
    text = json.dumps(items, ensure_ascii=False)
    IMG_OUT.mkdir(parents=True, exist_ok=True)
    keep = {k for k in USED_IMAGES if f'/img/{k}.webp' in text}
    for old in IMG_OUT.glob('*.webp'):
        if old.stem not in keep: old.unlink()
    total = 0
    for k in sorted(keep):
        dst = IMG_OUT / f'{k}.webp'
        if not dst.exists():
            im = Image.open(USED_IMAGES[k][0]); im.load()
            if im.mode not in ('RGB', 'RGBA'): im = im.convert('RGBA')
            im.thumbnail((1400, 1400))
            im.save(dst, 'WEBP', quality=80, method=6)
        total += dst.stat().st_size
    (ROOT / 'generated').mkdir(exist_ok=True)
    (ROOT / 'generated/practice-img-list.json').write_text(json.dumps({k: {'src': str(USED_IMAGES[k][0]), 'used': sorted(set(USED_IMAGES[k][1]))[:5]} for k in sorted(keep)}, ensure_ascii=False, indent=1), encoding='utf-8')
    print('images', len(keep), total // 1024, 'KB')
    by = collections.Counter((i['subject'], i['kind']) for i in items)
    for s in SUBJECTS:
        print(s[2], {k: v for (sub, k), v in by.items() if sub == s[1]})
    print('total', len(items)); print('skipped', dict(skipped))

main()
