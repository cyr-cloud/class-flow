import {readSession} from "@/lib/live/server";
import {lessonMetadata} from "@/lib/lecture/lessonMetadata";
import ChatRoom from "@/components/chat/ChatRoom";
import StudentView from "@/components/StudentView";

export default async function StudentPage({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<{ review?: string; p?: string; lab?: string }>;
}) {
  const { sessionId } = await params;
  // ?review=1 — 내 강의실 「복습하기」로 들어오면 처음부터 혼자 넘겨 보기(CLS-62)
  const sp = await searchParams;
  const reviewStart = sp.review === "1";
  // &p=<장> — 결과물 게시판의 「가이드」에서 그 실습 가이드 장으로 바로 연다(CLS-64)
  const reviewPage = reviewStart && /^\d{1,4}$/.test(sp.p ?? "") ? Number(sp.p) : undefined;
  // &lab=1 — 차시 페이지 실습갤러리에서 오면 그 장의 실습 결과물 창까지 연다(CLS-65)
  const reviewLab = reviewPage !== undefined && sp.lab === "1";
  // CLS-91: 복습 화면에서는 채팅을 닫는다 — 강사님이 보고 있지 않은 화면에 글이 쌓인다
  return <ChatRoom sessionId={sessionId} role="student" enabled={!reviewStart && !!process.env.CHAT_SERVER_URL && !!process.env.CHAT_TOKEN_SECRET}><StudentView sessionId={sessionId} reviewStart={reviewStart} reviewPage={reviewPage} reviewLab={reviewLab} /></ChatRoom>;
}

export async function generateMetadata({params}:{params:Promise<{sessionId:string}>}) {
  const {sessionId}=await params;
  const state=await readSession(sessionId);
  return lessonMetadata(sessionId,"student",state?.session??null);
}
