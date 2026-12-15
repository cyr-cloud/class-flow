import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { checkAdmin } from '@/lib/auth/admin';
import { authConfig } from '@/lib/auth/config';
import { isOpenBankData } from '@/lib/practice/bank';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 배움 오솔길 3단계 문제의 연습 데이터(PRAC-09, 빅분기 실기 자체 제작 CSV). 로그인 회원만, 열린 문제가 쓰는 파일만.
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[A-Za-z0-9_-]{1,60}\.(csv|json)$/.test(name)) return new Response('Not found', { status: 404 });
  if (!isOpenBankData(name)) return new Response('Not found', { status: 404 });
  if (!authConfig()) return new Response('Not found', { status: 404 });
  const me = await checkAdmin();
  if (me.access === 'anonymous') return new Response('로그인이 필요해요.', { status: 401 });
  try {
    const bytes = await readFile(join(process.cwd(), 'content/practice/data', name));
    return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': name.endsWith('.json') ? 'application/json' : 'text/csv; charset=utf-8', 'Cache-Control': 'private, max-age=86400' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
