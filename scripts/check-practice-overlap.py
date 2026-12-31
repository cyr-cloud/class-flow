#!/usr/bin/env python
# PRAC-46: 새 과목 글이 교안 문장과 겹치는지(한글만 이어서 13글자 이상), 금지 낱말, 정답 보기 길이를 본다. 저장하지 않는다.
#   node scripts/build-practice-course.mjs ../bigbun-practice --only=<과목> --solve
#   python -X utf8 scripts/check-practice-overlap.py <과목> <교안 프로젝트 폴더> <일자 앞이름, 예 w04-d2>
import glob, json, re, sys
sub, P, day = sys.argv[1:4]
D = json.load(open(f'generated/solve-{sub}.json', encoding='utf-8'))
src = ''.join(open(f, encoding='utf-8').read() + '\n' for g in ('02-slides', '03-guides', '04-handout') for f in glob.glob(f'{P}/{g}/{day}*/*.md'))
for f in glob.glob(f'{P}/03-guides/{day}*/*.ipynb'):
    src += '\n'.join(''.join(c['source']) for c in json.load(open(f, encoding='utf-8'))['cells']) + '\n'
ko = lambda s: re.sub(r'[^가-힣]', '', s)
S, K = ko(src), 13
idx = {S[i:i + K] for i in range(len(S) - K)}
BAD = re.compile(r'까닭|갈래|단추|꼴|견주|오전|오후|아침|점심|저녁|수업|강의|교안|주차|·|꼭 |반드시|IMPORTANT')
for x in D['items'] + D['theory']:
    t = '\n'.join(v if isinstance(v, str) else '\n'.join(map(str, v)) for k, v in x.items() if k in ('problem', 'answer', 'options', 'why', 'cards', 'left', 'right', 'lines', 'hint', 'blankHint', 'label', 'body', 'title', 'unit'))
    if x.get('step'): t += '\n' + x['step']['solution'] + '\n' + x['step']['blankCode']
    for m in BAD.finditer(t): print('낱말', x['title'][:20], '|', t[max(0, m.start() - 12):m.end() + 8].replace('\n', ' '))
    for line in t.split('\n'):
        q, i = ko(line), 0
        while i <= len(q) - K:
            if q[i:i + K] in idx:
                j = i + K
                while j < len(q) and q[j - K + 1:j + 1] in idx: j += 1
                print('겹침', x['title'][:20], '|', q[i:j]); i = j
            else: i += 1
pk = [x for x in D['items'] if x['kind'] == 'pick']
L = lambda s: len(re.sub(r'\s', '', s))
print('고르기', len(pk), '정답이 가장 긴 것', sum(L(x['options'][x['correct'][0]]) == max(map(L, x['options'])) for x in pk), '정답 자리', [x['correct'][0] + 1 for x in pk])
print('난이도', [x['level'] for x in D['items']], '겹침 기준 글자', len(S))
