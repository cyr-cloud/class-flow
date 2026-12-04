// 소원 분수의 오늘의 운세 (GAME-98, 2026-12-05 사용자 「분수대로 만들어」).
// 미리 써 둔 문구 묶음에서 사람(회원 id)과 날짜(한국 시간)로 골라 조합한다. 같은 날에는 몇 번을 눌러도 같은 운세.
// AI로 그때그때 만들지 않는다(비용·엉뚱한 말 방지). 생년월일은 묻지 않는다. 순수 함수만 둬서 테스트한다.

export interface Fortune { date: string; stars: number; total: string; study: string; tip: string; color: string; number: number }

// 별 수에 맞는 총운. 2026-12-05 사용자 「나쁜 운세를 넣어야 현실성 있는 거 아냐?」 → 별 1~2개(조심하는 날)도 나온다.
// 학생이 보는 화면이라 겁주는 말 대신 「이렇게 하면 괜찮아요」를 붙인다.
const GOOD = [
  '작은 시작이 큰 흐름을 만드는 날이에요. 미뤄 둔 일 하나만 먼저 끝내 보세요.',
  '주변 사람의 한마디에서 좋은 힌트를 얻는 날이에요.',
  '오늘은 새로운 걸 시도하기 좋은 날이에요. 처음 보는 기능을 한 번 눌러 보세요.',
  '꾸준함이 빛나는 날이에요. 어제 하던 걸 이어서 하면 운이 따라와요.',
  '누군가를 도와주면 그 기운이 나에게 돌아오는 날이에요.',
  '평소보다 집중력이 높은 날이에요. 어려운 일을 오전에 해 보세요.',
  '반가운 소식이 들려올 수 있어요. 알림을 한 번 더 확인해 보세요.',
  '계획한 대로 착착 맞아떨어지는 날이에요.',
  '웃을 일이 많은 날이에요. 마을 친구에게 먼저 인사해 보세요.',
];
const SO_SO = [
  '조급해하지 않으면 생각보다 술술 풀려요.',
  '정리 정돈 운이 좋아요. 책상이나 폴더를 정리하면 머리도 맑아져요.',
  '실수해도 괜찮은 날이에요. 틀린 만큼 더 빨리 늘어요.',
  '쉬어 가도 괜찮은 날이에요. 잠깐 걷고 오면 아이디어가 떠올라요.',
  '용기 내서 질문하면 답이 금방 나오는 날이에요.',
  '작은 성공을 많이 모으는 날이에요. 체크리스트를 하나씩 지워 보세요.',
  '꼼꼼함이 행운을 부르는 날이에요. 한 번 더 확인하면 실수를 막아요.',
];
const BAD = [
  '오늘은 일이 자꾸 꼬일 수 있어요. 저장 버튼을 평소보다 자주 눌러 두세요.',
  '말이 엇갈리기 쉬운 날이에요. 중요한 건 글로 한 번 더 확인하세요.',
  '서두르면 오타가 나기 쉬운 날이에요. 실행 전에 한 줄씩 다시 읽어 보세요.',
  '기운이 조금 떨어지는 날이에요. 무리하지 말고 쉬는 시간을 꼭 챙기세요.',
  '계획이 틀어질 수 있는 날이에요. 플랜 B를 하나 준비해 두면 든든해요.',
  '깜빡하기 쉬운 날이에요. 할 일과 마감을 메모해 두세요.',
  '에러가 평소보다 많이 나는 날이에요. 그래도 고친 만큼 실력이 늘어요.',
  '괜히 마음이 조급해지는 날이에요. 큰 결정은 하루 미뤄도 괜찮아요.',
];

const STUDY = [
  '반복문이 잘 풀리는 날! for 문으로 한 번에 처리해 보세요.',
  '조건문 운이 좋아요. if · elif · else 순서를 차근차근 따라가 보세요.',
  '프롬프트가 잘 써지는 날이에요. 역할 · 목표 · 형식을 넣어 보세요.',
  '에러 메시지가 친절하게 보이는 날이에요. 마지막 줄부터 읽어 보세요.',
  '복습 운이 최고예요. 지난 퀴즈를 다시 풀면 쏙쏙 들어와요.',
  '데이터 보는 눈이 밝아지는 날이에요. 표를 그래프로 바꿔 보세요.',
  '함수로 묶어 정리하기 좋은 날이에요. 같은 코드가 두 번 나오면 함수로!',
  '새 용어를 외우기 좋은 날이에요. 오늘 배운 단어 세 개만 적어 두세요.',
  '집중하기 25분이 딱 맞는 날이에요. 📖 집중하기를 눌러 보세요.',
  '퀴즈 운이 좋아요. 강아지들에게 말을 걸어 보세요.',
  '리스트와 딕셔너리가 헷갈리지 않는 날이에요.',
  '실습 결과물을 갤러리에 올리면 칭찬을 받을 수 있는 날이에요.',
];

const TIP = [
  '물 한 잔 마시고 시작하기',
  '스트레칭 한 번 하기',
  '오늘 할 일 세 개만 적기',
  '마을 친구에게 응원 보내기',
  '창문 열고 환기하기',
  '좋아하는 노래 한 곡 듣고 시작하기',
  '휴대폰 알림 잠깐 끄기',
  '어제의 나에게 칭찬 한마디',
];

const COLORS = ['모카 브라운', '크림 화이트', '세이지 그린', '하늘색', '라벤더', '코랄 핑크', '머스터드 옐로', '네이비', '민트', '버건디'];

/** 한국 시간 날짜(YYYY-MM-DD) */
export function kstDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** 문자열 → 32비트 숫자(FNV-1a). 같은 입력이면 늘 같은 값 */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

/** 별 수 나누기(100 중): 1개 8 · 2개 17 · 3개 30 · 4개 28 · 5개 17. 열 번에 두세 번은 조심하는 날 */
export function starsOf(roll: number): number {
  return roll < 8 ? 1 : roll < 25 ? 2 : roll < 55 ? 3 : roll < 83 ? 4 : 5;
}

/** 사람과 날짜로 오늘의 운세를 고른다. 같은 사람·같은 날이면 늘 같다 */
export function fortuneOf(userId: string, date: string): Fortune {
  const pick = <T,>(list: readonly T[], salt: string) => list[hash(`${userId}|${date}|${salt}`) % list.length];
  const stars = starsOf(hash(`${userId}|${date}|star`) % 100);
  return {
    date,
    stars,
    total: pick(stars >= 4 ? GOOD : stars === 3 ? SO_SO : BAD, 'total'),
    study: pick(STUDY, 'study'),
    tip: pick(TIP, 'tip'),
    color: pick(COLORS, 'color'),
    number: 1 + (hash(`${userId}|${date}|num`) % 9),
  };
}

export const FORTUNE_COUNTS = { good: GOOD.length, soso: SO_SO.length, bad: BAD.length, total: GOOD.length + SO_SO.length + BAD.length, study: STUDY.length, tip: TIP.length, color: COLORS.length };
