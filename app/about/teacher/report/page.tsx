import type { Metadata } from "next";
import { B, Block, Doc, List, Shot } from "../../_docs/ui";

export const metadata: Metadata = { title: "수업 정리와 학생 리포트 — ClassFlow 가이드" };

export default function ReportPage() {
  return (
    <Doc href="/about/teacher/report" lead="수업이 끝나면 참여 기록을 모아 보고, 파일로 남겨요.">
      <Block title="수업 끝내기">
        <List items={[
          <>「내 수업」의 차시 화면에서 <B>「수업 끝내기」</B>를 누르면 실시간 수업이 닫혀요.</>,
          "학생들은 그 뒤에도 내 강의실에서 수업을 다시 넘겨 보며 복습할 수 있어요. 사후 설문을 켠 차시는 설문을 보낸 사람만 볼 수 있어요.",
          "수업을 다시 시작하면 새 참여 코드가 생기고 결과물도 새로 쌓여요.",
        ]} />
      </Block>

      <Block title="학생 리포트">
        <List items={[
          <><B>「학생 리포트」</B>에서 학생별 참여율, 퀴즈 정답, 올린 결과물, 채팅을 한눈에 봐요.</>,
          <><B>「✦ 학생 성향 분석」</B>을 누르면 AI가 수업 일지를 써 줘요. 「편집」으로 고치거나 「AI로 다듬기」를 할 수 있어요.</>,
        ]} />
        <Shot name="host-report" caption="1 학생별 참여율과 퀴즈 정답, 결과물, 채팅 수. 2 누르면 AI가 참여 일지를 써요." />
      </Block>

      <Block title="파일로 남기기">
        <List items={[
          "「더보기」의 「수업 PDF 다운로드」로 교안과 참여 결과를 함께 내려받아요.",
          "투표와 워드클라우드 결과를 이미지로 저장할 수 있어요.",
          "다시 쓰려는 수업이라면 학생 기록을 지우고 새로 시작할 수 있어요.",
        ]} />
      </Block>
    </Doc>
  );
}
