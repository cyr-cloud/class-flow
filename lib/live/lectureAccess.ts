import { isTeacherOf, readSession } from "./server";
import { deckNameOf } from "../lecture/pass";

// CLS-61 · 2026-12-07 사용자 「그 세션의 강사라면 교안 이름이 유효할 때 통과증」
// 통과증 요청으로 세션을 만들지 않는다. 기존 세션의 강사 토큰을 검증한 경우만 첫 연결을 허용한다.
export async function canReadSessionLecture(code: string, deck: string, token: string): Promise<boolean> {
  if (deckNameOf(`/lectures/${deck}/`) !== deck) return false;
  if (await isTeacherOf(code, token)) return true;
  const state = await readSession(code);
  if (!state) return false;
  const prefix = `/lectures/${deck}/`;
  return (state.session.webDeck?.url ?? "").startsWith(prefix) || (state.session.pdfKey ?? "").startsWith(prefix);
}
