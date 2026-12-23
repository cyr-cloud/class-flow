import type { Metadata } from "next";
import { B, Block, Doc, List, Shot } from "../../_docs/ui";

export const metadata: Metadata = { title: "수업 정리와 학생 리포트 — ClassFlow 가이드" };

export default function ReportPage() {
  return (
    <Doc href="/about/teacher/report" lead="수업이 끝나면 참여 기록을 모아 보고, 파일로 남겨요.">
      <Block title="수업 끝내기">
        <List items={[
          <>강사 화면에서 <B>「수업 끝내기」</B>를 누르면 실시간 수업이 닫혀요.</>,
          "학생들은 그 뒤에도 내 강의실에서 수업을 다시 넘겨 보며 복습할 수 있어요.",
        ]} />
      </Block>

      <Block title="학생 리포트">
        <List items={[
          <><B>「학생 리포트」</B>에서 학생별 참여율, 퀴즈 정답, 올린 결과물, 채팅을 한눈에 봐요.</>,
          <><B>「✦ 학생 성향 분석」</B>을 누르면 AI가 수업 일지를 써 줘요. 「편집」으로 고치거나 「AI로 다듬기」를 할 수 있어요.</>,
        ]} />
        <Shot name="host-report" caption="학생 리포트: 참여 학생 수, 평균 참여율, 정답률, 결과물 수와 학생별 기록이 보여요." />
      </Block>

      <Block title="파일로 남기기">
        <List items={[
          "수업 기록을 PDF로 내보낼 수 있어요.",
          "투표와 워드클라우드 결과를 이미지로 저장할 수 있어요.",
          "다시 쓰려는 수업이라면 학생 기록을 지우고 새로 시작할 수 있어요.",
        ]} />
      </Block>
    </Doc>
  );
}
