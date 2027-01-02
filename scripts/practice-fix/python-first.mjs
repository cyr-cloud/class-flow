// 코드 고치기 시범 문제(PRAC-48, 2027-01-03). 파이썬 기초 첫 단원 범위(print, 변수, 숫자와 문자열)만 쓴다. input()은 쓰지 않는다.
// 단원마다 읽고 고치기(edit) → 깨진 것 고치기(bug) → 하나 덧붙이기(add) 순서. 이야기는 새로 만든 사무실(다온, 한 대리).
// key는 한 번 정하면 바꾸지 않는다(문제 id가 바뀐다). 출력 예시는 적지 않는다: 빌드가 solution을 실제로 돌려 만든다.
//   story = 상황 한두 줄 / todo = 할 일 / starter = 처음 코드 / solution = 정답 코드 / explain = 해설 한두 줄
export const COURSE = { key: 'python-first', subject: 'python-fix' };

const U1 = '① print로 출력하기';
const U2 = '② 변수에 담기';
const U3 = '③ 숫자와 문자열';

export const ITEMS = [
  {
    key: 'badge-move', unit: U1, mode: 'edit', level: 1, title: '사원증 글자 바꾸기',
    story: ['다온 씨가 총무팀에서 홍보팀으로 옮겼어요. 자리도 5층으로 바뀌었는데, 사원증에 찍을 글자를 만드는 코드는 예전 그대로예요.'],
    todo: ['부서를 `홍보팀`으로 바꿔요', '자리를 `5층 7번`으로 바꿔요', '이름 줄은 그대로 둬요'],
    starter: `print("이름: 김다온")
print("부서: 총무팀")
print("자리: 3층 12번")`,
    solution: `print("이름: 김다온")
print("부서: 홍보팀")
print("자리: 5층 7번")`,
    explain: ['`print()`는 따옴표 안의 글자를 그대로 찍어요. 그래서 따옴표 안 글자만 바꾸면 출력이 바뀌어요.', '바꾼 줄은 둘째 줄(부서)과 셋째 줄(자리)이에요.'],
  },
  {
    key: 'promo-quote', unit: U1, mode: 'bug', level: 1, title: '찍히지 않는 홍보 문구',
    story: ['한 대리가 매장 앞 화면에 띄울 홍보 문구 세 줄을 급하게 써 두고 회의에 들어갔어요. 그런데 실행하면 한 줄도 나오지 않고 에러만 떠요.'],
    todo: ['먼저 「실행만」을 눌러 에러 글을 읽어요', '에러가 난 줄을 찾아 고쳐요', '문구 세 줄이 모두 나오게 해요'],
    starter: `print("신제품 출시 기념")
print("오늘 하루 전 품목 10% 할인)
print("매장에서 만나요")`,
    solution: `print("신제품 출시 기념")
print("오늘 하루 전 품목 10% 할인")
print("매장에서 만나요")`,
    explain: ['둘째 줄에서 글자를 닫는 따옴표 `"`가 빠졌어요. 파이썬은 글자가 어디서 끝나는지 몰라 실행을 시작하지도 못해요.', '따옴표는 열었으면 같은 줄에서 꼭 닫아요.'],
  },
  {
    key: 'meeting-room', unit: U1, mode: 'add', level: 1, title: '회의 안내에 한 줄 더',
    story: ['다온 씨가 주간 회의 안내를 게시판에 올리려고 해요. 한 대리가 지나가다 말했어요. "장소가 빠졌네요."'],
    todo: ['있는 두 줄은 그대로 둬요', '맨 아래에 `장소: 4층 회의실`을 출력하는 줄을 하나 더 써요'],
    starter: `print("[주간 회의 안내]")
print("시간: 월요일 오전 10시")`,
    solution: `print("[주간 회의 안내]")
print("시간: 월요일 오전 10시")
print("장소: 4층 회의실")`,
    explain: ['`print()` 한 번이 출력 한 줄이에요. 줄을 더 찍고 싶으면 `print()`를 한 줄 더 쓰면 돼요.', '코드는 위에서 아래로 차례대로 실행되니, 맨 아래에 쓴 줄이 맨 마지막에 나와요.'],
  },
  {
    key: 'coffee-total', unit: U2, mode: 'edit', level: 2, title: '커피값 다시 계산하기',
    story: ['팀 회의에 마실 커피를 시키려고 해요. 어제 쓴 계산 코드가 있는데, 오늘은 사람이 늘어 5잔이 필요하고 한 잔 값도 4800원으로 올랐어요.'],
    todo: ['`price`에 담긴 값을 `4800`으로 바꿔요', '`cups`에 담긴 값을 `5`로 바꿔요', '계산하는 줄과 출력하는 줄은 건드리지 않아요'],
    starter: `price = 4500
cups = 3
total = price * cups
print("커피값:", total)`,
    solution: `price = 4800
cups = 5
total = price * cups
print("커피값:", total)`,
    explain: ['값을 변수에 담아 두면 맨 위의 숫자만 바꿔도 아래 계산이 따라 바뀌어요.', '`total = price * cups` 줄은 그대로인데 합계가 24000으로 달라진 이유예요.'],
  },
  {
    key: 'badge-name', unit: U2, mode: 'bug', level: 2, title: '이름이 안 나오는 사원증',
    story: ['새로 온 박서준 씨의 사원증을 찍으려고 해요. 이름과 부서를 변수에 담아 두었는데, 실행하면 `NameError`라는 에러가 떠요.'],
    todo: ['「실행만」을 눌러 에러 글의 마지막 줄을 읽어요', '어떤 이름을 못 찾는다고 하는지 보고 그 줄을 고쳐요', '이름과 부서가 두 줄로 나오게 해요'],
    starter: `name = "박서준"
team = "영업팀"
print("이름:", nmae)
print("부서:", team)`,
    solution: `name = "박서준"
team = "영업팀"
print("이름:", name)
print("부서:", team)`,
    explain: ['셋째 줄에서 변수 이름을 `nmae`로 잘못 썼어요. 위에서 만든 이름은 `name`이라 파이썬이 `nmae`를 찾지 못해요.', '`NameError`가 뜨면 에러 글에 적힌 이름의 철자부터 확인해요.'],
  },
  {
    key: 'card-ext', unit: U2, mode: 'add', level: 2, title: '명함에 내선 번호 넣기',
    story: ['디자인팀 이하늘 씨의 명함 글자를 만드는 코드예요. 이름과 부서만 나오는데, 내선 번호도 넣어 달라는 부탁을 받았어요.'],
    todo: ['변수 `ext`를 만들고 숫자 `2304`를 담아요', '맨 아래에 `내선: 2304`가 나오도록 출력하는 줄을 써요', '있는 줄은 그대로 둬요'],
    starter: `name = "이하늘"
team = "디자인팀"
print(name)
print(team)`,
    solution: `name = "이하늘"
team = "디자인팀"
ext = 2304
print(name)
print(team)
print("내선:", ext)`,
    explain: ['`ext = 2304`처럼 이름을 붙여 값을 담으면 새 변수가 생겨요.', '`print("내선:", ext)`처럼 쉼표로 이으면 글자와 변수 값이 한 칸 띄고 나란히 나와요.'],
  },
  {
    key: 'promo-line', unit: U3, mode: 'edit', level: 2, title: '홍보 문구 구분선 바꾸기',
    story: ['봄맞이 할인 안내문 위아래에 구분선을 넣는 코드예요. 홍보팀에서 선이 너무 짧고 답답해 보인다고 해요.'],
    todo: ['구분선 글자를 `=`에서 `-`로 바꿔요', '구분선 길이를 10칸에서 20칸으로 늘려요', '제목과 출력하는 줄은 그대로 둬요'],
    starter: `line = "=" * 10
title = "봄맞이 할인"
print(line)
print(title)
print(line)`,
    solution: `line = "-" * 20
title = "봄맞이 할인"
print(line)
print(title)
print(line)`,
    explain: ['글자에 숫자를 곱하면 그 글자가 숫자만큼 되풀이돼요. `"-" * 20`은 `-`가 20개 이어진 글자예요.', '첫 줄 하나만 고쳤는데 위아래 구분선이 함께 바뀐 것은 둘 다 `line`을 쓰기 때문이에요.'],
  },
  {
    key: 'snack-sum', unit: U3, mode: 'bug', level: 2, title: '합계가 이상한 간식비',
    story: ['이번 달 간식비와 음료비를 더하는 코드예요. 에러는 없는데 합계가 1억이 넘게 나와서 총무팀이 깜짝 놀랐어요.'],
    todo: ['「실행만」을 눌러 합계가 어떻게 나오는지 봐요', '두 금액이 숫자로 더해지게 고쳐요', '합계가 `20000`으로 나와야 해요'],
    starter: `snack = "12000"
drink = "8000"
total = snack + drink
print("간식비 합계:", total)`,
    solution: `snack = 12000
drink = 8000
total = snack + drink
print("간식비 합계:", total)`,
    explain: ['따옴표로 감싼 `"12000"`은 숫자가 아니라 글자예요. 글자끼리 `+` 하면 더하지 않고 옆으로 이어 붙여요.', '따옴표를 빼서 숫자로 담으면 `+`가 덧셈이 돼요.'],
  },
  {
    key: 'dinner-share', unit: U3, mode: 'add', level: 2, title: '회식비 나누기',
    story: ['어제 회식비를 네 명이 똑같이 나눠 내기로 했어요. 지금 코드는 회식비와 인원만 보여 줘요.'],
    todo: ['한 사람이 낼 돈을 계산해 변수 `each`에 담아요', '맨 아래에 `1인당: 24000`이 나오도록 출력하는 줄을 써요', '소수점 없이 나오게 몫을 구하는 `//`를 써요'],
    starter: `total = 96000
people = 4
print("회식비:", total)
print("인원:", people)`,
    solution: `total = 96000
people = 4
each = total // people
print("회식비:", total)
print("인원:", people)
print("1인당:", each)`,
    explain: ['`//`는 나눈 몫만 돌려줘서 `96000 // 4`는 `24000`이에요.', '`/`로 나누면 `24000.0`처럼 소수점이 붙어 출력 예시와 달라져요.'],
  },
];
