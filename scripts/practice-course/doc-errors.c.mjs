// 「추출 오류 진단」 ⑦ 코드 단원. 표준 라이브러리만 쓰고, AI가 낸 값은 고정값으로 둔다.
import { U7, steps } from './doc-errors.common.mjs';

const MOCK = '여기 나오는 결과값은 AI가 냈다고 치고 미리 적어 둔 값이에요. 그래서 실행할 때마다 똑같이 나와요.';

export const PART_C = [
  steps('7-1', U7, 3, '숫자는 숫자로, 글자는 글자로 비교하기', {
    scene: '지오가 저울 하나와 글자 도장 하나를 양쪽에 두고 물건마다 알맞은 쪽에 올려 보고, 민 반장이 결과를 공책에 받아 적는다.',
    story: ['정답값은 `7.0`, 결과값은 `7`이에요. 글자로 비교하면 다르지만 숫자로는 같아요.', MOCK, '지오: "유형을 보고 비교하는 방법을 바꾸는 함수를 만들어 볼게요."'],
    learn: '데이터 유형에 맞게 정답값과 결과값 비교하기',
    notes: ['**변수**: 값에 붙인 이름이에요. **주석**: `#` 뒤에 적은 설명이라 실행되지 않아요.', '**def 이름(재료):** 여러 번 쓸 일을 함수로 묶어요. **return**은 결과를 돌려줘요.', '**float(글자)**: `"7.0"` 같은 글자를 소수점이 있는 숫자로 바꿔요.', '**A == B**: 두 값이 같으면 참(True)이에요.', '**A if 조건 else B**: 조건이 맞으면 A, 아니면 B를 써요.', '**for a, b in 목록**: 묶음 안의 값을 이름마다 나눠 꺼내요.'],
    ex: 'print("3.0" == "3")                  # False\nprint(float("3.0") == float("3"))    # True\nprint("예" if 5 > 2 else "아니요")    # 예',
    given: ['`cells` 항목 이름, 유형, 정답값, 결과값이 담긴 네 묶음'],
    help: '`float("7.0")`과 `float("7")`을 따로 출력해 보면 같은 숫자가 되는 것을 볼 수 있어요.',
  }, '칸마다 유형에 맞게 비교해 항목 이름과 「맞음」 또는 「틀림」을 출력하세요.',
`cells = [
    ("pH", "Number", "7.0", "7"),
    ("탁도", "Number", "3.5", "35"),
    ("우물 이름", "String", "솔숲 우물", "솔숲 우물"),
    ("사용량 단위", "String", "m³", "m3"),
]

# 글자를 숫자로 바꿔 돌려줘요
def to_number(text):
    #@1 ① 글자를 소수점이 있는 숫자로 바꾸는 함수 이름(영어 다섯 글자)
    return {{float}}(text)

# 유형에 맞게 두 값을 비교해 같은지 돌려줘요
def same(kind, answer, result):
    #@1 ② 숫자로 받는 유형의 이름(영어 여섯 글자, 첫 글자는 대문자)
    if kind == "{{Number}}":
        return to_number(answer) == to_number(result)
    return answer == result

#@1 ③ 하나씩 꺼낼 네 묶음이 담긴 변수 이름
for name, kind, answer, result in {{cells}}:
    ok = same(kind, answer, result)  #@2 same에 유형, 정답값, 결과값을 차례로 넣고 돌려받은 값을 ok에 담기
    mark = "맞음" if ok else "틀림"  #@3 ok가 참이면 「맞음」, 아니면 「틀림」을 mark에 담기
    print(name, mark)  #@3 항목 이름과 mark 출력`),

  steps('7-2', U7, 3, '확인한 칸만 세어 정확도 내기', {
    scene: '민 반장이 아직 확인하지 않은 물병에 천을 덮어 두고, 지오가 덮이지 않은 병만 손가락으로 세어 나간다.',
    story: ['정답값을 아직 넣지 못한 칸이 있어요. 그 칸은 맞았는지 모르니 점수에 넣으면 안 돼요.', '민 반장: "모르는 건 모른다고 두고, 몇 칸을 봤는지도 같이 적어 주게."', MOCK],
    learn: '정확도와 확인 여부를 함께 구하기',
    notes: ['**None**: 값이 없다는 뜻이에요. 여기서는 정답값을 아직 넣지 않은 칸이에요.', '**A is None**: A가 비어 있으면 참이에요.', '**continue**: 이번 것은 건너뛰고 다음 것으로 넘어가요.', '**A += 1**: A에 1을 더해 다시 A에 담아요.', '**len(목록)**: 목록에 든 것의 개수예요. **f"{값}"**: 글 안의 중괄호 자리에 값을 넣어요.', '**round(값, 1)**: 소수 첫째 자리까지 반올림해요.'],
    ex: 'for n in [1, None, 3]:\n    if n is None:\n        continue\n    print(n)          # 1, 3\nprint(round(200 / 3, 1))   # 66.7',
    given: ['`cells` 결과값과 정답값 여덟 묶음. 정답값이 없으면 `None`'],
    help: '`checked`와 `right`를 반복문 안에서 출력해 언제 늘어나는지 보세요.',
  }, '확인한 칸 수와 전체 칸 수, 정확도를 출력하세요.',
`# (결과값, 정답값) 묶음
cells = [
    (14.2, 14.2),
    (0.6, 0.6),
    (0.2, 0.4),
    (7.1, None),
    (41.5, 41.5),
    (24, 2.4),
    (0.5, None),
    (6.9, 6.9),
]

checked = 0  # 정답값과 비교한 칸 수
right = 0    # 맞은 칸 수
for result, answer in cells:
    #@1 ① 값이 없다는 뜻의 말(영어 네 글자, 첫 글자는 대문자)
    if answer is {{None}}:
        #@1 ② 이번 칸을 건너뛰는 말(영어 여덟 글자)
        {{continue}}
    checked += 1  #@3 확인한 칸 수를 1 늘리기
    if result == answer:  #@3 결과값과 정답값이 같으면
        right += 1  #@3 맞은 칸 수를 1 늘리기

#@1 ③ 정확도를 구할 때 나누는 수가 담긴 변수 이름
rate = right / {{checked}} * 100
print(f"확인 여부: {checked}/{len(cells)}칸")
print(f"정확도: {round(rate, 1)}%")  #@2 「정확도: 」 뒤에 rate를 소수 첫째 자리까지 반올림해 %와 함께 출력`),

  steps('7-3', U7, 4, '처음 틀린 노드를 찾는 함수', {
    scene: '지오가 물길을 따라 세워 둔 깃발을 앞에서부터 하나씩 뽑아 보고, 민 반장이 물색이 바뀌는 지점에서 소리쳐 부른다.',
    story: ['값마다 원문, Parse 글자, Extract 값을 적어 뒀어요. 눈으로 비교하던 일을 코드로 옮겨요.', '민 반장: "앞에서부터 보라고 했지. 코드도 그 순서를 지키나?"', MOCK],
    learn: '앞 노드부터 비교하는 순서를 코드로 옮기기',
    notes: ['**딕셔너리**: `{키: 값}` 모양으로 이름과 값을 짝지어 담아요. 이름 쪽을 **키**라고 해요.', '**if … return**: 조건에 맞으면 값을 돌려주고 함수가 그 자리에서 끝나요. 그래서 먼저 적은 조건이 먼저 확인돼요.', '**A != B**: 두 값이 다르면 참이에요.', '**함수(*묶음)**: 묶음에 든 값을 풀어서 재료 자리에 차례로 넣어요.', '**딕셔너리.items()**: 키와 값을 함께 꺼내요.'],
    ex: 'def size(n):\n    if n > 10:\n        return "크다"\n    return "작다"\nprint(size(12), size(3))   # 크다 작다\nprint(max(*[4, 9]))        # 9',
    given: ['`trail` 항목 이름마다 (원문, Parse 글자, Extract 값)'],
    help: '앞 노드인 Parse 글자부터 원문과 비교하고, 같으면 Extract 값을 봐요. 두 조건의 순서를 바꾸면 결과가 어떻게 달라지는지도 해 보세요.',
  }, '항목마다 처음 틀린 노드를 출력하세요. 끝까지 원문과 같으면 틀린 노드가 없다고 알려 주세요.',
`# 항목: (원문, Parse 글자, Extract 값)
trail = {
    "큰샘 탁도": ("3.5", "35", "35"),
    "노천탕 수온": ("41.5", "41.5", "18.0"),
    "버들 pH": ("7.2", "7.2", "7.2"),
    "족욕탕 염소": ("0.4", "0.4", "0.2"),
}

# 원문과 처음으로 달라진 노드 이름을 돌려줘요
def first_wrong(source, parsed, extracted):
    #@1 ① 가장 먼저 원문과 비교할 값이 담긴 변수 이름
    if {{parsed}} != source:
        return "Parse"
    if extracted != source:
        #@1 ② 글자는 맞았는데 고른 값이 틀렸을 때의 노드 이름
        return "{{Extract}}"
    #@1 ③ 틀린 노드가 하나도 없을 때 돌려줄 말(한글 두 글자, 있음의 반대말)
    return "{{없음}}"

for name, values in trail.items():
    node = first_wrong(*values)  #@2 first_wrong에 values를 풀어 넣고 돌려받은 이름을 node에 담기
    print(f"{name}: {node}")  #@3 항목 이름과 노드 이름을 「이름: 노드」 모양으로 출력`),

  steps('7-4', U7, 4, '오류 분류표를 세어 고칠 순서 정하기', {
    scene: '지오가 색 종이를 종류별로 쌓아 높이를 재고, 민 반장이 가장 높은 더미에 손을 얹으며 고개를 끄덕인다.',
    story: ['틀린 값 여섯 개를 분류표에 적었어요. 이제 어디에 몰렸는지 세어요.', '민 반장: "노드별로도 세고, 가장 흔한 원인도 하나 뽑아 주게."'],
    learn: '분류표를 노드별, 원인별로 집계하기',
    notes: ['**메서드**: 값 뒤에 점을 찍어 부르는 함수예요. 아래의 `.most_common()`이 그래요.', '**import**: 파이썬에 들어 있는 도구를 불러와요.', '**Counter(목록)**: 같은 것이 몇 번 나왔는지 세어 줘요. `collections`에 들어 있어요.', '**.most_common(n)**: 많이 나온 순서로 n개를 (이름, 횟수) 묶음의 목록으로 줘요.', '**[row["키"] for row in 목록]**: 줄마다 필요한 것만 꺼내 새 목록을 만들어요.', '**목록[0]**: 목록의 맨 앞 것을 꺼내요. **f"{값:.0f}"**: 소수점 아래를 반올림해 정수로 보여 줘요.'],
    ex: 'from collections import Counter\nc = Counter(["귤", "배", "귤"])\nprint(c["귤"])            # 2\nprint(c.most_common(1))   # [(\'귤\', 2)]',
    given: ['`errors` 틀린 값 여섯 줄. 줄마다 항목, 노드, 원인이 있어요'],
    help: '`causes.most_common(1)`을 먼저 출력해 모양을 보면 왜 `[0]`이 필요한지 알 수 있어요.',
  }, '노드별 오류 수와 비율을 출력하고, 가장 많은 원인과 횟수를 출력하세요.',
`from collections import Counter  # 같은 것끼리 세어 주는 도구

errors = [
    {"항목": "탁도", "노드": "Parse", "원인": "얼룩이 점을 덮음"},
    {"항목": "잔류염소", "노드": "Extract", "원인": "기준 칸 제외가 없음"},
    {"항목": "수온", "노드": "Extract", "원인": "기온 제외가 없음"},
    {"항목": "탁도", "노드": "Extract", "원인": "기준 칸 제외가 없음"},
    {"항목": "단위", "노드": "Parse", "원인": "작은 글자가 뭉개짐"},
    {"항목": "pH", "노드": "Extract", "원인": "기준 칸 제외가 없음"},
]

#@1 ① 처음 틀린 단계가 적힌 자리의 키(한글 두 글자)
nodes = Counter([row["{{노드}}"] for row in errors])
causes = Counter([row["원인"] for row in errors])
#@1 ② 목록에 든 것의 개수를 세는 함수 이름(영어 세 글자)
total = {{len}}(errors)

for node, count in nodes.most_common():
    #@1 ③ 비율을 구하는 나누기 기호(한 글자)
    share = count {{/}} total * 100
    print(f"{node}: {count}건 ({share:.0f}%)")  #@3 노드 이름, 건수, 비율을 「이름: 3건 (50%)」 모양으로 출력

cause, times = causes.most_common(1)[0]  #@2 causes에서 가장 많이 나온 것 하나를 꺼내 cause와 times에 나눠 담기
print(f"먼저 볼 원인: {cause} ({times}건)")  #@3 「먼저 볼 원인: 」 뒤에 원인과 괄호 안 건수 출력`),

  steps('7-5', U7, 5, '고칠 때 본 것과 확인용을 나눠 비교하기', {
    scene: '지오가 묶인 서랍과 열린 서랍의 결과를 양팔에 나눠 들고 비교하고, 민 반장이 두 결과의 차이에 휘파람을 분다.',
    story: ['설정 #3과 #4를 아홉 장으로 비교해요. 다섯 장은 고칠 때 봤고, 네 장은 확인용이에요. 장마다 다섯 칸이에요.', '지오: "합쳐서 평균만 내면 확인용 점수가 묻혀요. 따로 계산할게요."', MOCK],
    learn: '설정 전후의 정확도와 %p 차이를 묶음별로 구하기',
    notes: ['**sum(값 for 줄 in 목록 if 조건)**: 조건에 맞는 줄의 값만 더해요.', '**len([줄 for 줄 in 목록 if 조건])**: 조건에 맞는 줄이 몇 개인지 세요.', '**f"{값:+.1f}"**: 소수 첫째 자리까지 쓰고, 양수 앞에 +를 붙여요.', '%p는 백분율에서 백분율을 뺀 차이예요.'],
    ex: 'rows = [{"반": "가", "점": 3}, {"반": "나", "점": 4}, {"반": "가", "점": 5}]\nprint(sum(r["점"] for r in rows if r["반"] == "가"))   # 8\nprint(f"{12.5:+.1f}")                                 # +12.5',
    given: ['`cases` 검사표마다 묶음 이름과 설정별로 맞은 칸 수', '`CELLS` 검사표 한 장의 칸 수'],
    help: '`rate("확인용", "#3")` 하나만 출력해 13 ÷ 20 × 100이 나오는지 먼저 확인하세요.',
  }, '묶음마다 설정 #3과 #4의 정확도, 그리고 차이를 %p로 출력하세요.',
`CELLS = 5  # 검사표 한 장에서 확인한 칸 수
cases = [
    {"묶음": "고칠 때 봄", "#3": 4, "#4": 5},
    {"묶음": "고칠 때 봄", "#3": 5, "#4": 5},
    {"묶음": "고칠 때 봄", "#3": 4, "#4": 5},
    {"묶음": "고칠 때 봄", "#3": 5, "#4": 5},
    {"묶음": "고칠 때 봄", "#3": 5, "#4": 5},
    {"묶음": "확인용", "#3": 3, "#4": 4},
    {"묶음": "확인용", "#3": 3, "#4": 4},
    {"묶음": "확인용", "#3": 4, "#4": 4},
    {"묶음": "확인용", "#3": 3, "#4": 4},
]

# 한 묶음에서 한 설정의 정확도(%)를 돌려줘요
def rate(group, config):
    #@1 ① 조건에 맞는 값을 모두 더하는 함수 이름(영어 세 글자)
    right = {{sum}}(c[config] for c in cases if c["묶음"] == group)
    #@1 ② 목록의 개수를 세는 함수 이름(영어 세 글자)
    pages = {{len}}([c for c in cases if c["묶음"] == group])
    #@1 ③ 한 장의 칸 수가 담긴 이름(대문자 다섯 글자)
    return right / (pages * {{CELLS}}) * 100

for group in ["고칠 때 봄", "확인용"]:
    before = rate(group, "#3")  #@3 이 묶음에서 설정 #3의 정확도를 before에 담기
    after = rate(group, "#4")  #@3 이 묶음에서 설정 #4의 정확도를 after에 담기
    diff = after - before  #@2 after에서 before를 뺀 차이를 diff에 담기
    print(f"{group}: {before:.1f}% → {after:.1f}% ({diff:+.1f}%p)")  #@3 묶음 이름, 전후 정확도, 차이를 출력`),

  steps('7-6', U7, 5, '경고를 믿어도 될까, 네 묶음으로 세기', {
    scene: '분필로 그린 네모 네 칸에 조약돌이 가득하고, 지오가 마지막 돌을 놓자 민 반장이 밀짚모자를 하늘로 던지며 기뻐한다.',
    story: ['칸마다 경고가 있었는지, 원문과 달랐는지를 적어 뒀어요. 이 기록으로 경고가 얼마나 도움이 되는지 재요.', '민 반장: "경고가 하나도 없는 달도 있을 텐데, 그때 코드가 멈추면 곤란하네."', MOCK],
    learn: '네 묶음 집계와 두 비율을 안전하게 계산하기',
    notes: ['**(A, B)**: 값 두 개를 한 묶음으로 만들어요. `Counter`는 이 묶음끼리도 세어 줘요.', '한 번도 나오지 않은 묶음을 `Counter`에서 꺼내면 0이에요.', '**not A**: A가 비었거나 0이면 참이에요. 0으로 나누기 전에 확인할 때 써요.', '틀린 칸으로 나누면 재현율, 경고 칸으로 나누면 정밀도예요.'],
    ex: 'from collections import Counter\nc = Counter([(True, False), (True, False), (False, False)])\nprint(c[(True, False)])   # 2\nprint(c[(True, True)])    # 0\nprint(not 0)              # True',
    given: ['`cells` 칸 열두 개의 (경고가 있었나, 틀렸나)'],
    help: '`box`를 그대로 출력해 네 묶음의 개수를 먼저 보세요. 합이 12면 빠진 칸이 없어요.',
  }, '네 묶음의 합계, 틀린 칸 가운데 경고 비율, 경고 칸 가운데 틀린 비율을 출력하세요.',
`from collections import Counter

# (경고가 있었나, 틀렸나)
cells = [
    (True, True), (False, False), (True, False), (False, False),
    (False, True), (True, True), (False, False), (True, True),
    (False, False), (True, False), (False, False), (False, False),
]

box = Counter(cells)
#@1 ① 경고가 있고 틀린 칸: 틀렸나 자리에 넣을 값(영어 네 글자)
hit = box[(True, {{True}})]
false_alarm = box[(True, False)]  # 경고가 있었지만 맞은 칸
#@1 ② 경고가 없었는데 틀린 칸: 경고 자리에 넣을 값(영어 다섯 글자)
missed = box[({{False}}, True)]

# part가 whole의 몇 %인지 글자로 돌려줘요
def percent(part, whole):
    #@1 ③ 0이면 참이 되게 하는 말(영어 세 글자)
    if {{not}} whole:
        return "계산할 수 없음"
    return f"{part / whole * 100:.0f}%"

print("합계:", sum(box.values()))
recall = percent(hit, hit + missed)  #@2 percent로 hit가 틀린 칸 전체의 몇 %인지 구해 recall에 담기
precision = percent(hit, hit + false_alarm)  #@3 percent로 hit가 경고 칸 전체의 몇 %인지 구해 precision에 담기
print("틀린 칸 가운데 경고:", recall)  #@3 「틀린 칸 가운데 경고:」와 recall 출력
print("경고 칸 가운데 틀림:", precision)  #@3 「경고 칸 가운데 틀림:」과 precision 출력
print("경고가 없는 달:", percent(0, 0))`),
];
