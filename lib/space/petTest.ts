// 관리자 드래곤 테스트 (2026-12-04 사용자 「관리자 계정은 드래곤 테스팅해볼수있게 모든 드래곤 단계별로 다 써볼수있게 해줘」).
// 관리자가 고른 드래곤·단계를 이 탭(sessionStorage)에 기억해 두고, 입장권을 받을 때 함께 보낸다.
// 사이트는 관리자일 때만 이 값을 입장권에 싣는다(DB의 내 드래곤·단계는 바뀌지 않는다).
import { parsePetTag } from './pets.ts';

const KEY = 'space:testPet';
export function readTestPet(): string {
  try { const v = sessionStorage.getItem(KEY) ?? ''; return parsePetTag(v) ? v : ''; } catch { return ''; }
}
export function writeTestPet(tag: string) {
  try { if (tag && parsePetTag(tag)) sessionStorage.setItem(KEY, tag); else sessionStorage.removeItem(KEY); } catch { /* 저장 못 하면 테스트만 안 된다 */ }
}
/** /api/space/join에 보낼 내용 */
export const joinPayload = (): { testPet?: string } => { const t = readTestPet(); return t ? { testPet: t } : {}; };
