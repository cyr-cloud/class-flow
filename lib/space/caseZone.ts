/** 사건이 열리는 존: 가야 하는 존 가운데 가장 나중에 열리는 곳(2026-12-29 사용자 「사건 수첩에도 어떤 존에서 열리는지 같이 적어주면 좋을듯」) */
const ZONE_ORDER = ['village', 'office', 'medieval', 'fantasy', 'creator', 'golmok'];
export const caseZone = (zones: readonly string[]) => zones.reduce((a, z) => (ZONE_ORDER.indexOf(z) > ZONE_ORDER.indexOf(a) ? z : a), zones[0] ?? 'village');

/** 열어야 들어가는 존과 여는 방법. 조건은 DB <존>_open_for_me 와 같다(기본 캐릭터 여덟 명을 다 모으거나, 그 존의 캐릭터가 한 명이라도 있으면).
 *  2026-12-31 사용자 「안내만 해줘, 렙 올려야 풀수있다고」 */
const LOCK_ZONE: Record<string, [name: string, before: string]> = { medieval: ['중세 왕국', '오피스'], fantasy: ['판타지 모험대', '중세 왕국'], creator: ['크리에이터 스튜디오', '판타지 모험대'], golmok: ['골목 마을', '크리에이터 스튜디오'] };
export const LOCK_ZONES = Object.keys(LOCK_ZONE);
/** 잠긴 존 가운데 가장 먼저 열어야 할 곳을 여는 방법. 잠긴 곳이 없으면 null */
export function howToOpen(locked: string[]): string | null {
  const first = LOCK_ZONES.find((z) => locked.includes(z));
  if (!first) return null;
  const all = LOCK_ZONES.filter((z) => locked.includes(z)).map((z) => LOCK_ZONE[z][0]).join(', ');
  return `${all} 존을 열어야 풀 수 있어요. 레벨을 올려 ${LOCK_ZONE[first][1]} 기본 캐릭터를 모두 모으거나, ${LOCK_ZONE[first][0]} 캐릭터가 ${first === 'medieval' || first === 'fantasy' ? '한 명이라도 있으면(발자국 상점에서도 데려올 수 있어요)' : '한 명이라도 있으면'} 열려요.`;
}
