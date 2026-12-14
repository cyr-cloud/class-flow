import { checkGame } from '@/lib/auth/game';
import { authConfig } from '@/lib/auth/config';
import { canTeach } from '@/lib/course/days';

export const dynamic = 'force-dynamic';

// 상단 바 로그인 버튼용: 로그인·관리자·강사 인증·캐릭터 사용 여부와 본인 닉네임만 알려 준다(이메일·실명 등은 돌려주지 않는다).
// readOnly: false — 만료된 접근 토큰을 여기서 새로 고쳐 쿠키에 다시 써 둔다.
export async function GET() {
  const headers = { 'Cache-Control': 'private, no-store' };
  if (!authConfig()) return Response.json({ enabled: false, signedIn: false, admin: false, game: false }, { headers });
  const { access, nickname, open, roles } = await checkGame({ readOnly: false });
  return Response.json({ enabled: true, signedIn: access !== 'anonymous', admin: access === 'admin', game: open, teacher: canTeach(roles), nickname }, { headers });
}
