import type { Metadata } from "next";
import { A, B, Block, Doc, List, Note } from "../../_docs/ui";

export const metadata: Metadata = { title: "내 강의실과 복습 — ClassFlow 가이드" };

export default function ReviewPage() {
  return (
    <Doc href="/about/student/review" lead="로그인한 상태로 참여한 수업은 끝난 뒤에도 내 강의실에 남아요.">
      <Block title="내 강의실">
        <List items={[
          <>위쪽 메뉴 <B>「내 강의실」</B>이나 <A href="/me">마이페이지</A>에서 열어요.</>,
          "들은 수업 목록과 차시마다 내가 남긴 답, 올린 결과물을 볼 수 있어요.",
        ]} />
      </Block>

      <Block title="혼자 넘겨 보며 복습하기">
        <List items={[
          "차시를 열면 수업 때 본 교안이 그대로 나와요.",
          <>이번에는 강사 화면을 따라가지 않고 <B>「← 이전」</B>, <B>「다음 →」</B>으로 내 속도대로 넘겨요.</>,
          "퀴즈 장에서는 정답과 내가 고른 답을 다시 확인할 수 있어요.",
        ]} />
        <Note>문제로 더 다지고 싶다면 <A href="/about/practice">배움 오솔길</A>에서 단원별로 풀어 보세요.</Note>
      </Block>
    </Doc>
  );
}
