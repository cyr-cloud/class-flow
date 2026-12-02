import { NextResponse } from 'next/server';
import { cronAuthorized } from '@/lib/gallery/cron';
import { runRetentionPurge } from '@/lib/live/purgeJob';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// 보관 기간이 지난 기록 지우기(LEGAL-10b). Vercel Cron이 하루 한 번 부른다(vercel.json). CRON_SECRET이 맞아야만 돈다.
export async function GET(request: Request) {
  if (!cronAuthorized(request.headers.get('authorization'), process.env.CRON_SECRET)) {
    return NextResponse.json({ message: '권한이 없어요.' }, { status: 401 });
  }
  const result = await runRetentionPurge();
  return NextResponse.json({ ok: result.failures.length === 0, ...result }, { status: result.failures.length ? 500 : 200 });
}
