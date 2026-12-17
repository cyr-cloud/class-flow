import 'server-only';
import { authConfig } from './config';
import { createUserClient } from '@/lib/supabase/server';

// 로그인 여부만 필요한 API용(PRAC-33, 2026-12-18 사용자 「배움 오솔길 채점이 좀 오래걸려」).
// checkAdmin은 인증 서버 확인(getUser)과 profiles 조회를 차례로 해서 왕복이 두 번 든다. 채점 API는 역할을 쓰지 않으니
// getClaims로 토큰만 확인한다(비대칭 서명 키면 서버 안에서 확인하고, 아니면 supabase-js가 getUser로 대신 확인한다).
// 실제 기록은 DB 함수가 auth.uid()로 다시 확인하므로 여기서 사용자를 잘못 읽어도 남의 기록에 쓰이지 않는다.
export async function sessionUserId(): Promise<string | null> {
  if (!authConfig()) return null;
  try {
    const client = await createUserClient({ readOnly: true });
    const { data, error } = await client.auth.getClaims();
    const sub = error ? null : data?.claims?.sub;
    return typeof sub === 'string' && sub ? sub : null;
  } catch {
    return null;
  }
}
