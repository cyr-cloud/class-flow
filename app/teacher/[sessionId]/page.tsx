import {readSession} from "@/lib/live/server";
import {lessonMetadata} from "@/lib/lecture/lessonMetadata";
import ChatRoom from "@/components/chat/ChatRoom";
import TeacherView from "@/components/TeacherView";
import { localMaterialEnabled } from "@/lib/localMaterial";
import { conversionEnabled } from "@/lib/conversion/queue";
import { checkAdmin } from "@/lib/auth/admin";
import { canTeach } from "@/lib/course/days";
import NotTeacher from "@/app/me/courses/NotTeacher";

export default async function TeacherPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  // 새 실시간 수업은 승인된 강사만 연다(CLS-68). 이미 열린 수업은 그대로(강사 열쇠가 있는 브라우저만 진행할 수 있다)
  if (!(await readSession(sessionId)) && !canTeach((await checkAdmin()).roles)) return <NotTeacher />;
  return <ChatRoom sessionId={sessionId} role="teacher" enabled={!!process.env.CHAT_SERVER_URL && !!process.env.CHAT_TOKEN_SECRET}><TeacherView sessionId={sessionId} localUploads={localMaterialEnabled()} cloudConversion={conversionEnabled()} /></ChatRoom>;
}

export async function generateMetadata({params}:{params:Promise<{sessionId:string}>}) {
  const {sessionId}=await params;
  const state=await readSession(sessionId);
  return lessonMetadata(sessionId,"teacher",state?.session??null);
}
