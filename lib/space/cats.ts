// 골목 길고양이 여섯 마리(GAME-277, 2026-12-23 사용자 「길고양이들은 어디갔어」 → 「확정하고 만들어」 · 「고양이들은 돌아다니게 하면 좋을거같은데」).
// 데이터 분석 퀴즈를 낸다(DB 202612240070). 정해 둔 길을 걷다가 멈춰 앉거나 존다.
// 자리는 지금 시각으로 계산해서 서버 없이도 모두의 화면에서 같다. 말을 걸면 내 화면에서만 멈추고, 끝나면 조금 빨리 걸어 제 시각을 따라잡는다.
import type { Npc } from './npcs.ts';

export type CatPose = 'walk' | 'sit' | 'sleep';
interface Stop { x: number; y: number; /** 멈춰 있는 초. 0이면 지나간다 */ rest?: number; pose?: CatPose }
export interface Cat extends Npc { path: Stop[]; /** 걷는 빠르기(1초에 px) */ speed: number; pose: CatPose; left: boolean }

const cat = (c: Omit<Cat, 'x' | 'y' | 'pose' | 'left'>): Cat => ({ ...c, x: c.path[0].x, y: c.path[0].y, pose: 'sit', left: false });
export const CATS: Cat[] = [
  cat({ id: 'hotteok', name: '호떡', breed: '치즈 태비 · 빵집 앞 대장', h: 153, speed: 72,
    path: [{ x: 727, y: 1010, rest: 11 }, { x: 960, y: 1250 }, { x: 1900, y: 1290, rest: 7 }, { x: 2300, y: 1400, rest: 10, pose: 'sleep' }, { x: 1300, y: 1400, rest: 5 }, { x: 640, y: 1300 }],
    talk: ['냐~ 이 골목은 내가 다 꿰고 있어. 소라네 빵이 몇 시에 나오는지도 말이야.', '빵은 어제 하루만 보고 굽는 게 아니래. 같은 요일끼리 봐야 한대!', '나랑 데이터 퀴즈 하나 풀래? 골목 캐릭터로 오면 발자국이 두 배야.'],
    idle: ['식빵 굽는 중이야.', '갓 구운 냄새다냥.'] }),
  cat({ id: 'bangul', name: '방울', breed: '삼색 고양이 · 꽃집 단골', h: 146, speed: 64,
    path: [{ x: 3281, y: 1000, rest: 12 }, { x: 3520, y: 1240 }, { x: 4400, y: 1280, rest: 8 }, { x: 4950, y: 1330, rest: 6 }, { x: 4200, y: 1420 }, { x: 3300, y: 1400, rest: 13, pose: 'sleep' }],
    talk: ['딸랑~ 방울 소리 들었어? 나야, 방울이.', '그래프는 예쁜 것보다 질문에 맞는 게 좋은 거래. 단비가 그랬어.', '흐름은 선, 비교는 막대! 이것만 알아도 반은 맞혀.'],
    idle: ['딸랑딸랑~', '꽃향기 좋다냥.'] }),
  cat({ id: 'yangmal', name: '양말', breed: '턱시도 · 정비소 야간 근무', h: 148, speed: 84,
    path: [{ x: 994, y: 2260, rest: 9 }, { x: 1617, y: 2240, rest: 6 }, { x: 2050, y: 2420 }, { x: 2300, y: 2600, rest: 10, pose: 'sleep' }, { x: 1500, y: 2640 }, { x: 760, y: 2480, rest: 7 }],
    talk: ['…왔어? 하얀 양말은 원래 신고 태어난 거야.', '이상한 값을 봤다고 바로 지우면 안 돼. 왜 그런지 먼저 물어봐야지.', '재이는 꼭 두 번 재. 그래서 믿을 만해.'],
    idle: ['발밑 조심해.', '기름 냄새도 정들면 괜찮아.'] }),
  cat({ id: 'deungeo', name: '등어', breed: '고등어 태비 · 공원 체조 반장', h: 148, speed: 92,
    path: [{ x: 4420, y: 2210, rest: 7 }, { x: 4780, y: 2300 }, { x: 5080, y: 2330, rest: 12, pose: 'sleep' }, { x: 4700, y: 2560, rest: 5 }, { x: 3900, y: 2560 }, { x: 4080, y: 2280, rest: 8 }],
    talk: ['기지개 쭉~! 앉아만 있으면 머리도 굳는다냥.', '평균은 큰 값 하나에 확 끌려가. 가운데 값도 같이 봐!', '쉬운 것부터 하나씩! 그래야 오래 풀어.'],
    idle: ['하나, 둘, 쭉~', '돗자리 자리 있나?'] }),
  cat({ id: 'mokhwa', name: '목화', breed: '흰 고양이 · 시계탑 지킴이', h: 146, speed: 58,
    path: [{ x: 2494, y: 2330, rest: 13 }, { x: 3000, y: 2300 }, { x: 3455, y: 2220, rest: 9 }, { x: 3300, y: 2620, rest: 11, pose: 'sleep' }, { x: 2700, y: 2560 }],
    talk: ['시계탑이 울리면 하루의 기록이 한 줄 늘어난단다.', '내 두 눈은 색이 달라. 같은 표도 두 번 다르게 보면 새로운 게 보이지.', '표 두 개를 이을 때는 같은 이름표(번호)를 먼저 찾으렴.'],
    idle: ['째깍째깍…', '천천히 보렴.'] }),
  cat({ id: 'kkaebi', name: '깨비', breed: '아기 카오스 · 야시장 막내', h: 127, speed: 104,
    path: [{ x: 441, y: 3300, rest: 5 }, { x: 1116, y: 3320, rest: 4 }, { x: 1772, y: 3300, rest: 6 }, { x: 2560, y: 3340, rest: 4 }, { x: 2860, y: 3400 }, { x: 2300, y: 3400, rest: 9, pose: 'sleep' }, { x: 900, y: 3400 }],
    talk: ['언니! 오빠! 나 숫자 열까지 셀 줄 안다? 하나, 둘, 다섯!', '야시장 날에는 생선 꼬치 파는 데서 만나!', '같이 퀴즈 풀자! 틀려도 내일 또 내 줄게!'],
    idle: ['우다다다!', '저거 뭐야? 저거!'] }),
];

/** 한 바퀴 시간표: 걷기와 쉬기를 번갈아 적는다 */
interface Leg { until: number; from: Stop; to: Stop; rest: boolean }
const PLAN = new Map<string, Leg[]>();
function plan(c: Cat): Leg[] {
  let legs = PLAN.get(c.id);
  if (!legs) {
    legs = []; let t = 0;
    c.path.forEach((from, i) => {
      const to = c.path[(i + 1) % c.path.length];
      if (from.rest) legs!.push({ until: t += from.rest * 1000, from, to, rest: true });
      legs!.push({ until: t += Math.hypot(to.x - from.x, to.y - from.y) / c.speed * 1000, from, to, rest: false });
    });
    PLAN.set(c.id, legs);
  }
  return legs;
}
/** 그 시각에 고양이가 있는 자리 */
export function catAt(c: Cat, now: number): { x: number; y: number; pose: CatPose; left: boolean } {
  const legs = plan(c), all = legs[legs.length - 1].until, t = ((now % all) + all) % all;
  const i = legs.findIndex((l) => t < l.until), l = legs[i], start = i ? legs[i - 1].until : 0, k = (t - start) / (l.until - start);
  const left = l.to.x < l.from.x;
  if (l.rest) return { x: l.from.x, y: l.from.y, pose: l.from.pose ?? 'sit', left };
  return { x: l.from.x + (l.to.x - l.from.x) * k, y: l.from.y + (l.to.y - l.from.y) * k, pose: 'walk', left };
}

const lag = new Map<string, number>(), hold = new Map<string, number>();
let last = 0;
/** 내가 부른 고양이는 잠깐 그 자리에서 기다린다 */
export const holdCat = (id: string, ms = 12000) => { hold.set(id, Date.now() + ms); };
/** 고양이들의 지금 자리를 CATS에 적는다(말 걸기 거리 계산도 이 값을 쓴다). busy = 지금 이야기 중인 고양이 */
export function moveCats(now: number, busy?: string | null): void {
  const dt = last && now - last < 1000 ? now - last : 0;
  last = now;
  for (const c of CATS) {
    const stay = c.id === busy || (hold.get(c.id) ?? 0) > now;
    // 멈춘 동안 늦어진 만큼은 절반 더 빨리 걸어 따라잡는다
    const late = Math.max(0, (lag.get(c.id) ?? 0) + (stay ? dt : -dt / 2));
    lag.set(c.id, late);
    const p = catAt(c, now - late);
    c.x = Math.round(p.x); c.y = Math.round(p.y); c.left = p.left;
    c.pose = stay && p.pose === 'walk' ? 'sit' : p.pose;
  }
}
