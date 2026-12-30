'use server';
// 야시장 입점 신청 처리(GAME-309). 관리자만. 실제 권한 확인과 돈 계산은 DB 함수가 한다
import { revalidatePath } from 'next/cache';
import { checkAdmin } from '@/lib/auth/admin';
import { stallMessage } from '@/lib/space/stalls';
import { createUserClient } from '@/lib/supabase/server';

export type StallAct = { do: 'ok' } | { do: 'no'; reason: string } | { do: 'cancel'; reason: string; rule: boolean } | { do: 'deliver'; ref: string };
export async function handleStall(id: number, act: StallAct): Promise<{ ok: boolean; message: string }> {
  if (!Number.isSafeInteger(id)) return { ok: false, message: '잘못된 요청입니다.' };
  if ((await checkAdmin({ readOnly: false })).access !== 'admin') return { ok: false, message: '관리자만 할 수 있어요.' };
  const client = await createUserClient();
  const r = act.do === 'cancel' ? await client.rpc('stall_cancel', { p_id: id, p_reason: String(act.reason), p_rule: act.rule === true })
    : act.do === 'deliver' ? await client.rpc('stall_deliver', { p_id: id, p_refs: String(act.ref).split(',').map((x) => x.trim()).filter(Boolean) })
    : await client.rpc('stall_review', { p_id: id, p_ok: act.do === 'ok', p_reason: act.do === 'no' ? String(act.reason) : null });
  if (r.error) return { ok: false, message: stallMessage(r.error, '처리하지 못했어요. 새로고침해서 확인해 주세요.') };
  revalidatePath('/admin/stalls');
  return { ok: true, message: act.do === 'ok' ? '승인했어요.' : act.do === 'no' ? '이유와 함께 돌려보냈어요.' : act.do === 'cancel' ? `취소하고 예약 ${r.data}건의 발자국을 돌려줬어요.` : `옷과 탈것 ${r.data}개를 보냈어요.` };
}
