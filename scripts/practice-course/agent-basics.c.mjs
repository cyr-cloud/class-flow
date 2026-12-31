// 「에이전트 기초」 ⑦ 코드로 해 보기. LLM의 응답을 고정 값으로 두어 키 없이 브라우저(Pyodide)에서 돈다.
import { U7, steps } from './agent-basics.common.mjs';

const MOCK = '등불의 응답은 미리 적어 둔 예시라, 가입이나 연결 없이 이 화면에서 바로 돌아가요.';

export const PART_C = [
  steps('7-1', U7, 3, '상태를 넘기는 작은 그래프', {
    scene: '유진이 소매를 걷어붙이고 자판 앞에 앉고, 최 지배인은 투명한 상자를 옆 책상으로 밀어 주며 응원한다.',
    story: ['유진: "LangGraph가 속에서 하는 일을 작게 만들어 보면 이해가 쉬울 것 같아요."', '노드 두 개를 지나며 상태가 채워지는 그래프예요. 실제로는 LangGraph의 `StateGraph`가 이 일을 해 줘요.'],
    learn: '노드가 돌려준 필드를 상태에 합치고 엣지를 따라가기',
    notes: ['**딕셔너리**: `{"이름": 값}`처럼 이름과 값을 짝지어 담아요. `box["이름"]`으로 값을 꺼내요.', '**def 이름(받을 값):** 함수를 만들어요. 아래에 들여 쓴 줄이 함수가 할 일이에요.', '**return 값**: 함수가 일을 마치고 값을 돌려줘요.', '**딕셔너리.update(다른 딕셔너리)**: 다른 딕셔너리에 있는 필드만 새 값으로 바꿔요. 나머지는 그대로예요.', '**while 조건**: 조건이 참인 동안 되풀이해요. `!=`는 「같지 않다」예요.', '**글자.split("호")[0]**: 글자를 「호」에서 잘라 앞부분을 가져와요.', '함수도 딕셔너리에 담을 수 있어요. `nodes["이름"](state)`는 꺼낸 함수를 바로 불러요.'],
    ex: 'box = {"a": 1, "b": 2}\nbox.update({"b": 9})\nprint(box)                       # {\'a\': 1, \'b\': 9}\nprint("305호 베개".split("호")[0])   # 305',
    given: ['`state` 처음 상태', '`nodes` 노드 이름과 함수', '`edges` 지금 노드와 다음 노드'],
    help: '「▶ 실행만」으로 `edges["START"]`를 출력해 보면 처음에 갈 노드가 보여요.',
  }, 'START에서 END까지 노드를 차례로 실행하며 바뀐 필드를 출력하고, 마지막에 전체 상태를 출력하세요.',
`# 노드: 상태를 받아 바뀐 필드만 돌려줘요
def read_room(state):
    return {"room": state["wish"].split("호")[0]}

def write_reply(state):
    return {"reply": state["room"] + "호로 가져다 드릴게요"}

state = {"wish": "207호 수건 3장", "room": "", "reply": ""}
nodes = {"객실 읽기": read_room, "답장 쓰기": write_reply}
edges = {"START": "객실 읽기", "객실 읽기": "답장 쓰기", "답장 쓰기": "END"}

now = edges["START"]
#@1 ① 이 이름에 도착하면 멈춰요. 그래프의 끝을 가리키는 이름(영어 대문자 세 글자)
while now != "{{END}}":
    #@1 ② 노드에게 넘겨줄, 함께 쓰는 데이터의 변수 이름
    change = nodes[now]({{state}})
    #@1 ③ 바뀐 필드만 합치는 딕셔너리 메서드 이름(영어 여섯 글자)
    state.{{update}}(change)
    print(now, change)  #@3 지금 노드 이름과 바뀐 필드 출력
    now = edges[now]  #@2 엣지를 따라 다음 노드 이름을 now에 담기
print(state)  #@3 전체 상태 출력`),

  steps('7-2', U7, 3, '종류에 따라 갈 곳 고르기', {
    scene: '유진이 철길 손잡이를 당겨 장난감 기차를 다른 길로 보내고, 최 지배인은 도착할 역마다 작은 깃발을 꽂는다.',
    story: ['부탁의 종류는 등불이 이미 골라 두었어요. 종류에 맞는 담당으로 보내는 조건부 엣지를 만들어요.', MOCK, '최 지배인: "처음 보는 종류가 오면 저한테 보내 줘요."'],
    learn: '상태 값을 보고 다음 노드 고르기',
    notes: ['**딕셔너리.get(이름, 기본값)**: 이름이 있으면 그 값을, 없으면 기본값을 줘요.', '**for state in requests**: 목록에서 하나씩 꺼내 되풀이해요.', '**f"{값}"**: 글자 안에 값을 끼워 넣어요.'],
    ex: 'price = {"물": 3000}\nprint(price.get("물", 0))     # 3000\nprint(price.get("차", 0))     # 0',
    given: ['`requests` 부탁과 종류가 담긴 상태 네 개', '`routes` 종류와 보낼 담당'],
    help: '`routes.get("청소", "최 지배인")`과 `routes.get("산책", "최 지배인")`을 출력해 비교해 보세요.',
  }, '부탁마다 보낼 담당을 골라 「부탁 -> 담당」으로 출력하고, 최 지배인에게 간 부탁의 수를 마지막에 출력하세요.',
`requests = [
    {"wish": "방에 모래가 많아요", "kind": "청소"},
    {"wish": "방값이 두 번 빠졌어요", "kind": "요금"},
    {"wish": "첫 배는 몇 시예요?", "kind": "배편"},
    {"wish": "고양이가 창밖에 있어요", "kind": "기타"},
]
routes = {"청소": "청소 담당", "요금": "요금 담당", "배편": "배편 담당"}

# 상태를 보고 다음에 갈 곳을 돌려줘요
def route(state):
    #@1 ① 이름이 없을 때 기본값을 주는 메서드 이름(영어 세 글자)
    #@1 ② 상태에서 볼 필드 이름(영어 네 글자)
    return routes.{{get}}(state["{{kind}}"], "최 지배인")

manager_count = 0
for state in requests:
    desk = route(state)  #@2 route로 갈 곳을 골라 desk에 담기
    #@1 ③ 두 값이 같은지 묻는 기호(두 글자)
    if desk {{==}} "최 지배인":
        manager_count += 1
    print(f"{state['wish']} -> {desk}")  #@3 부탁 -> 담당 모양으로 출력
print("지배인에게 간 부탁:", manager_count)  #@3 지배인에게 간 부탁의 수 출력`),

  steps('7-3', U7, 4, 'tool call을 읽고 실행하기', {
    scene: '유진이 메모지를 받아 들고 두 서랍 가운데 하나를 힘차게 열고, 최 지배인은 엉뚱한 메모지를 골라내 옆으로 치운다.',
    story: ['등불은 tool call을 JSON 글자로 적었어요. 실행하는 쪽을 만들 차례예요. 여기의 `find_booking`은 객실 번호로만 찾는, 연습용으로 줄인 도구예요.', MOCK, '최 지배인: "우리에게 없는 도구를 부르면 실행하지 말고 알려 줘요."'],
    learn: 'tool call에 적힌 이름과 인자로 함수 부르기',
    notes: ['**json.loads(글자)**: JSON 글자를 딕셔너리로 바꿔요.', '`함수(**딕셔너리)`: 딕셔너리의 이름과 값을 인자로 풀어서 넘겨요. `f(**{"room": "207"})`는 `f(room="207")`과 같아요.', '**이름 not in 딕셔너리**: 그 이름이 없으면 참이에요.', '**continue**: 이번 것은 여기서 마치고 다음 것으로 넘어가요.'],
    ex: 'import json\n\ndef greet(name):\n    return name + " 님, 반가워요"\n\ncall = json.loads(\'{"args": {"name": "유진"}}\')\nprint(greet(**call["args"]))   # 유진 님, 반가워요',
    given: ['`BOOKINGS` 객실별 예약', '`KEYS` 객실별 열쇠 위치', '`tool_calls` 등불이 적은 tool call 세 개'],
    help: '`json.loads(text)`의 결과를 먼저 출력해 `name`과 `args`가 어떻게 들어 있는지 보세요.',
  }, 'tool call을 하나씩 실행해 「도구 이름: 결과」로 출력하세요. 목록에 없는 도구면 「없는 도구」라고 출력하세요.',
`import json  # JSON 글자를 다루는 도구

BOOKINGS = {"207": "한여울, 3일 퇴실", "318": "서라온, 5일 퇴실"}
KEYS = {"207": "손님이 가지고 있음", "318": "프런트에 있음"}

def find_booking(room):
    return BOOKINGS.get(room, "예약 없음")

def find_key(room):
    return KEYS.get(room, "열쇠 기록 없음")

TOOLS = {"find_booking": find_booking, "find_key": find_key}

tool_calls = [
    '{"name": "find_booking", "args": {"room": "318"}}',
    '{"name": "find_key", "args": {"room": "207"}}',
    '{"name": "open_door", "args": {"room": "207"}}',
]

for text in tool_calls:
    #@1 ① JSON 글자를 딕셔너리로 바꾸는 함수 이름(영어 다섯 글자)
    call = json.{{loads}}(text)
    name = call["name"]
    #@1 ② 부를 수 있는 도구가 담긴 딕셔너리 이름
    if name not in {{TOOLS}}:
        print(f"{name}: 없는 도구")  #@3 도구 이름과 「없는 도구」 출력
        continue
    #@1 ③ 인자가 들어 있는 필드 이름(영어 네 글자)
    args = call["{{args}}"]
    result = TOOLS[name](**args)  #@2 이름에 맞는 함수를 꺼내 args를 풀어 넘기고 result에 담기
    print(f"{name}: {result}")  #@3 도구 이름과 결과 출력`),

  steps('7-4', U7, 4, 'ReAct 반복 만들기', {
    scene: '유진이 양팔로 커다란 원을 그리며 반복을 설명하고, 최 지배인은 원의 끝에서 손뼉을 치며 멈출 때를 알린다.',
    story: ['서라온 손님이 틀린 번호 8812를 말했을 때를 다시 해 봐요. 등불은 쌓인 메시지를 보고 다음 응답을 내요. 여기의 `find_booking`은 찾을 필드 이름(`field`)과 값(`value`)을 받는, 연습용으로 줄인 도구예요.', MOCK, '유진: "tool call이 있으면 실행하고, 없으면 답이니까 끝내면 돼요."'],
    learn: 'tool call이 없을 때까지 되풀이하는 코드',
    notes: ['**while True**: 멈추라고 할 때까지 되풀이해요. **break**를 만나면 되풀이를 끝내요.', '**목록.append(값)**: 목록 맨 뒤에 값을 덧붙여요.', '**is None**: 값이 비어 있는지 물어요. 여기서는 tool call이 없다는 뜻이에요.', '`lantern`은 도구 결과가 몇 개 쌓였는지 보고 정해진 응답을 내는 흉내예요. 실제로는 이 자리에 LLM이 있어요.'],
    ex: 'n = 0\nwhile True:\n    n += 1\n    if n == 3:\n        break\nprint(n)   # 3',
    given: ['`find_booking` 번호나 이름으로 예약을 찾는 도구', '`lantern` 메시지를 보고 응답하는 등불 흉내'],
    help: '`lantern(messages)`를 먼저 한 번 출력해 응답에 무엇이 들어 있는지 보세요.',
  }, '도구를 부를 때마다 「행동」과 「관찰」을 출력하고, tool call이 없으면 「답」을 출력하고 끝내세요.',
`BOOKINGS = [{"number": "8821", "guest": "서라온", "room": "318"}]

# 도구: 받은 값과 맞는 예약을 찾아요
def find_booking(field, value):
    for row in BOOKINGS:
        if row[field] == value:
            return f"{row['number']}번 {row['guest']} {row['room']}호"
    return "없음"

# 등불 흉내: 도구 결과가 몇 개 쌓였는지 보고 응답해요
def lantern(messages):
    seen = [m for m in messages if m["role"] == "tool"]
    if len(seen) == 0:
        return {"tool_call": {"field": "number", "value": "8812"}, "text": ""}
    if len(seen) == 1:
        return {"tool_call": {"field": "guest", "value": "서라온"}, "text": ""}
    return {"tool_call": None, "text": "후보를 찾았어요: " + seen[-1]["text"] + ". 본인인지 확인해 주세요."}

messages = [{"role": "user", "text": "8812번 서라온이에요"}]
while True:
    reply = lantern(messages)
    call = reply["tool_call"]
    #@1 ① 값이 비어 있음을 나타내는 말(대문자로 시작하는 영어 네 글자)
    if call is {{None}}:
        print("답:", reply["text"])  #@3 「답:」과 등불의 글 출력
        #@1 ② 되풀이를 끝내는 명령(영어 다섯 글자)
        {{break}}
    result = find_booking(call["field"], call["value"])  #@2 call의 field와 value로 예약을 찾아 result에 담기
    print("행동:", call["field"], call["value"])  #@3 「행동:」과 찾은 필드, 값 출력
    print("관찰:", result)  #@3 「관찰:」과 결과 출력
    #@1 ③ 목록 맨 뒤에 덧붙이는 메서드 이름(영어 여섯 글자)
    messages.{{append}}({"role": "tool", "text": result})`),

  steps('7-5', U7, 5, '멈추지 않는 등불 붙잡기', {
    scene: '뱅글뱅글 도는 회전문에 유진이 갇혀 허둥대고, 최 지배인이 문틈에 발을 넣어 회전문을 멈춰 세운다.',
    story: ['없는 객실 999호를 물으면 등불이 같은 도구를 계속 불러요. 반복 상한을 코드로 넣어요.', MOCK, '최 지배인: "상한에 걸리면 조용히 끝내지 말고 저한테 알려 줘요."'],
    learn: '반복 상한을 두고, 상한에 걸린 경우를 따로 처리하기',
    notes: ['**range(1, 끝 + 1)**: 1부터 끝까지 숫자를 하나씩 줘요.', '**return 값**: 함수를 바로 끝내고 값을 돌려줘요. 되풀이하는 도중에도 끝나요.', '`for`가 다 돌도록 `return`을 만나지 못하면 그 아래 줄로 내려가요. 상한에 걸렸다는 뜻이에요.', 'LangGraph에서는 `recursion_limit`을 넘으면 오류가 나요. 세는 단위는 그래프의 단계라 이 코드와 조금 달라요.'],
    ex: 'def find(limit):\n    for n in range(1, limit + 1):\n        if n == 4:\n            return "찾음"\n    return "못 찾음"\n\nprint(find(5))   # 찾음\nprint(find(3))   # 못 찾음',
    given: ['`LIMIT` 모델을 부를 수 있는 가장 많은 횟수', '`lantern` 객실과 지금까지 본 결과로 응답하는 등불 흉내'],
    help: '`list(range(1, LIMIT + 1))`을 출력해 몇 번 되풀이하는지 먼저 확인하세요.',
  }, '두 객실을 물어 결과를 출력하세요. 상한 안에 답하면 답과 모델 호출 수를, 상한에 걸리면 멈췄다는 안내를 돌려주세요.',
`LIMIT = 4
KEYS = {"318": "프런트에 있음"}

# 등불 흉내: 열쇠를 찾았으면 답하고, 못 찾았으면 또 찾으려고 해요
def lantern(room, seen):
    if seen and seen[-1] != "기록 없음":
        return {"tool_call": None, "text": f"{room}호 열쇠: {seen[-1]}"}
    return {"tool_call": room, "text": ""}

def run_agent(room):
    seen = []
    #@1 ① 되풀이할 숫자를 만들어 주는 함수 이름(영어 다섯 글자)
    #@1 ② 상한이 담긴 변수 이름
    for turn in {{range}}(1, {{LIMIT}} + 1):
        reply = lantern(room, seen)
        if reply["tool_call"] is None:
            #@1 ③ 함수를 끝내고 값을 돌려주는 명령(영어 여섯 글자)
            {{return}} f"{reply['text']} (모델 호출 {turn}번)"
        result = KEYS.get(reply["tool_call"], "기록 없음")  #@2 KEYS에서 열쇠 기록을 찾고, 없으면 「기록 없음」을 result에 담기
        seen.append(result)
    return f"{room}호: {LIMIT}번 만에 멈춤, 지배인에게 알림"  #@3 상한에 걸렸다는 안내 돌려주기

for room in ["318", "999"]:
    print(run_agent(room))  #@3 객실마다 실행한 결과 출력`),

  steps('7-6', U7, 5, '트레이스로 두 방식 비교하기', {
    scene: '동이 트는 창가에서 유진과 최 지배인이 완성된 비교표를 함께 들고, 켜진 등불 스탠드 곁에서 뿌듯하게 웃는다.',
    story: ['같은 부탁 두 건을 그래프와 에이전트에 넣은 트레이스예요. 마지막으로 비교표를 만들어요.', MOCK, '최 지배인: "해결한 수, 모델 호출, 토큰. 이 셋이면 어디에 뭘 맡길지 말할 수 있겠어요."', '유진: "등불이 이제 진짜 우리 동료 같아요."'],
    learn: '트레이스를 세어 고르는 근거 만들기',
    notes: ['**sum(값 for 하나 in 목록 if 조건)**: 조건에 맞는 것만 골라 더해요. 값 자리에 1을 쓰면 개수를 세요.', '**A / B**: 나눗셈이에요. 결과는 소수로 나와요.', '**f"{값:.1f}"**: 소수점 아래 한 자리까지 보여 줘요.', '토큰은 입력과 출력을 더해요. 도구 줄에는 토큰이 없어요.'],
    ex: 'log = [{"who": "모델", "n": 3}, {"who": "도구", "n": 5}, {"who": "모델", "n": 4}]\nprint(sum(1 for e in log if e["who"] == "모델"))        # 2\nprint(sum(e["n"] for e in log if e["who"] == "모델"))   # 7\nprint(f"{7 / 2:.1f}")                                  # 3.5',
    given: ['`runs` 방식마다 부탁 두 건의 해결 여부와 트레이스'],
    help: '`runs["에이전트"][0]["trace"]`를 출력해 한 건의 기록이 어떻게 생겼는지 먼저 보세요.',
  }, '방식마다 「해결한 수, 건당 평균 모델 호출, 전체 토큰」을 한 줄로 출력하세요.',
`# 모델이 한 일은 입력(tin)과 출력(tout) 토큰이 함께 남아요
runs = {
    "그래프": [
        {"ok": True, "trace": [{"who": "도구"}, {"who": "도구"}]},
        {"ok": False, "trace": [{"who": "도구"}, {"who": "도구"}]},
    ],
    "에이전트": [
        {"ok": True, "trace": [
            {"who": "모델", "tin": 300, "tout": 20}, {"who": "도구"},
            {"who": "모델", "tin": 360, "tout": 40}]},
        {"ok": True, "trace": [
            {"who": "모델", "tin": 310, "tout": 20}, {"who": "도구"},
            {"who": "모델", "tin": 350, "tout": 20}, {"who": "도구"},
            {"who": "모델", "tin": 420, "tout": 60}]},
    ],
}

for name, results in runs.items():
    #@1 ① 해결했는지 적힌 필드 이름(영어 두 글자)
    solved = sum(1 for r in results if r["{{ok}}"])
    # 두 건의 트레이스에서 모델이 한 일만 모아요
    #@1 ② 모아야 할 것이 모델인지 도구인지(한글 두 글자)
    models = [e for r in results for e in r["trace"] if e["who"] == "{{모델}}"]
    #@1 ③ 입력 토큰에 더할 출력 토큰의 필드 이름(영어 네 글자)
    tokens = sum(e["tin"] + e["{{tout}}"] for e in models)
    average = len(models) / len(results)  #@2 모델 호출 수를 부탁 수로 나눠 average에 담기
    print(f"{name}: 해결 {solved}건, 건당 호출 {average:.1f}번, 토큰 {tokens}")  #@3 방식 이름과 세 숫자를 한 줄로 출력`),
];
