import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { AZIT_URL, parseAzitPrompts, PROMPT_COURSE, promptGuide } from './model';

// 아지트에 실린 프롬프트마다 결과를 올릴 차시를 저절로 만든다 (GAL-10, 2026-12-28 사용자 「다 공유할 수 있게」).
// 유행하는 것과 직접 만든 것을 가리지 않는다. 읽는 곳은 우리 사이트로 고정이고, 이미 있는 코드는 건드리지 않아 몇 번을 불러도 같다.
// 동시에 두 번 돌면 short_code·차시 번호의 중복 금지에 걸려 한쪽만 들어간다. 실패해도 다음 호출이 다시 채운다.
export async function syncPrompts(open: string[]): Promise<number> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return 0;
  const res = await fetch(`${AZIT_URL}/prompts.json`, { cache: 'no-store', signal: AbortSignal.timeout(4000) });
  if (!res.ok) return 0;
  const have = new Set(open);
  const missing = parseAzitPrompts(await res.json()).filter((p) => !have.has(p.code));
  if (!missing.length) return 0;
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: course } = await client.from('courses').select('id').eq('slug', PROMPT_COURSE).eq('visibility', 'public').maybeSingle();
  if (!course) return 0;
  const { data: last } = await client.from('lessons').select('number').eq('course_id', course.id).order('number', { ascending: false }).limit(1).maybeSingle();
  const { error } = await client.from('lessons').insert(missing.map((p, i) => ({
    course_id: course.id, number: (last?.number ?? 0) + i + 1, title: p.title, short_code: p.code, guide_md: promptGuide(p),
  })));
  if (error) { console.error('[azit-prompts]', error.code); return 0; }
  return missing.length;
}
