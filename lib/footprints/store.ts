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
