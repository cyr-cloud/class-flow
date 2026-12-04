import 'server-only';
import { characterFiles } from '@/lib/characters/files';
import { imagePath } from '@/lib/characters/model';
import { createUserClient } from '@/lib/supabase/server';

/** 레벨로 새로 얻은 캐릭터 한 명(획득 창에 보일 것만) */
export interface NewCharacter { id: number; name: string; job: string; say: string; image: string | null }
/** bonus: 그 레벨 캐릭터를 이미 가지고 있어 대신 받은 발자국(칸마다 100, 2026-12-04) */
export interface LevelClaim { level: number; got: NewCharacter[]; bonus: number }

/** 닿은 레벨의 캐릭터를 받는다(캐릭터 조건표 v4, DB claim_level_characters). 실패하면 null */
export async function claimLevel(): Promise<LevelClaim | null> {
  try {
    const { data, error } = await (await createUserClient()).rpc('claim_level_characters');
    if (error || !data) return null;
    const ids = (Array.isArray(data.got) ? data.got : []).filter((n: unknown): n is number => Number.isInteger(n));
    const bonus = Number(data.bonus) || 0;
    if (!ids.length) return { level: Number(data.level), got: [], bonus };
    const files = await characterFiles();
    const got = ids.map((id: number) => {
      const c = files?.roster.find((r) => r.id === id);
      return { id, name: c?.name ?? `캐릭터 ${id}`, job: c?.job ?? '', say: c?.say ?? '', image: files?.url.get(imagePath(id)) ?? null };
    });
    return { level: Number(data.level), got, bonus };
  } catch {
    return null;
  }
}
