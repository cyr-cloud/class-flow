import 'server-only';
import { createClient } from '@supabase/supabase-js';

/** 이 실시간 수업 코드가 붙은 차시들의 과정 주인(owner_id). 끝낸 수업(past_live_codes)도 본다 */
export async function courseOwnersOf(code: string): Promise<string[]> {
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(code)) return [];
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return [];
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.from('class_days')
    .select('courses(owner_id)')
    .or(`live_code.eq.${code},past_live_codes.cs.{${code}}`)
    .limit(20);
  if (error || !data) return [];
  return (data as unknown as { courses: { owner_id: string | null } | null }[])
    .map((r) => r.courses?.owner_id ?? null).filter((v): v is string => !!v);
}
