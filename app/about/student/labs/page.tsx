import type { Metadata } from "next";
import { B, Block, Doc, List, Shot, Steps } from "../../_docs/ui";

export const metadata: Metadata = { title: "실습과 결과물 — ClassFlow 가이드" };

export default function LabsPage() {
  return (
    <Doc href="/about/student/labs" lead="실습 장에서는 가이드를 보며 따라 하고, 만든 것을 결과물로 올려 다른 사람과 함께 봐요.">
      <Block title="실습하는 순서">
        <Steps items={[
          { title: "가이드 열기", body: <p>교안에 가이드가 들어 있으면 실습 장 다음에 바로 나와요. <B>「실습가이드 보러가기」</B> 버튼이 보이면 그 버튼을 눌러요.</p> },
          { title: "따라 하기", body: <p>단계마다 <B>「끝났어요」</B>나 <B>「막혔어요」</B>를 누르면 강사가 진행 상황을 볼 수 있어요. 잘못 눌렀으면 한 번 더 눌러 해제해요.</p> },
          { title: "결과물 올리기", body: <p>오른쪽 <B>「실습 결과물 올리기」</B>나 위쪽 <B>「실습 게시판」</B>을 눌러 캡처와 짧은 설명을 올려요.</p> },
          { title: "함께 보기", body: <p>다른 사람이 올린 결과물을 갤러리로 보고, 좋아요와 댓글을 남겨요.</p> },
        ]} />
        <Shot name="student-guide-step" caption="1 AI에게 보낼 글 복사, 2 끝났어요, 3 막혔어요, 4 결과물 올리기" />
        <Shot name="labs-guide" caption="실습 장에는 가이드와 오른쪽 목차가 함께 떠요. 「실습 1 결과물 올리기」로 바로 올릴 수 있어요." />
        <Shot name="labs-gallery" caption="실습 게시판의 갤러리에서 다른 사람 결과물을 보고, 「결과물 올리기」를 눌러요." />
        <Shot name="labs-upload" caption="이름이나 별명을 적고 화면 캡처를 고르거나 Ctrl+V로 붙여 넣어요." />
      </Block>

      <Block title="가이드를 편하게 보는 법">
        <List items={[
          <>그림을 누르면 크게 볼 수 있어요.</>,
          <>오른쪽 <B>「목차」</B>에서 원하는 단계로 바로 가요.</>,
          <>가이드 맨 아래에 이전 가이드, 가이드 목차, 다음 가이드 버튼이 있어요. 누르면 혼자 넘겨 보기로 바뀌어요.</>,
          <>실습에 쓰는 파일은 가이드의 준비물이나 수업 페이지의 <B>「실습 파일 모두 받기」</B>에서 받아요.</>,
        ]} />
      </Block>

      <Block title="알아 두면 좋은 것">
        <List items={[
          "로그인한 상태로 실습 결과를 올리면 발자국 20개를 받아요.",
          "한 차시에 하루 3개까지 올릴 수 있어요. 내가 올린 것은 고치거나 지울 수 있어요.",
          "강사가 결과물에 AI 피드백을 달아 줄 수 있어요.",
          "API 키나 비밀번호, 다른 사람의 개인정보가 보이는 캡처는 올리지 마세요.",
        ]} />
      </Block>
    </Doc>
  );
}
