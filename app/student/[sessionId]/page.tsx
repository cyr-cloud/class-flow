import {readSession} from "@/lib/live/server";
import {lessonMetadata} from "@/lib/lecture/lessonMetadata";
import ChatRoom from "@/components/chat/ChatRoom";
import StudentView from "@/components/StudentView";

export default async function StudentPage({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<{ review?: string }>;
}) {
  const { sessionId } = await params;
  // ?review=1 — 내 강의실 「복습하기」로 들어오면 처음부터 혼자 넘겨 보기(CLS-62)
  const reviewStart = (await searchParams).review === "1";
  return <ChatRoom sessionId={sessionId} role="student" enabled={!!process.env.CHAT_SERVER_URL && !!process.env.CHAT_TOKEN_SECRET}><StudentView sessionId={sessionId} reviewStart={reviewStart} /></ChatRoom>;
}

export async function generateMetadata({params}:{params:Promise<{sessionId:string}>}) {
  const {sessionId}=await params;
  const state=await readSession(sessionId);
  return lessonMetadata(sessionId,"student",state?.session??null);
}
