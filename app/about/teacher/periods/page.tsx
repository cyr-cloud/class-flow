import type { Metadata } from "next";
import { B, Block, Doc, List, Note, Shot, Steps } from "../../_docs/ui";

export const metadata: Metadata = { title: "섹션마다 PPT 바꾸기 — ClassFlow 가이드" };

export default function PeriodsPage() {
  return (
    <Doc href="/about/teacher/periods" lead="하루 수업에 PPT가 여러 개라면 미리 모두 올려 두고, 다음 섹션으로 넘어갈 때 눌러서 바꿔요. 학생은 처음 들어온 링크를 그대로 써요.">
      <Block title="PPT 미리 올려 두기">
        <Shot name="host-sections" caption="1 섹션 추가, 2 섹션 고르기, 3 이 섹션으로 바꾸기, 4 미리 준비하기" />
        <Steps items={[
          { title: "섹션 추가하기", body: <p>강사 화면의 <B>「＋ 섹션 추가」</B>를 누르고 PPT나 PDF를 골라요. 여러 개를 한 번에 고르면 파일마다 섹션이 하나씩 생겨요.</p> },
          { title: "이름 바꾸기", body: <p>섹션을 누르고 <B>「이름 바꾸기」</B>를 눌러요. 「파이썬 시작」, 「실습」처럼 적어 두면 찾기 쉬워요.</p> },
          { title: "퀴즈 넣어 두기", body: <p><B>「미리 준비하기」</B>를 누르면 새 탭이 열려요. 여기서 장을 넘기거나 퀴즈를 넣어도 학생 화면은 바뀌지 않아요.</p> },
        ]} />
        <Note>새 수업이라면 「PPTX, PDF 올려 수업 시작」에서 파일을 여러 개 골라도 돼요. 첫 번째 파일이 섹션 1이 돼요.</Note>
      </Block>

      <Block title="수업 중에 바꾸기">
        <Steps items={[
          { title: "다음 섹션 누르기", body: <p>섹션을 누르고 <B>「이 섹션으로 바꾸기」</B>를 눌러요.</p> },
          { title: "확인하기", body: <p>학생 화면도 함께 바뀌어요. 링크를 다시 보내지 않아도 돼요.</p> },
        ]} />
        <List items={[
          "앞 섹션의 답, 결과물, 판서는 그대로 남아요. 다시 돌아가면 보던 장부터 이어져요.",
          "수업 제목, 학생 이름, 타이머는 다음 섹션으로 이어져요.",
          "참여 랭킹은 모든 섹션의 점수를 더해서 보여 줘요.",
          "학생은 지난 섹션을 「다시 보기」로 혼자 복습할 수 있어요. 아직 열지 않은 섹션은 보이지 않아요.",
        ]} />
      </Block>

      <Block title="알아 두기">
        <List items={[
          "섹션은 10개까지 만들 수 있어요.",
          "학생 리포트와 백업 기록은 섹션마다 따로예요. 지난 섹션은 「이 섹션 결과 보기」에서 봐요.",
          "학생 답이나 결과물이 있는 섹션은 지울 수 없어요.",
        ]} />
        <Note tone="warn">「더보기」에서 새 파일을 올리면 지금 섹션의 자료가 바뀌고, 그 섹션에서 받은 답과 결과물이 지워져요. 남겨 두려면 「＋ 섹션 추가」로 올려 주세요.</Note>
      </Block>
    </Doc>
  );
}
