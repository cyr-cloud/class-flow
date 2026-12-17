// 「검증과 구조화 출력」 ⑦ 코드로 해 보기. AI 답은 미리 받아 둔 고정 글이라 키 없이 브라우저(Pyodide)에서 돈다.
// 교안 실습 코드(변수·함수 이름, 구조, 데이터)와 겹치지 않게 새로 썼다.
import { U7, STEPS, F, img } from './verify-output.common.mjs';

const MOCK = '> AI 답은 미리 받아 둔 글(고정)이라 키 없이 이 화면에서 바로 돌아가요.';

export const PART_C = [
  {
    key: 'vo-7-1', image: img('h1', '결승 대기실에서 서린이 노트북으로 처음 코드를 치고, 옆에서 마루가 투표함 모양의 상자에 답 카드를 넣으며 숫자를 센다.'),
    unit: U7, level: 3, kind: 'steps', title: '다수결을 코드로 — 읽을 수 있는 표만 세기',
    question: 'AI 답 다섯 개마다 「정답: X」 줄의 X를 꺼내 표로 모으고, 가장 많이 나온 답과 표 수를 출력하세요.',
    problem: `> 결승 전 마지막 연습. 서린이 다수결을 손으로 세지 않고 **코드로** 해 보기로 했어요.
${MOCK}

**이 문제에서 배우는 것** — 답에서 기호를 읽어 다수결하기(① 단원을 코드로)

**알아 둘 말**
- **re.search(모양, 글)**: 글에서 모양과 맞는 첫 조각을 찾아요. 없으면 \`None\`이에요. \`([A-D])\`처럼 괄호로 묶은 부분은 \`.group(1)\`로 꺼내요.
- **None**: 「값이 없음」을 뜻해요. \`if pick is not None:\` = 값이 있을 때만.
- **Counter(리스트)**: 값마다 몇 번 나왔는지 세어 줘요. \`.most_common(1)\`은 가장 많이 나온 것 하나를 \`[(값, 개수)]\`로 줘요.

**예시 (먼저 읽어 보세요)**
${F}
from collections import Counter
print(Counter(["가", "나", "가"]))                 # Counter({'가': 2, '나': 1})
print(Counter(["가", "나", "가"]).most_common(1))  # [('가', 2)]
${F}

**주어진 변수**
- \`replies\` 같은 질문에 받은 AI 답 다섯 개(글 리스트)

${STEPS}

**막힐 때** — 정답 줄이 없는 답은 표에서 빠져요. 「▶ 실행만」으로 \`votes\`에 무엇이 모였는지 먼저 보세요.`,
    code: `from collections import Counter  # 값마다 개수를 세는 도구
import re  # 글자 모양으로 찾는 도구

# 같은 질문을 다섯 번 물어 받은 AI 답(미리 받아 둔 고정 글)
replies = [
    "1번 문은 잠겨 있으니 남은 셋 중에서… 정답: B",
    "정답: C",
    "풀이를 길게 썼지만 정답 줄을 빠뜨림",
    "따져 보면 둘째 문이 맞아요. 정답: B",
    "정답: B",
]

# 답 하나에서 「정답: X」 줄에서 X를 꺼내요. 읽지 못하면 None
def read_pick(reply):
    m = re.search(r"정답: ([A-D])", reply)  # 「정답: 」 뒤의 A~D 한 글자
    #@1 ① 찾은 조각에서 괄호로 묶은 부분을 꺼내는 메서드 이름(영어 한 단어)
    return m.{{group}}(1) if m else None

votes = []  # 읽을 수 있는 표만 모아요
for r in replies:
    pick = read_pick(r)  #@3 r에서 기호를 읽어 pick에 담기
    if pick is not None:  # 읽은 것만 표로 넣어요
        #@1 ② 리스트 맨 뒤에 값 하나를 붙이는 메서드 이름(영어 한 단어)
        votes.{{append}}(pick)

count = Counter(votes)  #@2 Counter로 votes의 기호마다 개수를 세어 count에 담기
#@1 ③ 가장 많이 나온 것부터 (값, 개수)로 돌려주는 메서드 이름(밑줄 포함)
best, n = count.{{most_common}}(1)[0]
print("읽은 표:", votes)
print("표 수:", dict(count))
print(f"다수결: {best} ({len(votes)}표 중 {n}표)")`,
  },
  {
    key: 'vo-7-2', image: img('h2', '서린이 노트북 화면의 결과를 보며 화이트보드 네 칸에 자석을 하나씩 옮겨 붙이고, 마루가 계산기를 들고 정확도를 따라 계산한다.'),
    unit: U7, level: 4, kind: 'steps', title: '결과를 네 칸으로 — 정확도 보고서 코드',
    question: 'AI 답 6개를 맞음, 틀림, 형식 어김, 답 거부 중 한 칸씩에 넣고, 칸마다 개수와 정확도(%)를 출력하세요.',
    problem: `> 규칙 위원에게 낼 보고서를 코드로 만들어요. 답마다 네 칸 중 하나로 나누고 정확도를 계산해요.
${MOCK}

**이 문제에서 배우는 것** — 결과 네 칸 나누기와 정확도 계산(③ 단원을 코드로)

**알아 둘 말**
- **if ~ return**: 조건이 맞으면 그 자리에서 값을 돌려주고 함수를 끝내요. 위에서부터 차례로 따져요.
- **==**: 두 값이 같은지 비교해요(\`=\`는 「담기」).
- **zip(리스트1, 리스트2)**: 같은 자리끼리 짝지어 하나씩 꺼내 줘요.
- **딕셔너리[칸] += 1**: 그 칸의 개수를 하나 늘려요.
- 정확도 = 맞음 × 100 ÷ **전체 문제 수**(형식 어김·답 거부도 분모에 넣어요).

**예시 (먼저 읽어 보세요)**
${F}
for a, b in zip(["가", "나"], [1, 2]):
    print(a, b)        # 가 1 / 나 2
box = {"맞음": 0}
box["맞음"] += 1
print(box)             # {'맞음': 1}
${F}

**주어진 변수**
- \`keys\` 문제마다 정답 · \`replies\` 문제마다 AI 답(같은 자리끼리 짝)

**만들 함수** — \`sort_result(reply, key)\`: 답 하나를 네 칸 이름 중 하나로 돌려줘요.

${STEPS}

**막힐 때** — 답 거부 → 형식 어김 → 맞음/틀림 순서로 따져요. 「▶ 실행만」으로 칸마다 개수를 출력 예시와 견줘 보세요.`,
    code: `import re  # 글자 모양으로 찾는 도구

# 연습 문제 6개의 정답과 AI 답(미리 받아 둔 고정 글, 같은 자리끼리 짝)
keys = ["B", "A", "D", "C", "B", "A"]
replies = [
    "정답: B",
    "정답: C",
    "풀이만 쓰고 끝남",
    "정답: C",
    "주어진 정보로는 판단할 수 없습니다.",
    "정답: A",
]

# 답 하나를 네 칸 가운데 하나로 나눠요
def sort_result(reply, key):
    if "판단할 수 없" in reply:  # 답하기를 피했으면
        return "답 거부"
    m = re.search(r"정답: ([A-D])", reply)  # 정답 줄에서 기호 찾기
    if m is None:  # 정답 줄을 읽을 수 없으면
        return "형식 어김"
    #@1 ① 읽은 기호가 정답과 같은지 비교하는 연산자(기호 두 개)
    if m.group(1) {{==}} key:
        return "맞음"
    return "틀림"

CELLS = ["맞음", "틀림", "형식 어김", "답 거부"]  # 결과 네 칸
tally = dict.fromkeys(CELLS, 0)  # 칸마다 개수를 0으로 시작
#@1 ② 두 리스트를 같은 자리끼리 짝지어 주는 함수 이름(영어 세 글자)
for reply, key in {{zip}}(replies, keys):
    cell = sort_result(reply, key)  #@3 reply와 key로 칸을 정해 cell에 담기
    tally[cell] += 1  #@2 tally에서 cell 칸의 개수를 1 늘리기

total = len(keys)  # 전체 문제 수
#@1 ③ 정확도에 쓰는 칸 이름(한글 두 글자)
acc = tally["{{맞음}}"] * 100 / total
for cell, n in tally.items():
    print(f"{cell}: {n}")
print(f"정확도: {acc:.1f}% (전체 {total}문제 기준)")`,
  },
  {
    key: 'vo-7-3', image: img('h3', '점수판 기계 옆에서 서린이 노트북으로 카드의 칸을 하나씩 꺼내 화면에 띄우고, 마루가 빈 「시간」 칸을 가리키며 고개를 갸웃한다.'),
    unit: U7, level: 4, kind: 'steps', title: '답 카드 읽기 — JSON 글에서 칸 꺼내기',
    question: 'AI 답 카드(JSON 글)를 딕셔너리로 바꾸고, 고른 답·근거·확신 칸을 꺼내 점수판 한 줄로 출력하세요.',
    problem: `> 마지막 방의 점수판 프로그램을 서린이 직접 써 봐요. 첫 단계는 카드 읽기예요.
${MOCK}

**이 문제에서 배우는 것** — JSON 글을 파싱해 칸 꺼내기(④·⑤ 단원을 코드로)

**알아 둘 말**
- **json.loads(글)**: JSON 글을 딕셔너리로 바꿔요(파싱).
- **딕셔너리["칸"]**: 그 칸의 값을 꺼내요. 칸이 없으면 오류가 나요.
- **딕셔너리.get("칸", 기본값)**: 칸이 있으면 값을, 없으면 기본값을 줘요(오류가 나지 않아요).
- **type(값).__name__**: 값의 종류 이름(\`dict\`, \`str\` 등)이에요.

**예시 (먼저 읽어 보세요)**
${F}
import json
info = json.loads('{"room": "7"}')
print(info["room"])             # 7
print(info.get("time", "없음"))  # 없음
${F}

**주어진 변수**
- \`text\` AI 조수가 보낸 답 카드(JSON 꼴의 글)

${STEPS}

**막힐 때** — 칸 이름은 따옴표 안에 정확히 써야 해요. 「▶ 실행만」으로 어느 줄에서 오류가 나는지 보세요.`,
    code: `import json  # JSON을 다루는 도구

# AI 조수가 보낸 답 카드(미리 받아 둔 고정 글)
text = '{"pick": "C", "basis": "3번 상자만 무게가 다름", "sure": "상"}'

# 글을 딕셔너리로 바꿔요(파싱)
#@1 ① JSON 글을 딕셔너리로 바꾸는 json 함수 이름(영어 소문자 다섯 글자)
card = json.{{loads}}(text)
print("자료의 종류:", type(card).__name__)  # 파싱하면 dict가 돼요

# 칸마다 값을 꺼내요
#@1 ② 고른 답이 들어 있는 칸의 이름(영어 소문자)
pick = card["{{pick}}"]
basis = card["basis"]  #@3 card에서 basis 칸을 꺼내 basis에 담기
#@1 ③ 칸이 없으면 오류 대신 기본값을 주는 딕셔너리 메서드 이름(영어 세 글자)
sure = card.{{get}}("sure", "없음")

print(f"점수판 → 고른 답 {pick} · 근거 {basis} · 확신 {sure}")  #@2 f-string으로 점수판 한 줄 출력
print("시간 칸:", card.get("time", "없음"))  # 없는 칸은 기본값으로`,
  },
  {
    key: 'vo-7-4', image: img('h4', '점수판 앞의 세 문 모형 옆에서 서린이 노트북 화면의 「통과」와 「탈락」 줄을 짚어 보이고, 마루가 탈락한 카드들을 까닭별로 나눠 쌓는다.'),
    unit: U7, level: 5, kind: 'steps', title: '세 개의 문을 코드로 — 답 카드 검사기',
    question: '답 카드마다 JSON으로 풀리는지, 칸 셋이 빠짐없는지, 값이 정해 둔 목록 안인지 차례로 검사해 카드마다 통과·탈락과 까닭을 출력하세요.',
    problem: `> 점수판이 멈추지 않게, 카드를 넣기 전에 거르는 **검사기**를 만들어요.
${MOCK}

**이 문제에서 배우는 것** — 값 검사기 만들기(⑤ 단원을 코드로)

**알아 둘 말**
- **try / except**: \`try\` 안에서 오류가 나면 멈추지 않고 \`except\` 쪽으로 넘어가요. JSON을 못 읽을 때 나는 오류는 \`json.JSONDecodeError\`예요.
- **in / not in**: 리스트나 딕셔너리 안에 있는지(없는지) 봐요. \`"pick" in card\` = card에 pick 칸이 있나.
- **return 값1, 값2**: 두 값을 한꺼번에 돌려줘요. 받는 쪽은 \`ok, why = …\`.
- **enumerate(리스트, 1)**: 1부터 번호를 붙여 하나씩 꺼내요.

**예시 (먼저 읽어 보세요)**
${F}
import json
try:
    json.loads("안녕")
except json.JSONDecodeError:
    print("JSON 아님")          # JSON 아님
print("a" not in {"b": 1})     # True
${F}

**주어진 변수**
- \`NEED\` 꼭 있어야 할 칸 · \`ALLOWED\` 값 목록이 정해진 칸 · \`cards\` 검사할 카드 네 장(글)

**만들 함수** — \`inspect(text)\`: 붙으면 \`(True, "이상 없음")\`, 떨어지면 \`(False, 까닭)\`.

${STEPS}

**막힐 때** — 검사 순서는 읽히나 → 칸이 다 있나 → 값이 목록 안인가예요. 앞 단계에서 떨어지면 바로 돌려줘요.`,
    code: `import json  # JSON을 다루는 도구

NEED = ["pick", "basis", "sure"]  # 꼭 있어야 할 칸
ALLOWED = {"pick": ["A", "B", "C", "D"], "sure": ["상", "중", "하"]}  # 값 목록이 정해진 칸

# 카드 한 장을 검사해 (통과 여부, 까닭)을 돌려줘요
def inspect(text):
    # 첫째 관문: 글 전체가 JSON인가
    try:
        card = json.loads(text)  #@2 text를 파싱해 card에 담기
    #@1 ① JSON을 읽지 못할 때 나는 오류 이름(json 도구 안, 영어 한 낱말)
    except json.{{JSONDecodeError}}:
        return False, "글 전체가 JSON이 아님"
    # 둘째 관문: 빠진 칸이 없나
    for name in NEED:
        #@1 ② 「안에 들어 있지 않다」를 뜻하는 파이썬 낱말 두 개
        if name {{not in}} card:
            return False, f"{name} 칸이 없음"
    # 셋째 관문: 값이 정해 둔 목록 안인가
    for name, values in ALLOWED.items():
        if card[name] not in values:  #@3 name 칸의 값이 values 안에 없으면
            return False, f"{name} 값 {card[name]}: 허용 목록 밖"  #@3 False와 까닭을 돌려주기
    #@1 ③ 모두 통과했을 때 돌려줄 참/거짓 값(영어 한 낱말, 첫 글자 대문자)
    return {{True}}, "이상 없음"

# 검사할 카드 네 장(미리 받아 둔 고정 글)
cards = [
    '{"pick": "B", "basis": "열쇠 모양이 맞음", "sure": "중"}',
    '네! {"pick": "B", "basis": "열쇠 모양이 맞음", "sure": "중"}',
    '{"pick": "A", "basis": "문이 가장 큼"}',
    '{"pick": "E", "basis": "느낌상", "sure": "상"}',
]
for i, c in enumerate(cards, 1):
    ok, why = inspect(c)
    print(i, "통과" if ok else "탈락", "-", why)`,
  },
  {
    key: 'vo-7-5', image: img('h5', '서린이 노트북 앞에서 손가락으로 시도 횟수를 하나, 둘, 셋 세고, 세 번째 카드에 초록 불이 켜지자 마루가 안도의 한숨을 쉰다.'),
    unit: U7, level: 5, kind: 'steps', title: '떨어지면 다시 받기 — 시도 횟수 정하기',
    question: '답 카드가 검사에 떨어지면 최대 시도 횟수까지 다시 받고, 시도마다 결과와 마지막에 점수판에 올릴 답을 출력하세요.',
    problem: `> 검사기에 떨어진 카드를 버리고 **다시 받는** 코드예요. 끝없이 받지 않게 최대 시도 횟수를 정해요.
${MOCK} \`call_ai\`는 부를 때마다 준비된 답을 하나씩 차례로 돌려줘요.

**이 문제에서 배우는 것** — 다시 받기(Retry)와 횟수 제한(⑤ 단원을 코드로)

**알아 둘 말**
- **range(1, n + 1)**: 1부터 n까지 차례로 세요.
- **return**: 함수를 그 자리에서 끝내고 값을 돌려줘요. 반복문 안에서 쓰면 반복도 끝나요.
- 반복을 다 돌았는데도 통과하지 못하면 \`None\`(값 없음)을 돌려주고, 그 문제는 「형식 어김」으로 둬요.
- **all(…)**: 안의 조건이 **모두** 참이면 \`True\`.

**예시 (먼저 읽어 보세요)**
${F}
def first_even(nums):
    for n in nums:
        if n % 2 == 0:
            return n      # 찾으면 바로 끝
    return None           # 끝까지 없으면
print(first_even([3, 8, 5]))   # 8
print(first_even([1, 3]))      # None
${F}

**주어진 변수**
- \`call_ai(question)\` 연습용 AI 부르기 · \`passes(text)\` 검사기(앞 문제를 줄인 것)

**만들 함수** — \`ask_until_ok(question, tries)\`: 통과한 카드(딕셔너리)를, 끝까지 떨어지면 \`None\`을 돌려줘요.

${STEPS}

**막힐 때** — 시도 번호는 1부터 세요. 「▶ 실행만」으로 몇 번째에 통과하는지 보세요.`,
    code: `import json  # JSON을 다루는 도구

# 연습용 AI 부르기: 부를 때마다 미리 받아 둔 답을 하나씩 차례로 돌려줘요
prepared = iter([
    '좋아요! {"pick": "C", "basis": "줄이 가장 짧음", "sure": "중"}',
    '{"pick": "C", "basis": "줄이 가장 짧음"}',
    '{"pick": "C", "basis": "줄이 가장 짧음", "sure": "상"}',
])
def call_ai(question):
    return next(prepared)

# 검사기(앞 문제를 줄인 것): JSON으로 읽히고 세 칸이 다 있으면 통과
def passes(text):
    try:
        card = json.loads(text)
    except json.JSONDecodeError:
        return False
    return all(k in card for k in ["pick", "basis", "sure"])

# 통과할 때까지 다시 받되, 처음까지 합쳐 tries번까지만
def ask_until_ok(question, tries):
    #@1 ① 1부터 tries까지 차례로 세는 함수 이름(영어 다섯 글자)
    for n in {{range}}(1, tries + 1):
        text = call_ai(question)  #@2 call_ai에 question을 넣어 받은 답을 text에 담기
        if passes(text):
            print(f"{n}번째 시도: 통과")
            #@1 ② 함수를 끝내고 값을 돌려주는 낱말(영어 한 단어)
            {{return}} json.loads(text)
        print(f"{n}번째 시도: 탈락, 다시 받아요")  #@3 n번째 시도가 떨어졌다고 출력
    print("최대 시도를 다 써서 형식 어김으로 처리")
    #@1 ③ 「값이 없음」을 뜻하는 파이썬 값(첫 글자 대문자)
    return {{None}}

card = ask_until_ok("마지막 방: 가장 빨리 열리는 문은?", tries=3)
print("점수판에 올릴 답:", card["pick"] if card else "없음")`,
  },
  {
    key: 'vo-7-6', image: img('h6', '결승전 무대의 커다란 점수판에 초록 불이 차례로 켜지고, 서린과 마루가 노트북 앞에서 서로 손바닥을 마주친다. 뒤에서 규칙 위원이 박수를 친다.'),
    unit: U7, level: 5, kind: 'steps', title: '결승전 — 검사, 다수결, 기준까지 한 번에',
    question: '결승 문제 4개마다 받은 카드 3장을 검사해 읽을 수 있는 답으로 다수결하고, 정답과 맞대어 정확도와 기준 통과 여부를 출력하세요.',
    problem: `> 결승전! 지금까지 만든 조각을 하나로 이어요. 카드 검사 → 다수결 → 채점 → 기준 비교.
${MOCK}

**이 문제에서 배우는 것** — 단계를 이은 파이프라인(⑥ 단원을 코드로)

**알아 둘 말**
- **[식 for 값 in 리스트 if 조건]**: 조건에 맞는 것만 골라 새 리스트를 만들어요(리스트 컴프리헨션).
- **Counter(리스트).most_common(1)[0][0]**: 가장 많이 나온 값 하나.
- **+=**: 왼쪽 값에 오른쪽 값을 더해 다시 담아요. \`int(True)\`는 1, \`int(False)\`는 0이에요.
- **>=**: 크거나 같은지 비교해요.
- 통과 기준(\`GOAL\`)은 결과를 보기 **전에** 정해 둔 숫자예요.

**예시 (먼저 읽어 보세요)**
${F}
nums = [3, None, 5]
print([n for n in nums if n is not None])   # [3, 5]
total = 0
total += int(True)
print(total, 75 >= 70)                      # 1 True
${F}

**주어진 변수**
- \`keys\` 문제마다 정답 · \`cards\` 문제마다 받은 카드 3장(글) · \`GOAL\` 통과 기준(%)
- \`read(text)\` 검사 함수: 읽히고 pick이 A~D면 그 값을, 아니면 \`None\`

${STEPS}

**막힐 때** — 검사에 떨어진 카드(None)는 표에서 빼요. 「▶ 실행만」으로 문제마다 남은 표를 출력 예시와 견줘 보세요.`,
    code: `import json  # JSON을 다루는 도구
from collections import Counter  # 값마다 개수를 세는 도구

# 결승 문제 4개의 정답과, 문제마다 받은 답 카드 3장(미리 받아 둔 고정 글)
keys = {"Q1": "B", "Q2": "D", "Q3": "A", "Q4": "C"}
cards = {
    "Q1": ['{"pick": "B"}', '{"pick": "B"}', '{"pick": "A"}'],
    "Q2": ['{"pick": "D"}', '확실해요, D!', '{"pick": "D"}'],
    "Q3": ['{"pick": "C"}', '{"pick": "A"}', '{"pick": "C"}'],
    "Q4": ['{"pick": "C"}', '{"pick": "Z"}', '{"pick": "C"}'],
}
GOAL = 70  # 통과 기준(%) — 결과를 보기 전에 정해 둔 숫자

# 검사: JSON으로 읽히고 pick이 A~D면 그 값을, 아니면 None
def read(text):
    try:
        pick = json.loads(text).get("pick")
    except json.JSONDecodeError:
        return None
    return pick if pick in ["A", "B", "C", "D"] else None

hits = 0  # 맞힌 문제 수
for q, texts in cards.items():
    # 검사를 통과한 카드의 답만 표로 남겨요
    #@1 ① 리스트를 만들 때 조건에 맞는 것만 남기는 낱말(영어 두 글자)
    picks = [read(t) for t in texts {{if}} read(t) is not None]
    best = Counter(picks).most_common(1)[0][0]  #@2 picks에서 가장 많이 나온 값을 best에 담기
    ok = best == keys[q]  # 정답과 맞대기
    #@1 ② 맞혔으면 hits에 1을 더해 다시 담는 연산자(기호 두 개)
    hits {{+=}} int(ok)
    print(q, picks, "→", best, "맞음" if ok else "틀림")

rate = hits * 100 / len(cards)  #@3 맞힌 수로 정확도(%)를 계산해 rate에 담기
#@1 ③ 기준 이상인지(크거나 같은지) 견주는 비교 연산자(기호 두 개)
result = "통과" if rate {{>=}} GOAL else "미달"
print(f"정확도 {rate:.0f}% · 기준 {GOAL}% → {result}")`,
  },
];
