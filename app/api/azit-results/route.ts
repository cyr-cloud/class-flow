import { createClient } from '@supabase/supabase-js';
import { authConfig } from '@/lib/auth/config';
import { PROMPT_COURSE } from '@/lib/azit/model';
import { syncPrompts } from '@/lib/azit/sync';
import { galleryImageUrl } from '@/lib/gallery/model';

// 유코의 아지트가 읽어 가는 결과물 목록 (GAL-10). 공개된 것만 DB 함수가 돌려준다. 신고 3번이면 숨겨져 여기서도 빠진다.
// 로그인 정보를 쓰지 않고(누가 불러도 같은 값) 5초만 저장해 둔다 → 올리거나 지운 것이 새로고침하면 거의 바로 보인다(아지트 쪽에서도 5초 더 저장될 수 있다).
export const dynamic = 'force-dynamic';

interface Row { code: string; lesson: number; id: string; title: string; body: string; image: string | null; video?: boolean; likes: number; comments?: number; author: string; prize?: number | null }

export async function GET() {
  const env = authConfig();
  if (!env) return Response.json({ open: [], items: [] }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  const client = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  let { data, error } = await client.rpc('azit_showcase_public');
  // 아지트에 새로 실린 프롬프트가 있으면 올릴 자리를 만들고 다시 읽는다. 실패해도 지금 있는 것은 그대로 보여 준다.
  if (!error && data && await syncPrompts((data as { open: string[] }).open).catch(() => 0)) {
    ({ data, error } = await client.rpc('azit_showcase_public'));
  }
  if (error || !data) return Response.json({ open: [], items: [] }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  const { open, items, contest } = data as { open: string[]; items: Row[]; contest?: { code: string; month: string } | null };
  return Response.json({
    open,
    contest: contest ?? null, // 이번 달 스튜디오 공모전 주제(GAL-11)
    items: items.map(({ lesson, id, image, ...r }) => ({
      ...r,
      image: image ? galleryImageUrl(env.NEXT_PUBLIC_SUPABASE_URL, image) : null,
      url: `${env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, '')}/courses/${PROMPT_COURSE}/${lesson}/posts/${id}`,
    })),
  }, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=5' } });
}
