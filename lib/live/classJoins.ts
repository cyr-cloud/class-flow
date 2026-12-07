import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { AccountJoin, JoinedClass } from './joined';

// 학생 「내 강의실」 계정 저장 (CLS-43b, 2026-12-07). DB: yuco-store migrations/202612070014_class_joins.sql
// 읽기·지우기는 본인 줄만(RLS), 쓰기는 save_class_join·import_class_joins 함수로만.

export async function listMyJoins(client: SupabaseClient): Promise<AccountJoin[] | null> {
  const { data, error } = await client.from('class_joins')
    .select('code, title, name, responder_ids, first_at, last_at')
    .order('last_at', { ascending: false })
    .limit(300);
  if (error) return null;
  return (data ?? []) as AccountJoin[];
}

export async function saveMyJoin(client: SupabaseClient, input: { code: string; title: string; name: string; responderId: string }) {
  const { error } = await client.rpc('save_class_join', { p_code: input.code, p_title: input.title, p_name: input.name, p_responder: input.responderId });
  return !error;
}

export async function importMyJoins(client: SupabaseClient, items: JoinedClass[]): Promise<number | null> {
  const { data, error } = await client.rpc('import_class_joins', { p_items: items.slice(0, 200) });
  return error ? null : Number(data) || 0;
}

export async function deleteMyJoin(client: SupabaseClient, code: string) {
  const { error } = await client.from('class_joins').delete().eq('code', code);
  return !error;
}
