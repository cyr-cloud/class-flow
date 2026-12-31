// 「에이전트의 도구와 기억」 ⑦ 코드로 해 보기. 모델의 답은 고정 값이나 짧은 흉내 함수로 두어 키 없이 브라우저(Pyodide)에서 돈다. 표준 라이브러리만 쓴다.
import { U7, steps } from './agent-memory.common.mjs';

const MOCK = '초록이가 보낸 요청은 미리 적어 둔 예시예요. 가입이나 API 키 없이 이 화면에서 바로 실행돼요.';

export const PART_C = [
  steps('7-1', U7, 3, '도구 목록을 만들고 이름으로 부르기', {
    scene: '나래가 벽걸이 고리에 물뿌리개, 가위, 분무기를 이름표와 함께 하나씩 걸고, 곽 원장이 이름을 부르며 손을 내밀면 나래가 맞는 연장을 건넨다.',
    story: ['초록이에게 보여 줄 도구 목록을 코드로 만들어요. 그런 다음 초록이가 보낸 tool call을 직접 실행해 봐요.', MOCK, '나래: "`@mcp.tool()`이 뒤에서 하는 일을 작게 흉내 내 볼게요."'],
    learn: '함수에서 도구 이름과 설명을 꺼내고, 요청받은 도구를 실행하기',
    notes: ['**함수.__name__**: 함수의 이름을 글자로 줘요. **함수.__doc__**: 함수 첫머리의 docstring을 줘요.', '**딕셔너리**: 키와 값을 짝지어 담는 묶음이에요. `{"키": 값}`처럼 쓰고 `묶음["키"]`로 꺼내요.', '함수도 딕셔너리에 담을 수 있어요. 괄호 없이 이름만 쓰면 실행하지 않고 함수 자체를 가리켜요.', '`함수(**묶음)`: 딕셔너리 앞에 별표 두 개를 붙이면 이름과 값을 인자로 풀어서 넣어요.', '실제로는 MCP 라이브러리와 LangChain이 목록을 만들고 도구를 실행해 줘요.'],
    ex: 'def hello(name):\n    """이름을 넣으면 인사가 나온다"""\n    return name + " 안녕"\n\nprint(hello.__name__)             # hello\nprint(hello.__doc__)              # 이름을 넣으면 인사가 나온다\nprint(hello(**{"name": "나래"}))   # 나래 안녕',
    given: ['`last_water`, `count_seed` 도구로 쓸 함수 두 개', '`call` 초록이가 보낸 tool call. name은 도구 이름, args는 인자'],
    help: '「▶ 실행만」으로 `print(tools)`를 해 보면 이름마다 함수가 담긴 것을 볼 수 있어요.',
  }, '도구마다 이름과 설명을 한 줄로 출력하고, call이 부른 도구의 결과를 출력하세요.',
`def last_water(pot):
    """화분 번호를 넣으면 마지막으로 물 준 날이 나온다. 예: P-128"""
    return {"P-012": "3일 전", "P-030": "2일 전"}.get(pot, "기록 없음")

def count_seed(seed):
    """씨앗 이름을 넣으면 남은 봉투 수가 나온다. 예: 해바라기"""
    return {"해바라기": "14봉투", "봉선화": "6봉투"}.get(seed, "없는 씨앗")

# 도구 이름으로 함수를 찾을 수 있게 담아 둬요
tools = {}
for func in [last_water, count_seed]:
    #@1 ① 함수의 이름을 꺼내는 자리(밑줄 두 개로 시작하고 끝나요)
    tools[func.{{__name__}}] = func

for name, func in tools.items():
    #@1 ② 함수의 docstring을 꺼내는 자리(밑줄 두 개로 시작하고 끝나요)
    print(name, "-", func.{{__doc__}})

call = {"name": "last_water", "args": {"pot": "P-012"}}  # 초록이가 보낸 tool call
chosen = tools[call["name"]]  #@2 tools에서 call의 name에 맞는 함수를 꺼내 chosen에 담기
#@1 ③ 딕셔너리를 인자로 풀어 넣는 기호(별표 두 개)
result = chosen({{**}}call["args"])
print("도구 결과:", result)  #@3 「도구 결과:」와 result 출력`),

  steps('7-2', U7, 3, '번호를 검사하고 고칠 방법 알려 주기', {
    scene: '나래가 만든 작은 나무 관문으로 화분 수레 세 대가 줄지어 들어오고, 곽 원장이 맞지 않는 수레 앞에서 견본 번호표를 흔들어 보인다.',
    story: ['화분 번호를 검사하는 함수를 만들어요. 틀리면 **어떻게 고칠지**까지 알려 줘요.', MOCK, '곽 원장: "틀렸다고만 하지 말고 견본을 보여 주라고."'],
    learn: '정규식으로 형식을 검사하고 도움이 되는 오류 문장 돌려주기',
    notes: ['**re.fullmatch(규칙, 글자)**: 글자 **전체**가 규칙에 맞으면 결과를, 아니면 None(없음)을 줘요.', '**raise ValueError("문장")**: 오류를 일으키고 문장을 함께 보내요.', '**try / except**: try 안에서 오류가 나면 except로 넘어가요. `as e`로 받은 오류를 출력하면 문장이 나와요.', '실제로는 Pydantic이 검사하고, 오류를 모델에게 돌려주는 일은 LangChain이 도와줘요.'],
    ex: 'import re\nprint(re.fullmatch(r"B-\\d{2}", "B-07") is not None)   # True\nprint(re.fullmatch(r"B-\\d{2}", "B-7") is None)        # True\n\ntry:\n    raise ValueError("우편함 번호를 확인하세요")\nexcept ValueError as e:\n    print(e)                                         # 우편함 번호를 확인하세요',
    given: ['`values` 초록이가 넣은 값 세 개'],
    help: '값 하나만 골라 `re.fullmatch` 결과를 출력해 보세요. None이면 규칙에 맞지 않은 거예요.',
  }, '값마다 검사해서, 맞으면 「통과」와 번호를, 틀리면 「오류」와 안내 문장을 출력하세요.',
`import re  # 글자가 규칙에 맞는지 보는 도구

values = ["12", "P-012", "P-12"]  # 초록이가 넣은 값

# 화분 번호가 형식에 맞으면 그대로 돌려주고, 아니면 오류를 일으켜요
def check_pot(value):
    #@1 ① 글자 전체가 규칙에 맞는지 보는 함수 이름(영어 아홉 글자)
    if re.{{fullmatch}}(r"P-\\d{3}", value) is None:
        #@1 ② 오류를 일으키는 말(영어 다섯 글자)
        {{raise}} ValueError(f"{value}: 형식이 달라요. P-숫자 세 자리로 쓰세요. 예: P-128")
    return value

for value in values:
    try:
        pot = check_pot(value)  #@2 check_pot으로 value를 검사한 결과를 pot에 담기
        print("통과", pot)  #@3 「통과」와 pot 출력
    #@1 ③ 오류가 났을 때 받아 처리하는 말(영어 여섯 글자)
    {{except}} ValueError as e:
        print("오류", e)  #@3 「오류」와 받은 오류 문장 출력`),

  steps('7-3', U7, 4, '오류를 읽고 다시 부르기', {
    scene: '나래가 둥근 디딤돌 길을 한 바퀴 돌 때마다 손가락으로 횟수를 세고, 곽 원장은 세 번째 디딤돌에 빨간 깃발을 꽂아 둔다.',
    story: ['검사에 걸리면 오류 문장을 돌려주고 다시 부르게 해요. 끝없이 돌지 않도록 **세 번까지만** 해요.', '여기서는 `fake_model`이 초록이를 흉내 내요. 오류 문장을 받기 전에는 `31`을, 받은 뒤에는 `P-031`을 보내요.', '나래: "두 번째에 성공하면 세 번째는 필요 없겠죠?"'],
    learn: '횟수 상한이 있는 자기 수정 반복 만들기',
    notes: ['**range(1, 4)**: 1, 2, 3을 차례로 줘요. 뒤에 적은 4는 들어가지 않아요.', '**break**: 반복을 바로 끝내요.', '**str(값)**: 값을 글자로 바꿔요. 받은 오류를 넣으면 오류 문장이 글자로 나와요.', '**for와 짝지은 else**: break 없이 반복이 다 끝났을 때만 실행돼요.', '실제로는 LangGraph의 `recursion_limit`이 단계 수의 상한을 맡아요.'],
    ex: 'for n in range(1, 4):\n    if n == 2:\n        print("찾음", n)     # 찾음 2\n        break\nelse:\n    print("못 찾음")         # break를 만나서 실행되지 않음',
    given: ['`fake_model(feedback)` 초록이 흉내. 오류 문장을 받으면 고친 번호를 줌', '`read_soil(pot)` 습도를 주는 도구. 형식이 틀리면 오류를 일으킴'],
    help: '반복 안에서 `feedback`을 출력해 보면 처음에는 비어 있고 다음에는 오류 문장이 들어 있어요.',
  }, '부를 때마다 횟수와 넣은 번호를 출력하고, 성공하면 습도를 출력한 뒤 멈추세요.',
`def fake_model(feedback):  # 오류 문장을 읽었는지에 따라 다른 번호를 보내요
    return "P-031" if "P-숫자" in feedback else "31"

def read_soil(pot):  # 형식이 맞을 때만 습도를 돌려줘요
    if not pot.startswith("P-"):
        raise ValueError("화분 번호는 P-숫자 세 자리. 예: P-128")
    return "22%"

feedback = ""  # 모델에게 돌려줄 오류 문장(처음에는 비어 있어요)
#@1 ① 세 번까지 돌도록 끝에 적을 숫자(3 다음 수)
for turn in range(1, {{4}}):
    pot = fake_model(feedback)  #@2 fake_model에 feedback을 넣어 받은 번호를 pot에 담기
    print(f"{turn}번째 tool call: {pot}")  #@3 「1번째 tool call: 번호」 모양으로 출력
    try:
        print("습도:", read_soil(pot))  #@3 「습도:」와 read_soil의 결과 출력
        #@1 ② 성공했으니 반복을 끝내는 말(영어 다섯 글자)
        {{break}}
    except ValueError as e:
        #@1 ③ 받은 오류를 글자로 바꾸는 함수 이름(영어 세 글자)
        feedback = {{str}}(e)
else:
    print("세 번 안에 찾지 못했어요")`),

  steps('7-4', U7, 4, '대화방 번호마다 따로 기억하기', {
    scene: '색이 다른 우편함 두 개 앞에서 나래와 곽 원장이 각자 자기 함에 쪽지를 넣고, 서로의 함을 들여다보려다 눈이 마주쳐 웃는다.',
    story: ['체크포인터가 하는 일을 딕셔너리로 작게 흉내 내요. 대화방 번호마다 메시지를 따로 쌓아요.', '`fake_model`은 받은 메시지에서 「맡은 화분은」이 있는 줄을 찾아 답해요. 없으면 모른다고 해요.', '곽 원장: "내 방에서 물었는데 나래 화분이 나오면 안 되지!"'],
    learn: 'thread_id로 대화를 나눠 저장하고 이어 쓰기',
    notes: ['**딕셔너리.setdefault(키, 처음 값)**: 키가 있으면 저장된 값을, 없으면 처음 값을 넣고 그 값을 줘요.', '**리스트**: 값을 순서대로 담는 묶음이에요. `[]`는 빈 리스트예요. **리스트.append(값)**은 맨 뒤에 하나 더해요.', '딕셔너리에서 꺼낸 리스트에 더하면 딕셔너리 안의 리스트도 함께 늘어나요. 같은 리스트이기 때문이에요.', '실제로는 LangGraph의 체크포인터가 메시지를 포함한 상태를 저장해 줘요.'],
    ex: 'boxes = {}\nboxes.setdefault("노랑", []).append("쪽지 1")\nboxes.setdefault("노랑", []).append("쪽지 2")\nprint(boxes)      # {\'노랑\': [\'쪽지 1\', \'쪽지 2\']}',
    given: ['`fake_model(messages)` 받은 메시지만 읽고 답하는 초록이 흉내', '`rooms` 대화방 번호마다 메시지를 담을 딕셔너리'],
    help: '마지막에 `print(rooms)`를 해 보면 방마다 무엇이 쌓였는지 볼 수 있어요.',
  }, '질문을 보낼 때마다 그 방의 메시지를 이어서 쌓고, 방 번호와 답을 출력하세요.',
`def fake_model(messages):  # 받은 메시지만 읽어요
    for m in messages:
        if m.startswith("맡은 화분은"):
            return m.replace("맡은 화분은", "맡으신 화분은") + "이에요"
    return "알려 주신 적이 없어요"

rooms = {}  # 대화방 번호: 메시지 목록

# 그 방의 메시지를 이어서 모델에게 보내고 답을 돌려줘요
def chat(thread_id, text):
    #@1 ① 키가 없으면 처음 값을 넣고 돌려주는 메서드 이름(영어 열 글자)
    messages = rooms.{{setdefault}}(thread_id, [])
    messages.append(text)  #@2 messages 맨 뒤에 새 질문 text 더하기
    #@1 ② 모델에게 보낼 것(그 방의 메시지가 담긴 변수 이름)
    answer = fake_model({{messages}})
    #@1 ③ 답도 맨 뒤에 더해 남기는 메서드 이름(영어 여섯 글자)
    messages.{{append}}(answer)
    return answer

chat("room-a", "맡은 화분은 P-007")
for thread_id in ["room-a", "room-b"]:
    print(thread_id, chat(thread_id, "내가 맡은 화분은?"))  #@3 방 번호와, 그 방에서 「내가 맡은 화분은?」을 물은 답을 출력
print("room-a 메시지 수:", len(rooms["room-a"]))  #@3 「room-a 메시지 수:」와 room-a에 쌓인 메시지 개수 출력`),

  steps('7-5', U7, 4, '최근 메시지만 남기기', {
    scene: '나래가 구슬 줄의 끝에서부터 구슬을 세어 가다 초록 구슬에서 손을 멈추고, 곽 원장이 그 자리에 가위를 살며시 대 준다.',
    story: ['길어진 대화에서 최근 다섯 개만 남겨요. 그런데 그대로 자르면 도구 결과부터 시작해 버려요.', '나래: "사람의 질문이 나올 때까지 앞을 더 떼어 낼게요."'],
    learn: '뒤에서 몇 개를 남기고, 사람의 질문에서 시작하게 다듬기',
    notes: ['**리스트[-4:]**: 뒤에서 네 번째부터 끝까지 잘라 줘요.', '**리스트[0]**은 맨 앞 값이고, **리스트[1:]**은 맨 앞 하나를 뺀 나머지예요.', '**len(리스트)**: 담긴 값의 개수를 줘요.', '**while 조건**: 조건이 맞는 동안 되풀이해요. `!=`는 「같지 않다」예요.', '실제로는 LangChain의 `trim_messages`가 `strategy="last"`와 `start_on="human"`으로 이렇게 잘라 줘요.'],
    ex: 'line = ["가", "나", "다", "라"]\nprint(line[-2:])     # [\'다\', \'라\']\nprint(line[1:])      # [\'나\', \'다\', \'라\']',
    given: ['`messages` 누가 말했는지와 내용이 짝지어진 메시지 아홉 개', '`keep` 뒤에서 남길 개수'],
    help: '자른 다음 `recent`를 바로 출력해 보세요. 무엇부터 시작하는지 보여요.',
  }, '뒤에서 keep개를 남긴 뒤 사람의 질문에서 시작하게 다듬고, 남은 메시지를 한 줄씩 출력하세요.',
`messages = [
    ("human", "안녕, 나는 나래야"),
    ("ai", "반가워요, 나래 님"),
    ("human", "P-030은 언제 물 줬어?"),
    ("ai", "last_water를 불러요"),
    ("tool", "2일 전"),
    ("ai", "2일 전에 줬어요"),
    ("human", "그럼 언제 또 줘?"),
    ("ai", "흙이 마르면 주세요"),
    ("human", "알겠어, 고마워"),
]
keep = 5  # 뒤에서 남길 개수

#@1 ① 뒤에서부터 센다는 기호(한 글자)
recent = messages[{{-}}keep:]
print("자른 직후:", recent[0][0])  # 맨 앞 메시지를 말한 쪽

#@1 ② 사람을 뜻하는 이름(영어 다섯 글자)
while recent and recent[0][0] != "{{human}}":
    recent = recent[1:]  #@2 recent에서 맨 앞 하나를 뺀 나머지를 다시 recent에 담기

#@1 ③ 남은 메시지의 개수를 세는 함수 이름(영어 세 글자)
print("남은 개수:", {{len}}(recent))
for who, text in recent:
    print(who, text)  #@3 누가 말했는지와 내용 출력`),

  steps('7-6', U7, 5, '교훈을 남기고 다음 대화에서 쓰기', {
    scene: '노을빛 온실에서 나래가 첫날의 시든 화분이 되살아나 꽃을 피운 것을 보고 활짝 웃고, 곽 원장이 게시판에 마지막 쪽지를 꽂으며 엄지를 치켜세운다.',
    story: ['마지막으로 Reflexion의 흐름을 이어 봐요. 첫 대화에서 실패하면 교훈을 저장하고, 새 대화의 지시문에 붙여요.', '`fake_model`은 지시문에 「전체 이름」이라는 말이 있으면 전체 이름으로 찾아요. 돌아보는 글은 미리 적어 두었어요.', '곽 원장: "한 번 틀린 건 괜찮아. 적어 두면 되니까."'],
    learn: '교훈을 저장하고 꺼내 지시문에 붙이는 흐름 만들기',
    notes: ['**store.setdefault(구역, {})[키] = 값**: 구역이 없으면 빈 딕셔너리를 만들고, 그 안에 키와 값을 넣어요.', '**store.get(구역, {}).values()**: 구역에 저장된 값을 모두 꺼내요. 구역이 없으면 빈 것으로 봐요.', '**"\\n".join(묶음)**: 여러 줄을 줄바꿈으로 이어 붙여요.', '실제로는 LangGraph의 스토어가 저장하고 찾아 주며, 돌아보는 글은 모델이 써요.'],
    ex: 'shelf = {}\nshelf.setdefault("메모", {})["첫째"] = "창문 닫기"\nprint(list(shelf.get("메모", {}).values()))   # [\'창문 닫기\']\nprint(list(shelf.get("없음", {}).values()))   # []',
    given: ['`GUIDE` 전체 이름으로만 찾을 수 있는 관리표', '`fake_model(prompt)` 지시문을 읽고 찾을 이름을 정하는 초록이 흉내', '`LESSON` 실패했을 때 남길 돌아보는 글'],
    help: '`build_prompt()`를 두 대화에서 각각 출력해 보면 교훈이 붙기 전과 뒤가 보여요.',
  }, '두 번 대화하면서 찾은 이름과 결과를 출력하고, 실패하면 교훈을 저장하세요.',
`GUIDE = {"몬스테라 델리시오사": "흙이 마르면 물 두 컵"}
LESSON = "관리표에서 찾을 때는 전체 이름을 넣는다"
SPACE = ("chorok", "lessons")  # 교훈을 모아 둘 구역

def fake_model(prompt):  # 지시문에 적힌 교훈을 읽고 찾을 이름을 정해요
    return "몬스테라 델리시오사" if "전체 이름" in prompt else "몬스테라"

store = {}  # 대화가 바뀌어도 남는 저장소

# 저장된 교훈을 꺼내 지시문 뒤에 붙여요
def build_prompt():
    #@1 ① 구역에 저장된 값을 모두 꺼내는 메서드 이름(영어 여섯 글자)
    lessons = list(store.get(SPACE, {}).{{values}}())
    #@1 ② 여러 줄을 하나로 이어 붙이는 메서드 이름(영어 네 글자)
    return "\\n".{{join}}(["너는 식물 상담원이다."] + lessons)

for talk in [1, 2]:
    prompt = build_prompt()  #@2 build_prompt로 만든 지시문을 prompt에 담기
    name = fake_model(prompt)
    result = GUIDE.get(name, "관리표에 없는 이름")
    print(f"대화 {talk}: {name} -> {result}")  #@3 「대화 1: 이름 -> 결과」 모양으로 출력
    if name not in GUIDE:
        #@1 ③ 저장할 내용이 담긴 변수 이름(대문자 여섯 글자)
        store.setdefault(SPACE, {})["full_name"] = {{LESSON}}
        print("교훈 저장:", LESSON)  #@3 「교훈 저장:」과 LESSON 출력`),
];
