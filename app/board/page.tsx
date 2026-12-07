// 결과물 게시판 첫 화면 — 과정 → 차시 → 수업 → 실습(CLS-64).
// 로그인했으면 계정에 저장된 수업도 함께 묶는다.
import CourseBoards from "@/components/board/CourseBoards";
import { listMyJoins } from "@/lib/live/classJoins";
import { createUserClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function BoardHomePage() {
  const account = await createUserClient({ readOnly: true }).then((c) => listMyJoins(c)).catch(() => null);
  return <CourseBoards account={account} />;
}
