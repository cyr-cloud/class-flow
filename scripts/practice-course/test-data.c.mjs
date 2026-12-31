// 「테스트 데이터셋 만들기」 ⑦ 코드로 해 보기. AI가 낸 결과를 고정 값으로 두어 키 없이 브라우저(Pyodide)에서 돈다.
import { U7, steps } from './test-data.common.mjs';

const MOCK = 'AI가 낸 결과는 미리 적어 둔 예시라, 가입이나 연결 없이 이 화면에서 바로 돌아가요.';

export const PART_C = [
  steps('7-1', U7, 3, '텅 빈 유형을 코드로 찾기', {
    scene: '유형별로 나눈 유리병에 소이가 구슬을 하나씩 떨어뜨리고, 배 선생이 하나도 들어 있지 않은 병을 들어 흔들어 보인다.',
    story: ['유형표가 길어지자 손으로 세다가 자꾸 틀렸어요.', '소이: "유형마다 몇 건인지 세고, 빈 유형은 바로 알려 주는 코드를 만들게요."'],
    learn: '유형별 건수를 세고 비어 있는 유형 찾기',
    notes: ['**딕셔너리**: 이름과 값을 짝지어 담는 상자예요. `count["정상"]`처럼 이름으로 값을 꺼내요.', '**{이름: 0 for 이름 in 목록}**: 목록에 있는 이름마다 0을 짝지은 딕셔너리를 만들어요.', '**A if 조건 else B**: 조건이 맞으면 A, 아니면 B예요.', '**for 이름 in 묶음**: 묶음에서 하나씩 꺼내 같은 일을 되풀이해요. **딕셔너리.values()**는 값만 모은 묶음이에요.', '**+=**: 지금 값에 더해서 다시 담아요.', '**def 이름(값):** 할 일을 묶어 이름을 붙여요. 이렇게 만든 것을 함수라고 하고, `return` 뒤의 값을 돌려줘요.', '0부터 시작해 두면 한 건도 없는 유형도 결과에 나와요.'],
    ex: 'count = {name: 0 for name in ["개", "새"]}\ncount["개"] += 1\nprint(count)              # {\'개\': 1, \'새\': 0}\nprint("없음" if count["새"] == 0 else "있음")   # 없음',
    given: ['`TYPES` 유형 이름 네 개', '`cases` 케이스 번호와 유형'],
    help: '「▶ 실행만」으로 `count`를 통째로 출력해 보면 어느 유형이 0인지 바로 보여요.',
  }, '유형마다 건수를 세고, 0건이면 「시험하지 않음」, 1건이면 「더 필요함」, 그 밖에는 「확인」을 붙여 출력하세요.',
`TYPES = ["정상", "변형", "예외", "저품질"]
cases = {
    "T-01": "정상", "T-02": "변형", "T-03": "예외",
    "T-04": "정상", "T-05": "변형",
}

# 모든 유형을 0건으로 시작해요
#@1 ① 유형 이름 네 개가 담긴 변수
count = {name: 0 for name in {{TYPES}}}
for kind in cases.values():
    #@1 ② 한 건 셀 때마다 더하는 수
    count[kind] += {{1}}

# 건수를 보고 할 말을 돌려줘요
def comment(n):
    #@1 ③ 한 건도 없을 때의 건수
    if n == {{0}}:
        return "시험하지 않음"
    return "더 필요함" if n == 1 else "확인"

for name in TYPES:
    n = count[name]  #@2 count에서 name의 건수를 꺼내 n에 담기
    print(name, n, comment(n))  #@3 유형 이름, 건수, comment로 받은 말 출력`),

  steps('7-2', U7, 3, '정답표를 채점 전에 검사하기', {
    scene: '배 선생이 체에 콩을 걸러 돌멩이를 골라내고, 소이가 걸러진 돌멩이를 보며 놀란 눈으로 입을 가린다.',
    story: ['정답표를 여러 사람이 나눠 썼더니 이름이 다르거나 엉뚱한 말이 섞였어요.', '배 선생: "채점부터 하지 말고, 정답표가 멀쩡한지 먼저 보자."'],
    learn: 'JSON 정답표의 칸 이름과 값을 검사하기',
    notes: ['**json.loads(글자)**: JSON 글자를 파이썬의 딕셔너리와 리스트로 바꿔요. 쉼표나 따옴표가 틀리면 오류가 나요.', '**이름 not in 딕셔너리**: 그 이름의 칸이 없으면 참이에요.', '**answer.get("방법")**: 칸이 있으면 값을, 없으면 `None`을 돌려줘요.', '**append**: 리스트 끝에 하나를 더해요.', '**f"글자{이름}"**: 글자 사이의 중괄호 자리에 변수의 값을 넣어요.', '**", ".join(리스트)**: 리스트의 글자들을 쉼표로 이어 하나로 만들어요.'],
    ex: 'import json\nbox = json.loads(\'{"색": "빨강"}\')\nprint(box["색"])          # 빨강\nprint("무게" not in box)   # True',
    given: ['`TEXT` JSON 글자로 된 정답표', '`KEYS`와 `METHODS` 있어야 할 칸 이름과 「방법」에 쓸 수 있는 말'],
    help: '`sheet["cases"][0]`을 출력해 케이스 하나가 어떻게 생겼는지 먼저 보세요.',
  }, '케이스마다 빠진 칸과 목록에 없는 「방법」을 찾아 출력하고, 문제가 없으면 「통과」를 출력하세요.',
`import json  # JSON 글자를 읽는 도구

KEYS = ["방법", "빠진 칸", "신호등"]
METHODS = ["바로 수리", "부품 주문", "다시 묻기"]
TEXT = """{"cases": [
  {"id": "T-01", "answer": {"방법": "바로 수리", "빠진 칸": "없음", "신호등": "초록"}},
  {"id": "T-02", "answer": {"방법": "부품 주문", "빠진칸": "없음", "신호등": "노랑"}},
  {"id": "T-03", "answer": {"방법": "고치지 않음", "빠진 칸": "산 지", "신호등": "빨강"}}
]}"""

#@1 ① JSON 글자를 읽는 함수 이름(영어 다섯 글자)
sheet = json.{{loads}}(TEXT)

# 정답 한 건에서 잘못된 곳을 모아 돌려줘요
def check(answer):
    problems = []
    for key in KEYS:
        #@1 ② 「들어 있지 않다」를 뜻하는 말(영어 두 낱말)
        if key {{not in}} answer:
            problems.append(f"칸 없음({key})")
    #@1 ③ 쓸 수 있는 말의 목록이 담긴 변수
    if answer.get("방법") not in {{METHODS}}:
        problems.append("목록에 없는 방법")
    return problems

for case in sheet["cases"]:
    found = check(case["answer"])  #@2 check로 이 케이스의 answer를 검사해 found에 담기
    print(case["id"], ", ".join(found) if found else "통과")  #@3 번호와 함께 문제를 쉼표로 이어 출력(없으면 「통과」)`),

  steps('7-3', U7, 4, '잘못 적은 규칙을 잡아내는 케이스', {
    scene: '높이가 다른 문 두 개 앞에서 소이가 장난감 병정을 하나씩 통과시켜 보고, 배 선생은 한쪽 문에만 이마가 부딪힌 병정을 집어 든다.',
    story: ['기준은 「산 지 10년 이하면 바로 수리」인데, 실수로 「미만」이라고 넣은 규칙이 있어요.', '소이: "두 규칙에 같은 문제를 풀려서 어느 문제에서 답이 달라지는지 볼게요."'],
    learn: '경계 값이 규칙의 실수를 드러내는지 확인하기',
    notes: ['**<=**는 이하, **<**는 미만이에요. 비교 결과는 참이나 거짓이에요.', '**return A if 조건 else B**: 조건에 따라 돌려줄 값을 고르는 한 줄이에요.', '**!=**는 두 값이 다르면 참이에요.', '함수를 두 개 만들어 두면 같은 값을 넣고 결과를 비교할 수 있어요.'],
    ex: 'print(5 <= 5)      # True\nprint(5 < 5)       # False\nprint("가" != "나")  # True',
    given: ['`ages` 시험할 산 지(년) 다섯 개', '`LIMIT` 기준 숫자 10'],
    help: '`right(10)`과 `wrong(10)`을 따로 출력해 비교해 보세요.',
  }, '산 지마다 두 규칙의 답을 비교해 「같다」나 「다르다」를 출력하고, 마지막에 답이 달라진 산 지를 모아 출력하세요.',
`LIMIT = 10
ages = [2, 9, 10, 11, 25]

# 기준대로 만든 규칙: 10년 이하면 바로 수리
def right(age):
    #@1 ① 「이하」를 나타내는 기호(두 글자)
    return "바로 수리" if age {{<=}} LIMIT else "부품 주문"

# 실수로 만든 규칙: 10년 미만이면 바로 수리
def wrong(age):
    #@1 ② 「미만」을 나타내는 기호(한 글자)
    return "바로 수리" if age {{<}} LIMIT else "부품 주문"

caught = []
for age in ages:
    #@1 ③ 두 답이 서로 다른지 묻는 기호(두 글자)
    differs = right(age) {{!=}} wrong(age)
    if differs:
        caught.append(age)  #@2 caught 끝에 age 더하기
    print(age, "다르다" if differs else "같다")  #@3 산 지와 함께 differs가 참이면 「다르다」, 아니면 「같다」 출력
print("실수를 잡은 산 지:", caught)  #@3 「실수를 잡은 산 지:」와 caught 출력`),

  steps('7-4', U7, 4, '칸마다 채점해 대조표 만들기', {
    scene: '긴 두루마리 종이에 소이가 도장을 O와 X로 번갈아 찍고, 배 선생이 반대쪽 끝을 잡고 풀어 주며 흥얼거린다.',
    story: ['이제 대조표를 코드로 만들어요. 이유 칸은 똑같은 문장이 아니어도 「10년」 이야기를 하면 돼요.', MOCK, '배 선생: "그런데 이유가 반대로 말하면 틀린 거란다."'],
    learn: '칸의 종류마다 다른 기준으로 채점하기',
    notes: ['**낱말 in 글자**: 글자 안에 그 낱말이 들어 있으면 참이에요.', '**A and not B**: A가 맞고 B는 아닐 때 참이에요.', '**==**는 두 값이 똑같으면 참이에요.', '**딕셔너리.items()**: 이름과 값을 짝으로 하나씩 꺼내요.', '`score += ok`처럼 참을 더하면 1, 거짓을 더하면 0이 더해져요.', '**len(묶음)**: 몇 개가 들었는지 세요.', '낱말이 들어 있는지만 보는 채점은 간단한 대신 놓치는 표현도 있어요. 이유 칸은 사람이 한 번 더 읽어 보면 좋아요.'],
    ex: 'note = "바퀴가 빠짐"\nprint("바퀴" in note)                       # True\nprint("바퀴" in note and not "멀쩡" in note)  # True',
    given: ['`answer` 정답. 이유 칸에는 들어 있어야 할 낱말을 적음', '`results` 설정 두 개로 돌린 결과', '`OPPOSITE` 정답인 방법과 반대되는 말'],
    help: '`grade("이유", ...)`만 따로 불러 보면 어떤 문장이 맞음이 되는지 알 수 있어요.',
  }, '설정마다 칸별로 정답, 결과, O나 X를 출력하고, 이어서 맞은 칸의 수를 출력하세요.',
`answer = {"방법": "부품 주문", "이유": "10년", "신호등": "노랑"}
OPPOSITE = "바로 수리"  # 이유에 있으면 안 되는 말
results = {
    "설정 #1": {"방법": "부품 주문", "이유": "산 지 13년으로 10년을 넘음", "신호등": "초록"},
    "설정 #2": {"방법": "부품 주문", "이유": "10년을 넘었지만 바로 수리 가능", "신호등": "노랑"},
}

# 칸 하나를 채점해 참이나 거짓을 돌려줘요
def grade(key, right, got):
    if key == "이유":
        #@1 ① 글자 안에 들어 있는지 묻는 말(영어 두 글자)
        #@1 ② 「아니다」를 뜻하는 말(영어 세 글자)
        return right {{in}} got and {{not}} OPPOSITE in got
    #@1 ③ 두 값이 똑같은지 묻는 기호(두 글자)
    return right {{==}} got

for name, result in results.items():
    score = 0
    for key, right in answer.items():
        ok = grade(key, right, result[key])  #@2 grade로 이 칸을 채점해 ok에 담기
        score += ok
        print(name, "|", key, "|", right, "|", result[key], "|", "O" if ok else "X")  #@3 설정, 칸, 정답, 결과, O나 X를 「|」로 나눠 출력
    print(name, f"맞은 칸 {score}/{len(answer)}")  #@3 설정 이름과 「맞은 칸 몇/전체」 출력`),

  steps('7-5', U7, 4, '전체 점수 뒤에 숨은 유형', {
    scene: '알록달록한 천으로 덮인 탑의 천을 소이가 걷어 내자 유형마다 높이가 다른 층이 드러나고, 배 선생이 가장 낮은 층에 손을 얹는다.',
    story: ['전체 일치율은 90%였어요. 그럴듯해 보이죠?', '배 선생: "유형마다 나눠 보면 이야기가 달라질 거다."', MOCK],
    learn: '한 번은 통틀어, 한 번은 유형마다 일치율 내기',
    notes: ['**sum(목록)**: 목록의 수를 모두 더해요.', '**r[번호]**: 묶음 r에서 그 자리의 값을 꺼내요. 자리 번호는 0부터 세요. `("정상", 4, 4)`에서 유형이 0번이에요.', '**[r for r in rows if 조건]**: 조건에 맞는 것만 골라 새 목록을 만들어요.', '**f"{값:.0%}"**: 0.75 같은 값을 75%로 보여 줘요.', '칸이 없으면 나눌 수 없어요. 0으로 나누면 오류가 나니 먼저 확인해요.'],
    ex: 'print(sum([3, 4]))                      # 7\nprint([n for n in [1, 5, 8] if n > 4])   # [5, 8]\nprint(f"{3 / 4:.0%}")                   # 75%',
    given: ['`rows` 유형, 맞은 칸, 전체 칸', '`TYPES` 유형 이름 네 개'],
    help: '예외만 골라낸 목록을 먼저 출력해 두 건이 맞게 모였는지 보세요.',
  }, '전체 일치율을 출력한 뒤 유형별 일치율을 출력하세요. 칸이 없는 유형은 「시험하지 않음」이라고 출력하세요.',
`TYPES = ["정상", "변형", "예외", "저품질"]
rows = [
    ("정상", 4, 4), ("정상", 4, 4), ("변형", 4, 4),
    ("예외", 3, 4), ("예외", 3, 4),
]

# 묶음의 일치율을 글자로 돌려줘요
def rate(group):
    #@1 ① 맞은 칸이 들어 있는 자리 번호(유형이 0번)
    right = sum([r[{{1}}] for r in group])
    total = sum([r[2] for r in group])
    #@1 ② 칸이 하나도 없을 때의 전체 칸 수
    if total == {{0}}:
        return "시험하지 않음"
    #@1 ③ 비율을 퍼센트로 보여 주는 기호(한 글자)
    return f"{right}/{total} = {right / total:.0{{%}}}"

print("전체", rate(rows))
for name in TYPES:
    group = [r for r in rows if r[0] == name]  #@2 rows에서 유형이 name인 것만 골라 group에 담기
    print(name, rate(group))  #@3 유형 이름과 rate로 구한 일치율 출력`),

  steps('7-6', U7, 5, '여러 건을 코드로 돌리고 대조하기', {
    scene: '접수창구에 장난감이 길게 줄을 서고, 소이가 번호표를 차례로 뽑아 나눠 주자 배 선생이 다 고친 장난감을 하나씩 내밀며 활짝 웃는다.',
    story: ['드디어 접수표 네 건을 한꺼번에 돌려요. 올리고, 부탁하고, 끝날 때까지 물어보는 일을 파일마다 되풀이해요.', '`FakeStudio`는 진짜 서버를 흉내 낸 연습용 도구예요. 실제로는 인터넷 너머의 서버가 이 일을 해 줘요.', MOCK],
    learn: '업로드, Job 생성, Job 조회를 반복하고 정답표와 대조하기',
    notes: ['**클래스(class)**: 자료와 그 자료로 할 일을 한데 묶어 둔 설계도예요. `studio = FakeStudio()`는 설계도로 도구 하나를 만드는 줄이에요.', '**메서드**: `studio.upload(...)`처럼 점 뒤에 붙여 부르는, 도구가 할 줄 아는 일이에요. 안은 이미 만들어져 있으니 부르기만 하면 돼요.', '**create_job(model, config_id, file_id)**: 괄호에 넣는 차례가 정해져 있어요. 맨 앞 `model` 자리에는 AI 모델 이름이 아니라 **Agent ID**를 넣어요. 실제 Upstage에서도 `model`이라는 이름으로 Agent ID를 보내요.', '**while 조건**: 조건이 맞는 동안 되풀이해요. 끝났거나 실패하면 멈추게 해야 영원히 돌지 않아요.', '**상태**: `in_progress`는 진행 중, `completed`는 끝남, `failed`는 실패예요. 실제로는 취소를 뜻하는 `cancelling`, `cancelled`도 있어요.', '실제로 부를 때는 다시 묻기 전에 몇 초 쉬고, 최대 횟수도 정해 둬요.'],
    ex: 'state = "진행"\nturn = 0\nwhile state == "진행":\n    turn += 1\n    state = "끝" if turn == 3 else "진행"\nprint(turn, state)   # 3 끝',
    given: ['`studio` 연습용 도구. `upload`, `create_job`, `get_job`을 부를 수 있음', '`AGENT_ID`, `CONFIG_ID` 부를 워크플로우와 설정', '`answers` 파일마다의 정답'],
    help: '파일 하나만 골라 `file_id`, `job_id`, `job`을 차례로 출력해 보면 무엇이 오가는지 보여요.',
  }, '파일마다 실행해 정답과 대조한 결과를 출력하세요. 실패한 파일은 다시 돌릴 목록에 모아 마지막에 출력하세요.',
`# 진짜 서버를 흉내 낸 연습용 도구예요. 고치지 않고 부르기만 해요
class FakeStudio:
    SAVED = {"곰.pdf": "바로 수리", "팽이.pdf": "바로 수리", "로봇.pdf": "부품 주문", "연.pdf": None}
    def __init__(self):
        self.files, self.jobs = {}, {}
    def upload(self, name):
        file_id = f"file_{len(self.files) + 1}"
        self.files[file_id] = name
        return file_id
    def create_job(self, model, config_id, file_id):
        job_id = f"job_{len(self.jobs) + 1}"
        self.jobs[job_id] = {"name": self.files[file_id], "asked": 0}
        return job_id
    def get_job(self, job_id):
        job = self.jobs[job_id]
        job["asked"] += 1
        if job["asked"] < 2:
            return {"status": "in_progress"}
        method = self.SAVED[job["name"]]
        return {"status": "completed", "방법": method} if method else {"status": "failed"}

studio = FakeStudio()
AGENT_ID, CONFIG_ID = "agent_toy", "6"
answers = {"곰.pdf": "바로 수리", "팽이.pdf": "다시 묻기", "로봇.pdf": "부품 주문", "연.pdf": "바로 수리"}

# 파일 하나를 올리고, 실행하고, 끝날 때까지 물어봐요
def run_one(name):
    #@1 ① 파일을 올리는 메서드 이름(영어 여섯 글자)
    file_id = studio.{{upload}}(name)
    #@1 ② 앞에서 받은 문서 번호가 담긴 변수
    job_id = studio.create_job(AGENT_ID, CONFIG_ID, {{file_id}})
    job = studio.get_job(job_id)
    #@1 ③ 아직 진행 중이라는 상태(영어, 밑줄 포함)
    while job["status"] == "{{in_progress}}":
        job = studio.get_job(job_id)
    return job

again = []
for name, right in answers.items():
    job = run_one(name)  #@2 run_one으로 name을 실행한 결과를 job에 담기
    if job["status"] == "failed":  #@3 상태가 실패(failed)면
        again.append(name)  #@3 again 끝에 name 더하기
        print(name, "실패")  #@3 파일 이름과 「실패」 출력
    else:  #@3 실패가 아니면
        print(name, job["방법"], "O" if job["방법"] == right else "X")  #@3 파일 이름, 나온 방법, 정답과 같으면 O 다르면 X 출력
print("다시 돌릴 파일:", again)  #@3 「다시 돌릴 파일:」과 again 출력`),
];
