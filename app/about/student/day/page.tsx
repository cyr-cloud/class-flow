import type { Metadata } from "next";
import { A, B, Block, Doc, List, Note, Shot, Steps } from "../../_docs/ui";

export const metadata: Metadata = { title: "수업 페이지와 사후 설문 — ClassFlow 가이드" };

export default function StudentDayPage() {
  return (
    <Doc href="/about/student/day" lead="강사님이 보내 준 수업 페이지에는 그날 교안, 실습가이드, 실습 파일이 모여 있어요.">
      <Block title="수업 페이지에 있는 것">
        <Shot name="student-day2" caption="1 사후 설문, 2 실시간 수업, 3 실습 파일, 4 Q&A와 사전 설문 결과" />
        <List items={[
          <><B>실시간 수업 들어가기</B>: 수업 중일 때만 보여요. 끝난 뒤에는 혼자 다시 보는 버튼으로 바뀌어요.</>,
          <><B>실습 파일 모두 받기</B>: 실습에 쓰는 파일을 zip 하나로 받아요.</>,
          <><B>실습가이드</B>: 누르면 그 실습 장이 열려요. 거기에서 결과물도 올려요.</>,
          <><B>Q&A 보기</B>: 신청할 때 받은 질문과 답이에요.</>,
          <><B>사전 설문 결과 보기</B>: 어떤 분들이 신청했고 무엇을 궁금해했는지 봐요.</>,
        ]} />
        <Note>수업마다 넣은 자료가 달라서 없는 칸도 있어요.</Note>
      </Block>

      <Block title="사후 설문 보내기">
        <Steps items={[
          { title: "설문 열기", body: <p>수업 페이지 맨 위 <B>「설문 쓰기」</B>를 눌러요. 보내고 나면 이 칸은 더 보이지 않아요. 교안 마지막에 설문 장이 있는 수업은 거기에서 바로 적어도 돼요.</p> },
          { title: "답 적기", body: <p>점수를 고르고 의견을 적어요. 아쉬웠던 점이 없으면 「없음」이라고 적어도 돼요.</p> },
          { title: "보내기", body: <p><B>「설문 보내고 자료 열기」</B>를 누르면 교안과 실습가이드가 바로 열려요.</p> },
        ]} />
        <List items={[
          "설문 답은 강사만 봐요. 다른 참가자에게는 보이지 않아요.",
          "한 번 보내면 그 기기와 브라우저에서는 계속 자료를 볼 수 있어요.",
        ]} />
        <Note tone="warn">다른 기기에서 열면 다시 잠겨 보일 수 있어요. 설문을 보낸 기기로 열어 주세요. 메일을 받는 수업이라면 메일 속 「자료 페이지 열기」로 열면 돼요.</Note>
      </Block>

      <Block title="자료가 잠겨 있을 때">
        <List items={[
          "수업 시작 전이라면 강사가 정한 시간에 열려요.",
          "수업이 끝났다면 사후 설문을 보내면 열려요.",
          <>설문 기간도 끝났다면 강사에게 물어보세요. 복습하는 방법은 <A href="/about/student/review">내 강의실과 복습</A>에 있어요.</>,
        ]} />
      </Block>
    </Doc>
  );
}
