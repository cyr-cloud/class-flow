import 'server-only';
import { characterFiles } from '@/lib/characters/files';
import { COSTUMES, costumePath, imagePath, jobPath, seasonPath, SHEEP } from '@/lib/characters/model';
import { createUserClient } from '@/lib/supabase/server';

// 크리스마스 선물상자 (GAME-65, 2026-12-02 사용자 결정). 12월 하루 한 번.
// 알 20%(1~32번, 기본 70·희귀 25·전설 5, 등급 안에서 오피스·중세 왕국 반씩 — 2026-12-03 DB 0028) · 의상 10%(가진 캐릭터의 의상, 이미 있으면 발자국 50) · 발자국 40%(1~100, 많을수록 드물게 — 2026-12-04 DB 0042) · 꽝 30%.
// 가진 캐릭터가 알에서 나오면 발자국 50(등급 상관없이, 2026-12-04).
// 뽑기와 하루 한 번은 DB 함수(open_xmas_box)가 지킨다.

export interface BoxResult { result: 'egg' | 'costume' | 'steps' | 'none'; amount: number; duplicate: boolean; character: { id: number; name: string; job: string; say: string; image: string | null; /** 기본·희귀·전설(GAME-94) */ grade: string } | null; /** 의상을 받았으면 그 이름과 그림 */ costume: { name: string; image: string | null } | null; /** 새 전설 캐릭터를 뽑았을 때 마을 축하 알림 표(GAME-94) */ lucky?: string }
export interface BoxToday { open: boolean; got: BoxResult | null }

async function withCharacter(r: { result: BoxResult['result']; character: number | null; costume?: string | null; duplicate: boolean; amount: number }): Promise<BoxResult> {
  if (!r.character) return { result: r.result, amount: Number(r.amount), duplicate: !!r.duplicate, character: null, costume: null };
  const files = await characterFiles();
  const c = files?.roster.find((x) => x.id === r.character);
  const look = r.costume === 'xmas2026' || r.costume === 'job' || r.costume === SHEEP ? r.costume : null;
  return {
    result: r.result, amount: Number(r.amount), duplicate: !!r.duplicate,
    costume: look ? { name: `${COSTUMES[look].icon} ${COSTUMES[look].name}`, image: files?.url.get(look === 'job' ? jobPath(r.character) : look === SHEEP ? seasonPath(SHEEP, r.character, 'stand') : costumePath(r.character, 'stand')) ?? null } : null,
    character: { id: r.character, name: c?.name ?? `캐릭터 ${r.character}`, job: c?.job ?? '', say: c?.say ?? '', image: files?.url.get(imagePath(r.character)) ?? null, grade: c?.g ?? '기본' },
  };
}

/** xmas: 크리스마스 선물상자, sheep: 새해 붉은 양 선물(GAME-335, DB 202612302100). 규칙은 같고 나오는 범위만 다르다 */
export type BoxEvent = 'xmas' | 'sheep';

export async function boxToday(event: BoxEvent = 'xmas'): Promise<BoxToday | null> {
  const { data, error } = await (await createUserClient({ readOnly: true })).rpc(event === 'sheep' ? 'sheep_box_today' : 'xmas_box_today');
  if (error || !data) return null;
  return { open: !!data.open, got: data.got ? await withCharacter(data.got) : null };
}

/** 연다. 막히면 { error } */
export async function openBox(event: BoxEvent = 'xmas'): Promise<BoxResult | { error: string }> {
  const { data, error } = await (await createUserClient()).rpc(event === 'sheep' ? 'open_sheep_box' : 'open_xmas_box');
  if (error) return { error: error.code === 'P0001' ? error.message : '상자를 열지 못했어요. 잠시 뒤 다시 해 주세요.' };
  return withCharacter(data);
}
