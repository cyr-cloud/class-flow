import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isShowcaseState, type ShowcaseState } from './model';

// 아지트에 보이기 (GAL-10). 권한은 DB 함수(202612280070)가 확인한다. 함수가 아직 없으면(배포 순서) null로 돌려 화면에서 숨긴다.
export interface QueueItem {
  post_id: string; state: Exclude<ShowcaseState, 'off'>; lesson_number: number; lesson_title: string;
  title: string; body: string; images: string[]; links: string[]; author: string; agreed_at: string;
}

export async function setShowcase(client: SupabaseClient, postId: string, agree: boolean): Promise<ShowcaseState | null> {
  const { data, error } = await client.rpc('azit_showcase_set', { p_post: postId, p_agree: agree });
  return !error && isShowcaseState(data) ? data : null;
}
export async function myShowcase(client: SupabaseClient, postId: string): Promise<ShowcaseState | null> {
  const { data, error } = await client.rpc('azit_showcase_mine', { p_post: postId });
  return !error && isShowcaseState(data) ? data : null;
}
export async function showcaseQueue(client: SupabaseClient): Promise<QueueItem[] | null> {
  const { data, error } = await client.rpc('azit_showcase_queue');
  return error ? null : (data as QueueItem[] | null) ?? [];
}
