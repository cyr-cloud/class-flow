import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { checkAdmin } from '@/lib/auth/admin';
import { authConfig } from '@/lib/auth/config';
import { isOpenBankImage } from '@/lib/practice/bank';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 배움 오솔길 문제은행 그림(PRAC-08, 2026-12-14 사용자 「그림 이미 있는거 있잖아」). public/에 두지 않고 로그인 회원만 받는다.
// 정답 쪽 그림 주소는 「정답 보기」를 눌러야 받는 해설 안에만 있다. 파일 이름은 원본 sha256 앞 16자리.
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[0-9a-f]{16}\.webp$/.test(name)) return new Response('Not found', { status: 404 });
  if (!isOpenBankImage(name)) return new Response('Not found', { status: 404 });
  if (!authConfig()) return new Response('Not found', { status: 404 });
  const me = await checkAdmin();
  if (me.access === 'anonymous') return new Response('로그인이 필요해요.', { status: 401 });
  try {
    const bytes = await readFile(join(process.cwd(), 'content/practice/img', name));
    return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'private, max-age=86400' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
