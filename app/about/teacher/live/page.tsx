import type { Metadata } from "next";
import { B, Block, Doc, List, Note, Shot, Steps, Table } from "../../_docs/ui";

export const metadata: Metadata = { title: "실시간 수업 진행 — ClassFlow 가이드" };

export default function LivePage() {
  return (
    <Doc href="/about/teacher/live" lead="차시에서 실시간 수업을 열면 강사 화면이 열리고, 학생 화면이 강사 화면을 따라와요.">
      <Block title="수업 여는 순서">
        <Steps items={[
          { title: "실시간 시작", body: <p>차시에서 <B>「🔴 실시간」</B>을 눌러 강사 화면을 열어요.</p> },
          { title: "학생 초대", body: <p><B>「학생 초대」</B>를 눌러 링크와 QR을 띄워요. 학생은 QR을 찍거나 코드를 넣어 들어와요.</p> },
          { title: "다른 기기에서 강사 화면 열기", body: <p><B>「더보기」</B> 안의 <B>「강사용 링크」</B>로 태블릿이나 다른 노트북에서도 강사 화면을 열 수 있어요.</p> },
        ]} />
        <Shot name="teacher-lesson-live" caption="차시에서 실시간 수업을 열면 참여 코드가 생기고, 「강사 화면 열기」로 들어가요." />
        <Shot name="host-invite" caption="「학생 초대」를 누르면 학생 입장 링크와 QR이 떠요." />
      </Block>

      <Block title="강사 화면 기능">
        <Table head={["기능", "설명"]} rows={[
          ["자료 올리기", "PDF를 올리거나(200MB까지) PPTX를 올려요. PPTX 안에 있던 퀴즈는 문항으로 불러와요."],
          ["퀴즈 만들기", "「＋ 퀴즈 문항」으로 직접 만들거나 「✦ AI로 퀴즈 만들기」로 초안을 받아요."],
          ["참여 질문 끼워 넣기", "투표, 워드클라우드, 서술형 카드, 이미지 장을 교안 사이에 넣어요. 「✦ AI로 참여 질문 만들기」도 있어요."],
          ["정답 공개", "답이 모이면 「정답 공개」로 함께 확인하고, 「정답 숨기기」로 다시 가려요."],
          ["전체화면 발표", "슬라이드를 크게 띄우고 키보드로 넘겨요."],
          ["판서", "펜과 도형으로 그려요. Ctrl+Z로 되돌리고, 학생 화면에도 그대로 보여요."],
          ["타이머와 음악", "실습 시간을 띄우고 +1분, 일시정지, 재개, 종료를 써요. 유튜브 주소로 타이머 음악을 틀어요."],
          ["참여 랭킹", "「더보기」에서 참여 랭킹을 켜서 참여 순위를 보여 주거나 꺼 둬요."],
          ["채팅과 반응", "학생 채팅과 이모지 반응을 함께 봐요."],
        ]} />
        <Shot name="host-overview" caption="강사 화면. 위쪽 도구 줄, 강의 구성, 장 넘기기, 판서와 정답 공개, 「전체화면 발표」가 한 화면에 있어요." />
        <Shot name="host-timer" caption="타이머: 시간을 골라 모두의 화면에 크게 띄우고 음악도 틀 수 있어요." />
        <Shot name="host-more" caption="더보기: 교안 PDF 내려받기, PPTX나 PDF를 올려 바로 수업 시작하기 등이 있어요." />
      </Block>

      <Block title="알아 두면 좋은 것">
        <List items={[
          "처음 쓰는 강사는 강사 화면의 「사용법」에서 단계별 안내를 볼 수 있어요.",
          "「샘플 수업 체험하기」로 미리 연습해 볼 수 있어요.",
        ]} />
        <Note tone="warn">웹교안을 고친 뒤에는 「수업 끝내기」 후 다시 시작해야 새 장 구성이 반영돼요. 이미 열어 둔 화면은 Ctrl+Shift+R로 강력 새로고침해 주세요.</Note>
      </Block>
    </Doc>
  );
}
