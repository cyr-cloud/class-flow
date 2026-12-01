// 캐릭터·마을을 쓸 수 있는지의 상태와 안내 문구 (GAME-46)

/** open 쓸 수 있음 · paused 점검 중 · banned 이용 정지 · setup 동의나 닉네임이 없음 · hidden 아직 공개 전 */
export type GameState = 'open' | 'paused' | 'banned' | 'setup' | 'hidden';
const STATES: readonly string[] = ['open', 'paused', 'banned', 'setup', 'hidden'];
/** 모르는 값이면 닫힌 것으로 본다 */
export const gameState = (raw: unknown): GameState => (typeof raw === 'string' && STATES.includes(raw) ? (raw as GameState) : 'hidden');

export const GAME_NOTICE: Record<'paused' | 'banned' | 'setup', { icon: string; title: string; text: string }> = {
  paused: { icon: '🛠️', title: '지금은 점검 중이에요', text: '모은 캐릭터와 의상은 그대로 있어요. 점검이 끝나면 다시 만날 수 있어요.' },
  banned: { icon: '🔒', title: '이용이 정지된 계정이에요', text: '정지된 동안에는 캐릭터와 마을을 쓸 수 없어요. 궁금한 점은 강사님께 물어봐 주세요.' },
  setup: { icon: '📝', title: '가입을 먼저 마쳐 주세요', text: '약관 동의와 닉네임을 마치면 캐릭터와 마을을 쓸 수 있어요.' },
};
/** API가 막을 때 하는 말 */
export const gameMessage = (state: GameState): string => (state === 'paused' ? '지금은 점검 중이에요. 잠시 뒤 다시 와 주세요.' : state === 'banned' || state === 'setup' ? GAME_NOTICE[state].title : '아직 준비 중이에요.');
