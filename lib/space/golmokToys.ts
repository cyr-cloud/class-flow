import { GOLMOK } from './golmok.ts';

// 골목의 시계탑, 뽑기, 벽화(GAME-362, 2027-01-03 사용자 「골목 마을 마무리」). 뽑기는 SQL 빈칸 맞히기(2027-01-03 사용자 「빈칸 단어 맞추기를 하는게 낫지않나? 발자국주고」). 돈이나 발자국을 내고 뽑는 것이 아니라 문제를 맞혀서 받는다.
export type GolmokToy = 'clock' | 'gacha' | 'wall';
const at = (kind: string) => { const p = GOLMOK.props.find((q) => q.kind === kind)!; return { x: p.x, y: p.y + 30 }; };
export const GOLMOK_TOYS: Record<GolmokToy, { kind: string; label: string; x: number; y: number; r: number }> = {
  clock: { kind: 'gm-clock', label: '🕰️ 골목 시계탑 보기', ...at('gm-clock'), r: 150 },
  gacha: { kind: 'gm-gacha', label: '🔮 SQL 빈칸 뽑기', ...at('gm-gacha'), r: 130 },
  wall: { kind: 'gm-wall', label: '🌼 이번 주 벽화 보기', ...at('gm-wall'), r: 300 },
};
export const nearToy = (p: { x: number; y: number }): GolmokToy | null =>
  (Object.keys(GOLMOK_TOYS) as GolmokToy[]).find((k) => { const t = GOLMOK_TOYS[k]; return Math.abs(p.y - t.y) < 130 && Math.hypot(p.x - t.x, p.y - t.y) < t.r; }) ?? null;

/** 벽화의 꽃: 하루에 한 송이, 맞힌 문제가 많을수록 키가 크다. 가장 많은 날을 100으로 둔다 */
export const flowers = (week: { day: string; n: number }[]) => { const top = Math.max(1, ...week.map((d) => d.n)); return week.map((d) => ({ ...d, tall: d.n ? Math.max(18, Math.round((d.n / top) * 100)) : 0 })); };
