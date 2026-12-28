'use server';
// 아지트에 보일 결과물 확인과 새 프롬프트 가져오기 (GAL-10). 관리자만. DB 함수·RLS가 한 번 더 막는다.
import { revalidatePath } from 'next/cache';
import { checkAdmin } from '@/lib/auth/admin';
import { isPostId } from '@/lib/gallery/model';
import { createUserClient } from '@/lib/supabase/server';

export type ShowcaseResult = { ok: boolean; message: string };

async function adminClient() {
  return (await checkAdmin({ readOnly: false })).access === 'admin' ? createUserClient() : null;
}

export async function reviewShowcase(input: { postId: string; show: boolean }): Promise<ShowcaseResult> {
  if (!isPostId(input.postId) || typeof input.show !== 'boolean') return { ok: false, message: '잘못된 요청입니다.' };
  const client = await adminClient();
  if (!client) return { ok: false, message: '관리자만 할 수 있어요.' };
  const { data, error } = await client.rpc('azit_showcase_review', { p_post: input.postId, p_show: input.show });
  if (error || data !== true) return { ok: false, message: '처리하지 못했어요. 올린 사람이 취소했을 수 있으니 새로고침해 주세요.' };
  revalidatePath('/admin/showcase');
  return { ok: true, message: input.show ? '공개했어요. 아지트를 새로고침하면 나와요.' : '아지트에 공개하지 않아요.' };
}
