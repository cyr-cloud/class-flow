import type { Metadata } from "next";
import { B, Block, Doc, List, Shot, Steps } from "../../_docs/ui";

export const metadata: Metadata = { title: "실습과 결과물 — ClassFlow 가이드" };

export default function LabsPage() {
  return (
    <Doc href="/about/student/labs" lead="실습 장에서는 가이드를 보며 따라 하고, 만든 것을 결과물로 올려 다른 사람과 함께 봐요.">
      <Block title="실습하는 순서">
        <Steps items={[
          { title: "가이드 열기", body: <p>실습 장에서 <B>「실습가이드 보러가기」</B>를 눌러요. 순서와 넣을 내용이 단계별로 나와요.</p> },
          { title: "따라 하기", body: <p>단계마다 끝났는지, 막혔는지 표시하면 강사가 진행 상황을 볼 수 있어요.</p> },
          { title: "결과물 올리기", body: <p><B>「결과물」</B> 탭에서 <B>「결과물 올리기」</B>를 눌러 캡처와 짧은 설명을 올려요.</p> },
          { title: "함께 보기", body: <p>다른 사람이 올린 결과물을 갤러리로 보고, 좋아요와 댓글을 남겨요.</p> },
        ]} />
        <Shot name="labs-guide" caption="실습 장에는 가이드와 오른쪽 목차가 함께 떠요. 「실습 1 결과물 올리기」로 바로 올릴 수 있어요." />
        <Shot name="labs-gallery" caption="실습 게시판의 갤러리에서 다른 사람 결과물을 보고, 「결과물 올리기」를 눌러요." />
        <Shot name="labs-upload" caption="이름이나 별명을 적고 화면 캡처를 고르거나 Ctrl+V로 붙여 넣어요." />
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
