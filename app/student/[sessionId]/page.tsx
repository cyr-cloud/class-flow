import {readSession} from "@/lib/live/server";
import {lessonMetadata} from "@/lib/lecture/lessonMetadata";
import ChatRoom from "@/components/chat/ChatRoom";
import {isPeriod,parentOf} from "@/lib/live/periods";
import StudentView from "@/components/StudentView";
import {classPlace} from "@/lib/live/classPlace";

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
  // 섹션 주소(<코드>--…)는 늘 복습이다 — 실시간은 수업 코드로만 들어온다(CLS-137)
  const reviewStart = sp.review === "1" || isPeriod(sessionId);
  // &p=<장> — 결과물 게시판의 「가이드」에서 그 실습 가이드 장으로 바로 연다(CLS-64)
  const reviewPage = reviewStart && /^\d{1,4}$/.test(sp.p ?? "") ? Number(sp.p) : undefined;
  // &lab=1 — 차시 페이지 실습갤러리에서 오면 그 장의 실습 결과물 창까지 연다(CLS-65)
  const reviewLab = reviewPage !== undefined && sp.lab === "1";
  // CLS-104: 이 수업이 붙은 과정 홈 주소 — 수업 화면을 연 사람은 참여자로 본다(링크 있는 사람만 과정이면 열쇠까지 넣은 주소)
  const place = await classPlace(parentOf(sessionId), true).catch(() => null);
  // CLS-91: 복습 화면에서는 채팅을 닫는다 — 강사님이 보고 있지 않은 화면에 글이 쌓인다
  return <ChatRoom sessionId={sessionId} role="student" enabled={!reviewStart && !!process.env.CHAT_SERVER_URL && !!process.env.CHAT_TOKEN_SECRET}><StudentView sessionId={sessionId} reviewStart={reviewStart} reviewPage={reviewPage} reviewLab={reviewLab} courseHref={place?.courseHref ?? null} courseTitle={place?.courseTitle ?? null} dayHref={place?.dayHref ?? null} dayTitle={place?.dayLabel ?? place?.dayTitle ?? null} /></ChatRoom>;
}

export async function generateMetadata({params}:{params:Promise<{sessionId:string}>}) {
  const {sessionId}=await params;
  const state=await readSession(sessionId);
  return lessonMetadata(sessionId,"student",state?.session??null);
}
