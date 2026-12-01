import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import type { Footprints } from './level';

/** 내 발자국. 읽지 못하면 null */
export async function readFootprints(): Promise<Footprints | null> {
  try {
    const { data, error } = await (await createUserClient({ readOnly: true })).rpc('my_footprints');
    return error ? null : { earned: Number(data.earned), balance: Number(data.balance) };
  } catch {
    return null;
  }
}

/** 발자국 한 줄. 얻으면 +, 쓰거나 주면 − */
export interface FootprintRow { id: number; kind: string; amount: number; at: string }
export const LOG_PAGE = 50;

/** 내 발자국 내역(최근부터 한 쪽 50줄, RLS: 본인 것만). 읽지 못하면 null */
export async function readFootprintLog(page: number): Promise<{ rows: FootprintRow[]; more: boolean } | null> {
  try {
    const from = (page - 1) * LOG_PAGE;
    const { data, error } = await (await createUserClient({ readOnly: true })).from('footprints')
      .select('id, kind, amount, created_at').order('id', { ascending: false }).range(from, from + LOG_PAGE);
    if (error) return null;
    return { rows: data.slice(0, LOG_PAGE).map((r) => ({ id: r.id as number, kind: r.kind as string, amount: r.amount as number, at: r.created_at as string })), more: data.length > LOG_PAGE };
  } catch {
    return null;
  }
}
