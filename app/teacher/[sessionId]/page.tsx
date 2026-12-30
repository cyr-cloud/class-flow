import {readSession} from "@/lib/live/server";
import {lessonMetadata} from "@/lib/lecture/lessonMetadata";
import ChatRoom from "@/components/chat/ChatRoom";
import {isPeriod,parentOf} from "@/lib/live/periods";
import TeacherView from "@/components/TeacherView";
import { localMaterialEnabled } from "@/lib/localMaterial";
import { conversionEnabled } from "@/lib/conversion/queue";
import { checkAdmin } from "@/lib/auth/admin";
import { canTeach } from "@/lib/course/days";
import NotTeacher from "@/app/me/courses/NotTeacher";
import TeacherGate from "@/components/lecture/TeacherGate";
import { courseOwnersOf } from "@/lib/live/claimOwners";
import { mayClaim } from "@/lib/live/claimRule";

export default async function TeacherPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  // 새 실시간 수업은 승인된 강사만 연다(CLS-68). 이미 열린 수업은 그대로(강사 열쇠가 있는 브라우저만 진행할 수 있다)
  const who = await checkAdmin();
  const existing = !!(await readSession(sessionId));
  if (!existing && !canTeach(who.roles)) return <NotTeacher />;
  const room = <ChatRoom sessionId={sessionId} role="teacher" enabled={!isPeriod(sessionId) && !!process.env.CHAT_SERVER_URL && !!process.env.CHAT_TOKEN_SECRET}><TeacherView sessionId={sessionId} localUploads={localMaterialEnabled()} cloudConversion={conversionEnabled()} /></ChatRoom>;
  if (!existing) return room; // 새 수업은 이 브라우저가 처음 열쇠를 만든다
  // 이미 열린 수업: 열쇠가 없으면 관리자·과정 주인만 진행권을 받아 들어가고, 아니면 막는다(CLS-76b)
  const canClaim = who.access === "admin" || (who.roles.includes("instructor") && mayClaim(who, await courseOwnersOf(parentOf(sessionId))));
  return <TeacherGate sessionId={sessionId} canClaim={canClaim}>{room}</TeacherGate>;
}

export async function generateMetadata({params}:{params:Promise<{sessionId:string}>}) {
  const {sessionId}=await params;
  const state=await readSession(sessionId);
  return lessonMetadata(sessionId,"teacher",state?.session??null);
}
