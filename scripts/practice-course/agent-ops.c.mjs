// 「에이전트 점검과 운영」 ⑦ 코드로 해 보기. 태엽의 답과 기록을 고정 값으로 두어 키 없이 브라우저(Pyodide)에서 돈다.
import { U7, steps } from './agent-ops.common.mjs';

const MOCK = '태엽의 답은 미리 적어 둔 예시라, 가입이나 연결 없이 이 화면에서 바로 돌아가요.';

export const PART_C = [
  steps('7-1', U7, 3, '답에서 판정을 꺼내 채점하기', {
    scene: '하율이 키보드를 두드리고, 화면에서 튀어나온 집게 팔이 긴 종이에서 한 조각만 쏙 집어내자 노 감독이 신기한 듯 턱을 만진다.',
    story: ['태엽의 답은 여러 줄이에요. 여기서 판정 글자만 꺼내 정답과 비교하는 평가기를 만들어요.', MOCK, '하율: "콩의 답에는 「판정:」 줄이 없어요. 이럴 때도 멈추지 않게 해야죠."'],
    learn: '완전 일치 평가기를 코드로 만들기',
    notes: ['**글자.splitlines()**: 여러 줄로 된 글자를 한 줄씩 나눈 리스트로 줘요. 글자 속 `\\n`은 줄을 바꾸라는 표시예요.', '**글자.startswith("말")**: 그 말로 시작하면 참이에요.', '**글자.replace("가", "나")**: 「가」를 「나」로 바꿔요. 빈 글자 `""`로 바꾸면 지워져요.', '**글자.strip()**: 앞뒤의 빈칸을 지워요.', '**return 값**: 함수가 일을 끝내고 그 값을 부른 쪽에 돌려줘요.'],
    ex: 'line = "이름: 번개"\nprint(line.startswith("이름:"))            # True\nprint(line.replace("이름:", "").strip())   # 번개',
    given: ['`cases` 로봇 이름, 정답, 태엽의 답 세 건'],
    help: '「▶ 실행만」으로 `splitlines()`의 결과를 먼저 출력해 보면 한 줄씩 나뉜 모습이 보여요.',
  }, '답마다 판정을 꺼내 정답과 비교하고, 맞음이나 틀림과 함께 한 줄씩 출력하세요.',
`cases = [
    ("번개", "출전", "판정: 출전\\n근거: 모든 값이 기준 안"),
    ("도토리", "정비", "판정: 출전\\n근거: 배터리가 넉넉함"),
    ("콩", "출전", "살펴보니 내보내도 괜찮겠어요"),
]

# 답에서 「판정:」 뒤의 글자를 꺼내요. 없으면 「읽지 못함」이에요
def read_verdict(answer):
    for line in answer.splitlines():
        #@1 ① 그 말로 시작하는지 알려 주는 메서드 이름(영어 열 글자)
        if line.{{startswith}}("판정:"):
            #@1 ② 꺼낸 판정을 함수 밖으로 돌려주는 낱말(영어 여섯 글자)
            {{return}} line.replace("판정:", "").strip()
    return "읽지 못함"

for name, answer_key, answer in cases:
    verdict = read_verdict(answer)  #@2 read_verdict로 answer에서 판정을 꺼내 verdict에 담기
    #@1 ③ 두 글자가 같은지 보는 기호(두 글자)
    mark = "맞음" if verdict {{==}} answer_key else "틀림"
    print(name, verdict, mark)  #@3 이름, 판정, 맞음이나 틀림 출력`),

  steps('7-2', U7, 3, '유형별로 맞힌 수 세기', {
    scene: '하율이 색깔별 유리병 세 개에 구슬을 하나씩 떨어뜨리고, 노 감독이 한 병만 유난히 비어 있는 것을 보고 손으로 가리킨다.',
    story: ['여덟 건의 채점이 끝났어요. 이제 어느 유형에서 많이 틀렸는지 모아 봐요.', '노 감독: "전체만 보면 몰라. 어디서 지는지를 봐야지."'],
    learn: '결과표를 유형별로 모아 세기',
    notes: ['**딕셔너리.setdefault(이름, 값)**: 그 이름이 없을 때만 값을 넣고, 들어 있는 값을 돌려줘요.', '**리스트[0] += 1**: 리스트의 맨 앞 값에 1을 더해요. 번호는 0부터 세요.', '`True`를 더하면 1, `False`를 더하면 0이 더해져요.', '**sum(묶음)**: 묶음에 든 값을 모두 더해요.'],
    ex: 'box = {}\nbox.setdefault("공", [0, 0])\nbox["공"][0] += True\nbox["공"][1] += 1\nprint(box)   # {\'공\': [1, 1]}',
    given: ['`rows` 유형과 맞음(True/False) 여덟 건'],
    help: '반복문 안에서 `counts`를 출력해 보면 한 건씩 쌓이는 모습이 보여요.',
  }, '유형마다 「맞힌 수 / 전체 수」를 출력하고, 마지막에 전체를 출력하세요.',
`rows = [
    ("정상", True), ("정상", True), ("정상", True),
    ("변형", True), ("변형", True),
    ("예외", False), ("예외", False), ("예외", False),
]

counts = {}  # 유형: [맞힌 수, 전체 수]
for kind, ok in rows:
    #@1 ① 유형이 처음 나왔을 때만 [0, 0]을 넣는 메서드 이름(영어 열 글자)
    counts.{{setdefault}}(kind, [0, 0])
    #@1 ② 맞음(True)을 더해 맞힌 수를 늘릴 이름(영어 두 글자)
    counts[kind][0] += {{ok}}
    counts[kind][1] += 1  #@2 counts[kind]의 전체 수(1번)에 1 더하기

for kind, (right, total) in counts.items():
    print(f"{kind}: {right} / {total}")

#@1 ③ 여러 값을 한꺼번에 더하는 함수 이름(영어 세 글자)
right_all = {{sum}}(ok for kind, ok in rows)
print(f"전체: {right_all} / {len(rows)}")  #@3 전체 맞힌 수와 전체 건수 출력`),

  steps('7-3', U7, 4, '토큰으로 비용 계산하기', {
    scene: '하율이 동전 자루 두 개를 양팔 저울에 올리자 한쪽이 푹 내려가고, 노 감독이 구단 지갑을 가슴에 끌어안는다.',
    story: ['점검 기록을 통째로 돌려주는 도구와 필요한 것만 걸러 주는 도구, 둘의 비용을 비교해요.', '요금은 연습하려고 지어낸 값이에요. 실제로는 쓰는 모델의 공식 요금표를 봐요.', '하율: "모델을 부를 때마다 쓴 토큰이 기록에 남아 있어요. 다 더하면 돼요."'],
    learn: '호출마다 쌓인 토큰을 더해 비용으로 바꾸기',
    notes: ['**calls**에는 모델을 한 번 부를 때마다 (입력 토큰, 출력 토큰)이 한 묶음씩 들어 있어요.', '요금이 100만 토큰당 얼마인지 정해져 있어서, 곱한 뒤 `1_000_000`으로 나눠요. 밑줄은 숫자를 읽기 쉽게 끊는 표시예요.', '**f"{값:.2f}"**: 소수점 아래 두 자리까지 보여 줘요. **f"{값:,}"**: 세 자리마다 쉼표를 찍어요.', '**len(리스트)**: 리스트에 든 것이 몇 개인지 세어요. **sum(묶음)**은 모두 더해요.'],
    ex: 'calls = [(100, 10), (200, 20)]\nprint(sum(i for i, o in calls))   # 300\nprint(f"{1.5:.2f} {12000:,}")     # 1.50 12,000',
    given: ['`PRICE_IN`, `PRICE_OUT` 100만 토큰당 요금(원)', '`runs` 도구를 두 가지로 바꿔 실행한 기록'],
    help: '입력 토큰 합계만 먼저 출력해서 손으로 더한 값과 맞는지 보세요.',
  }, '실행마다 호출 수, 입력 토큰, 출력 토큰, 비용을 한 줄로 출력하세요.',
`PRICE_IN = 200   # 입력 100만 토큰당 요금(지어낸 값)
PRICE_OUT = 800  # 출력 100만 토큰당 요금(지어낸 값)

runs = {
    "통째로": [(900, 60), (4600, 90), (4800, 150)],
    "걸러서": [(900, 60), (1100, 90), (1300, 150)],
}

# 입력과 출력 토큰으로 비용(원)을 구해요
def cost(tok_in, tok_out):
    #@1 ① 입력 토큰에 곱할 요금의 이름
    return (tok_in * {{PRICE_IN}} + tok_out * PRICE_OUT) / 1_000_000

for name, calls in runs.items():
    tok_in = sum(i for i, o in calls)
    #@1 ② 출력 토큰을 가리키는 이름(영어 한 글자)
    tok_out = sum({{o}} for i, o in calls)
    won = cost(tok_in, tok_out)  #@2 cost에 입력과 출력 토큰을 넣어 won에 담기
    #@1 ③ 모델을 부른 횟수, 곧 calls의 개수를 세는 함수 이름(영어 세 글자)
    n = {{len}}(calls)
    print(f"{name}: 호출 {n}번, 입력 {tok_in:,}, 출력 {tok_out:,}, {won:.2f}원")  #@3 이름, 호출 수, 입력, 출력, 비용 출력`),

  steps('7-4', U7, 4, 'assert로 도구 검사하기', {
    scene: '하율이 작은 검사대 네 개를 줄지어 세우고 로봇 부품을 올리자 초록 불이 하나씩 켜지고, 마지막 검사대에서만 빨간 불이 들어와 노 감독이 벌떡 일어난다.',
    story: ['뛴 시간을 더하는 도구를 검사해요. 그리고 「출전으로 답한 건은 점검 기록을 조회했나」도 남은 기록으로 검사해요.', '실제로는 pytest가 `test_` 함수를 찾아 실행해 줘요. 여기서는 그 원리를 짧은 반복문으로 따라 해요.', '노 감독: "기록 하나는 일부러 이상한 걸 넣어 뒀다며? 잡아내는지 보자고."'],
    learn: '검사 함수를 만들고 통과와 실패를 세기',
    notes: ['**sum(묶음)**: 묶음에 든 값을 모두 더해요. 더할 것이 하나도 없으면 합은 0이에요.', '**assert 조건**: 조건이 거짓이면 `AssertionError`를 내요.', '**try / except 오류이름**: try 안에서 그 오류가 나면 멈추지 않고 except로 넘어가요.', '**값 in 리스트**: 리스트 안에 그 값이 있으면 참이에요.', '**함수.__name__**: 함수의 이름을 글자로 줘요. 함수도 리스트에 담아 하나씩 꺼내 실행할 수 있어요.'],
    ex: 'def test_add():\n    assert 1 + 1 == 3\n\ntry:\n    test_add()\nexcept AssertionError:\n    print(test_add.__name__, "실패")   # test_add 실패',
    given: ['`GAMES` 경기마다 뛴 시간', '`LOGS` 태엽이 판정하며 남긴 기록'],
    help: '실패가 하나 나오는 것이 맞아요. `LOGS`에서 조회 없이 출전을 답한 기록을 찾아보세요.',
  }, '검사 세 개를 실행해 통과와 실패를 한 줄씩 출력하고, 마지막에 개수를 출력하세요.',
`GAMES = [("번개", 30), ("깡통", 45), ("번개", 25)]
LOGS = [
    {"로봇": "번개", "판정": "출전", "도구": ["점검 기록", "뛴 시간"]},
    {"로봇": "두부", "판정": "출전", "도구": []},
]

# 그 로봇이 뛴 시간을 모두 더해요
def play_minutes(name):
    return sum(m for robot, m in GAMES if robot == name)

def test_two_games():
    #@1 ① 조건이 거짓이면 오류를 내는 낱말(영어 여섯 글자)
    {{assert}} play_minutes("번개") == 55

def test_not_played():
    #@1 ② 명단에는 있지만 아직 안 뛴 솔방울의 합계(숫자 하나)
    assert play_minutes("솔방울") == {{0}}

def test_checked_before_go():
    for log in LOGS:
        if log["판정"] == "출전":
            assert "점검 기록" in log["도구"]  #@2 log의 도구 안에 「점검 기록」이 있는지 확인하기

passed = failed = 0
for test in [test_two_games, test_not_played, test_checked_before_go]:
    try:
        test()
        passed += 1
        print(test.__name__, "통과")
    #@1 ③ 조건이 거짓일 때 나는 오류의 이름
    except {{AssertionError}}:
        failed += 1
        print(test.__name__, "실패")

print(f"{failed} failed, {passed} passed")  #@3 실패 수와 통과 수를 「N failed, N passed」로 출력`),

  steps('7-5', U7, 5, '다시 부르기와 호출 제한', {
    scene: '하율이 문을 두 번 두드려 열린 문으로 들어가지만, 그 옆에서는 노 감독이 표가 떨어진 매표소 앞에서 두 손을 들어 보인다.',
    story: ['가끔 멈추는 재고 시스템을 흉내 내서, 다시 부르기와 호출 제한을 직접 만들어요.', '실제로는 LangChain의 `ToolRetryMiddleware`와 `ToolCallLimitMiddleware`가 이 일을 해 줘요. 기다리는 시간은 진짜로 멈추지 않고 글자로만 보여 줘요.', '하율: "제한에 걸리면 도구를 부르지 않고, 막혔다고 알려 줘요."'],
    learn: '재시도와 호출 제한의 원리를 코드로 확인하기',
    notes: ['**TimeoutError**: 기다려도 응답이 없을 때 나는 오류예요. **raise**는 오류를 일부러 내는 낱말이에요.', '**range(횟수)**: 0부터 그 횟수만큼 번호를 만들어요. `range(3)`은 0, 1, 2예요.', '**2 ** 번호**: 2를 그 번호만큼 곱해요. `2 ** 0`은 1, `2 ** 1`은 2예요.', '**리스트.pop(0)**: 리스트의 맨 앞 값을 꺼내고 지워요. 「오류」와 「정상」을 차례로 꺼내 쓰려고 넣었어요.', '여기서는 모델이 부탁한 횟수만 세고, 다시 부르기는 세지 않아요.'],
    ex: 'signs = ["오류", "정상"]\nprint(signs.pop(0), signs)   # 오류 [\'정상\']\nfor i in range(3):\n    print(i, 2 ** i)         # 0 1 / 1 2 / 2 4',
    given: ['`replies` 부품마다 시스템이 차례로 보일 반응', '`MAX_RETRIES` 다시 부르는 횟수', '`RUN_LIMIT` 도구를 부탁할 수 있는 횟수'],
    help: '바퀴는 두 번 만에 성공하고, 배터리는 세 번 모두 실패해요. `range` 안의 숫자가 전체 시도 수와 같은지 보세요.',
  }, '부품 세 가지를 차례로 조회해 결과를 출력하고, 제한을 넘은 조회는 막혔다고 출력하세요.',
`MAX_RETRIES = 2  # 실패한 뒤 다시 부르는 횟수
RUN_LIMIT = 2    # 도구를 부탁할 수 있는 횟수
replies = {
    "바퀴": ["오류", "정상"],
    "배터리": ["오류", "오류", "오류"],
    "나사": ["정상"],
}

# 가끔 멈추는 재고 시스템을 흉내 내요
def stock(part):
    if replies[part].pop(0) == "오류":
        raise TimeoutError
    return f"{part} 재고 있음"

# 실패하면 기다렸다가 다시 불러요
def call_with_retry(part):
    #@1 ① 처음 한 번까지 더한 전체 시도 수가 되도록 더할 숫자
    for i in range(MAX_RETRIES + {{1}}):
        try:
            return stock(part)
        #@1 ② 응답이 없을 때 나는 오류의 이름
        except {{TimeoutError}}:
            if i < MAX_RETRIES:
                print(f"  {part}: {2 ** i}초 기다림")
    return f"{part} 조회 실패, 보류"

used = 0
for part in replies:
    #@1 ③ 이미 부탁한 횟수가 제한에 닿았는지 볼 이름
    if used >= {{RUN_LIMIT}}:
        print(f"{part} 조회 막힘(제한 {RUN_LIMIT}번)")
        continue  # 아래 줄을 건너뛰고 다음 부품으로 넘어가요
    used += 1
    result = call_with_retry(part)  #@2 call_with_retry로 part를 조회해 result에 담기
    print(result)  #@3 조회 결과 출력`),

  steps('7-6', U7, 5, '명세서와 통과선 검사하기', {
    scene: '하율이 완성된 명세서를 높이 들어 창문 빛에 비춰 보고, 노 감독이 경기장 문의 열쇠를 건네려고 손을 내민다.',
    story: ['마지막으로 명세서에 빠진 항목이 없는지, 어느 지시문이 통과선을 넘는지 코드로 확인해요.', '노 감독: "종이 한 장과 숫자만 보고 켤 수 있으면 합격이다."', '하율: "일부러 한 항목을 비워 둔 초안도 넣었어요. 잡아내는지 봐요!"'],
    learn: '빠진 항목과 통과선을 코드로 확인하기',
    notes: ['**딕셔너리.get(이름)**: 그 이름의 값을 줘요. 없으면 오류 대신 `None`을 줘요. `None`과 빈 글자, 빈 리스트는 `not`을 붙이면 참이 돼요.', '**all(조건 for …)**: 조건이 하나도 빠짐없이 참이면 참이에요.', '**[값 for 값 in 묶음 if 조건]**: 조건에 맞는 것만 모아 리스트로 만들어요.', '**", ".join(리스트)**: 글자들을 쉼표로 이어 붙여요.'],
    ex: 'card = {"이름": "번개", "별명": ""}\nprint([k for k in ["이름", "별명", "나이"] if not card.get(k)])   # [\'별명\', \'나이\']\nprint(all(s >= 3 for s in [3, 5]), all(s >= 3 for s in [2, 5]))   # True False',
    given: ['`FIELDS` 명세서에 있어야 할 항목', '`spec` 하율의 초안', '`scores` 지시문마다 두 열에서 맞힌 수', '`PASS_LINE` 열마다 넘어야 할 맞힌 수'],
    help: '`all` 안의 조건을 지시문 하나로만 먼저 출력해 보면 어느 열에서 걸리는지 알 수 있어요.',
  }, '빠진 항목을 출력하고, 지시문마다 통과나 막힘을 출력한 뒤, 통과한 지시문을 모아 출력하세요.',
`FIELDS = ["목표", "도구", "상태", "안전장치", "통과 기준"]
spec = {
    "목표": "로봇마다 출전, 정비, 보류를 판정한다",
    "도구": ["점검 기록", "뛴 시간", "부품 재고"],
    "상태": "나눈 대화와 조회한 기록",
    "안전장치": "",
    "통과 기준": "두 열 모두 8건 중 7건 이상",
}

PASS_LINE = 7
scores = {
    "가": {"판정": 5, "빠진 칸": 8},
    "나": {"판정": 8, "빠진 칸": 6},
    "다": {"판정": 7, "빠진 칸": 7},
}

#@1 ① 값이 비었거나 없을 때 참이 되게 하는 낱말(영어 세 글자)
missing = [f for f in FIELDS if {{not}} spec.get(f)]
print("빠진 항목:", ", ".join(missing))

# 두 열이 하나도 빠짐없이 통과선 이상이면 참이에요
def passes(score):
    #@1 ② 조건이 모두 참인지 보는 함수 이름(영어 세 글자)
    #@1 ③ 통과선과 같거나 크다는 기호(두 글자)
    return {{all}}(s {{>=}} PASS_LINE for s in score.values())

for name, score in scores.items():
    print(name, "통과" if passes(score) else "막힘")

ready = [name for name in scores if passes(scores[name])]  #@2 scores에서 passes를 넘은 이름만 ready에 모으기
print("켤 수 있는 지시문:", ", ".join(ready))  #@3 통과한 지시문을 쉼표로 이어 출력`),
];
