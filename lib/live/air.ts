// 실시간 강의 방송(CLS-144, 2026-12-31 사용자 「강사 카메라랑 마이크, 공유 켤수있게」 「원하는 탭, 원하는 창만 공유도 가능하게」).
// 강사가 켠 것의 번호만 수업 상태에 두고, 소리와 화면은 Cloudflare 중계로 간다. 녹화하지 않는다.
export const AIR_KINDS = ['mic', 'cam', 'screen', 'sound'] as const;
export type AirKind = (typeof AIR_KINDS)[number];
/** push = 강사가 보내는 중계 연결. 0은 꺼짐, 숫자는 켤 때마다 오르는 번호 */
export interface LiveAir { push: string; mic: number; cam: number; screen: number; /** 공유한 탭의 소리 */ sound: number }
export function checkAir(v: unknown): LiveAir | null {
  if (v === null) return null;
  const a = v as Partial<LiveAir>;
  if (!a || typeof a !== 'object' || typeof a.push !== 'string' || !/^[\w-]{16,80}$/.test(a.push) || !AIR_KINDS.every((k) => Number.isInteger(a[k]) && a[k]! >= 0 && a[k]! < 1e6)) throw new Error('방송 상태를 확인해 주세요.');
  return AIR_KINDS.some((k) => a[k]) ? { push: a.push, mic: a.mic!, cam: a.cam!, screen: a.screen!, sound: a.sound! } : null;
}
/** 방송하는 사람의 자리 이름. 수업마다 강사 한 명 */
export const AIR_HOST = 'teacher';
export const airTrack = (kind: AirKind, n: number) => `air.${kind}.${n}`;
