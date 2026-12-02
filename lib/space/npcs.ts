// 마을 강아지 NPC와 처음 온 사람 안내 (GAME-37). 대사는 정해 둔 글이다.

interface Spot { x: number; y: number }
export interface Npc extends Spot { id: string; name: string; breed: string; h: number; talk: string[]; idle: string[] }

export const NPCS: Npc[] = [
  { id: 'wood', name: '우드', breed: '시바', x: 2270, y: 1640, h: 96,
    talk: ['왔구나! 기다렸어! 여긴 같이 공부하는 마을이야.', '왼쪽 위 도서관엔 전자책·녹화 강의가 있고, 왼쪽 아래는 라이브 강의실이야.', '쉬고 싶으면 아래쪽 연못에 가 봐. 식빵이 기다려.'],
    idle: ['왔구나! 기다렸어!', '오늘도 같이 공부하자!', '산책하면서 외우면 더 잘 외워져!'] },
  { id: 'pudding', name: '푸딩', breed: '푸들', x: 960, y: 640, h: 96,
    talk: ['쉿, 여기선 조용히. 자리는 얼마든지 있어.', '책상 옆에서 스페이스나 「앉기」를 누르면 앉을 수 있어.', '한 쪽만 읽어도 오늘의 공부야.'],
    idle: ['쉿, 조용히~', '빈자리 많아. 천천히 골라.'] },
  { id: 'chageun', name: '차근', breed: '닥스훈트', x: 3600, y: 640, h: 92,
    talk: ['천천히 가도 괜찮아. 오늘은 25분만 해 볼까?', '다리는 짧아도 끝까지 가거든. 나처럼.', '집중을 마치면 잠깐 일어나서 걸어 봐.'],
    idle: ['천천히, 차근차근.', '25분만 해 볼까?'] },
  { id: 'latte', name: '라떼', breed: '골든 리트리버', x: 1050, y: 2130, h: 98,
    talk: ['머리 아플 땐 한숨 돌려. 따뜻한 거 한 잔 줄까?', '막히는 문제는 잠깐 두고 와도 도망 안 가.', '카페 자리에서도 집중할 수 있어.'],
    idle: ['따뜻한 거 한 잔 줄까?', '물도 꼭 마셔!'] },
  { id: 'bibi', name: '비비', breed: '몰키', x: 3590, y: 2210, h: 78,
    talk: ['네가 온 것만으로도 박수!', '다른 친구를 누르면 응원을 보낼 수 있어. 조용히 힘이 된대!', '틀려도 괜찮아. 나는 무조건 박수야.'],
    idle: ['짝짝짝!', '네가 온 것만으로도 박수!'] },
  { id: 'sikppang', name: '식빵', breed: '웰시코기', x: 1960, y: 2690, h: 92,
    talk: ['쉬는 것도 공부야. 나랑 물 구경하다 가.', '내 엉덩이가 식빵 같대. 칭찬 맞지?', '쉬었으면 다시 슬슬 가 볼까?'],
    idle: ['쉬는 것도 공부야.', '둥실둥실~'] },
];

export const GUIDE = 'wood';
/** 말을 걸 수 있는 거리 */
export const TALK_DISTANCE = 130;

export function nearNpc(p: Spot, far = TALK_DISTANCE): Npc | null {
  let best: Npc | null = null;
  for (const n of NPCS) {
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (d < far) { best = n; far = d; }
  }
  return best;
}

export const STEPS = ['walk', 'talk', 'focus', 'react', 'avatar'] as const;
export type Step = (typeof STEPS)[number];
export const isStep = (v: unknown): v is Step | 'skip' => v === 'skip' || STEPS.includes(v as Step);

export const QUESTS: Record<Step, { title: string; hint: string; say: string }> = {
  walk: { title: '마을을 걸어 보기', hint: '방향키·조이스틱을 쓰거나 가고 싶은 곳을 눌러 걸어요', say: '먼저 이리저리 걸어 볼래? 방향키나 조이스틱을 쓰거나, 가고 싶은 곳을 눌러 봐!' },
  talk: { title: '우드에게 말 걸기', hint: '광장의 우드 옆에서 E를 누르거나 우드를 눌러요', say: '나를 찾았구나! 앞으로 할 일을 하나씩 알려 줄게.' },
  focus: { title: '앉아서 집중하기', hint: '벤치나 책상 옆에서 「앉기」를 누르고 「집중하기」를 눌러요', say: '이제 벤치나 책상 옆에서 스페이스나 「앉기」를 눌러 봐. 그냥 쉬어도 되고, 「집중하기」를 누르면 25분 같이 집중할 수 있어!' },
  react: { title: '감정 표현 보내기', hint: '아래 👏 ❤️ 😂 👍 🔥 중 하나를 눌러요', say: '말하지 않아도 마음은 보낼 수 있어. 아래 표정 중 하나를 눌러 봐!' },
  avatar: { title: '내 모습 바꿔 보기', hint: '아래 「내 모습」에서 캐릭터와 닉네임을 바꿔요', say: '마지막이야! 아래 「내 모습」을 누르면 마을 안에서 캐릭터와 닉네임을 바꿀 수 있어.' },
};

/** 다음에 할 일. 모두 했거나 건너뛰었으면 null */
export const nextStep = (done: readonly string[]): Step | null => (done.includes('skip') ? null : (STEPS.find((s) => !done.includes(s)) ?? null));
