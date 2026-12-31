import 'server-only';
import { createClient } from '@supabase/supabase-js';

// 지난달 AI 사진 공모전 정산(GAL-11). 스튜디오에 아무도 안 들어와도 1일 새벽에 1~3등이 정해지게 매일 정리 작업이 부른다.
// DB 함수가 한 달에 한 번만 정산하므로 매일 불러도 같다. 실패해도 다른 정리는 계속한다.
export async function settleAiGallery(): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return false;
  const { error } = await createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }).rpc('ai_gallery_settle');
  if (error) console.error('[ai-gallery-settle]', error.code);
  return !error;
}

// 지난달 「내 채널」 1~3위 보상(GAL-15). 한 달에 한 번만 준다. 달이 바뀐 뒤 누가 내 채널을 열면 그때 먼저 나간다
export async function settleChannels(): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return false;
  const { error } = await createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }).rpc('channel_settle');
  if (error) console.error('[channel-settle]', error.code);
  return !error;
}
