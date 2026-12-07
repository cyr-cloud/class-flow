import 'server-only';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

// CLS-63c · 2026-12-07 사용자 「이미 이게 올라온거아냐?」 — 차시에 웹교안만 있고 PDF 칸이 비어 있으면
// 「교안은 수업 전에 올라와요」가 잘못 보였다. 웹교안 폴더에 lecture.pdf가 있으면 그것을 교안 PDF로 보여 준다.
// 로컬은 디스크(content/lectures), 운영은 비공개 저장소(lecture-decks)에서 있는지만 본다.
export async function hasLecturePdf(deck: string): Promise<boolean> {
  if (!/^[a-z0-9][a-z0-9-]{0,60}$/.test(deck)) return false;
  if (process.env.LECTURE_FILES !== 'storage') {
    const ok = await stat(path.join(process.cwd(), 'content', 'lectures', deck, 'lecture.pdf')).then((s) => s.isFile()).catch(() => false);
    if (ok) return true;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) return false;
  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.storage.from('lecture-decks').list(deck, { search: 'lecture.pdf', limit: 5 });
  return !error && !!data?.some((f) => f.name === 'lecture.pdf');
}
