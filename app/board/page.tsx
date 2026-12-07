import { redirect } from 'next/navigation';

// 결과물 게시판은 없앴다(CLS-68 중복 정리) — 과정 → 차시 → 실습은 내 강의실과 차시 페이지에서 본다.
// 예전 링크·마을 퀘스트로 들어오면 내 강의실로 보낸다.
export default function Board() {
  redirect('/me#my-room');
}
