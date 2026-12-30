import type { Metadata } from "next";
import { B, Block, Doc, List, Note, Shot, Steps, Table } from "../../_docs/ui";

export const metadata: Metadata = { title: "퀴즈와 참여 질문 넣기 — ClassFlow 가이드" };

export default function QuestionsPage() {
  return (
    <Doc href="/about/teacher/questions" lead="교안에 문항이 없어도 강사 화면에서 바로 넣을 수 있어요. 수업 중에 넣어도 학생 화면에 바로 나와요.">
      <Block title="지금 장에 퀴즈 붙이기">
        <Steps items={[
          { title: "장 고르기", body: <p>퀴즈를 넣을 장으로 가서 위쪽 <B>「＋ 퀴즈와 실습」</B>을 눌러요.</p> },
          { title: "넣을 것 고르기", body: <p><B>「＋ 퀴즈 문항」</B>을 누르고 문제와 보기, 정답을 적어요. 정답이 없는 질문도 만들 수 있어요.</p> },
          { title: "답 확인하기", body: <p>학생이 답하면 몇 명이 답했는지 보여요. <B>「정답 공개」</B>를 누르면 보기마다 고른 사람 수와 정답이 나와요.</p> },
        ]} />
        <Shot name="host-compose" caption="1 직접 만들기, 2 AI로 만들기, 3 실습 게시판 붙이기" />
        <Note>「AI로 퀴즈 만들기」는 발표자 노트가 들어 있는 PPT에서만 쓸 수 있어요. 만든 문제와 정답이 맞는지 꼭 확인해 주세요.</Note>
      </Block>

      <Block title="새 참여 장 끼워 넣기">
        <Shot name="host-insert" caption="1 슬라이드 아래 「이 페이지 뒤에 추가」를 누르고, 2 페이지 종류를 골라요." />
        <Table head={["종류", "언제 쓰면 좋은가요"]} rows={[
          ["워드클라우드", "한 단어로 답하는 질문. 많이 나온 말이 크게 보여요."],
          ["서술형 카드", "의견이나 소감을 길게 받을 때."],
          ["막대, 파이, 도넛 그래프", "보기를 주고 투표할 때. 보기는 2개에서 10개까지 넣어요."],
          ["복습폼", "문항 여러 개를 학생이 혼자 풀고 한 번에 낼 때."],
          ["이미지", "캡처나 그림을 장 사이에 넣을 때. Ctrl+V로 붙여 넣어도 돼요."],
        ]} />
      </Block>

      <Block title="복습폼 문항 적는 법">
        <List items={[
          "난이도와 속도 같은 기본 문항은 체크해서 넣어요.",
          "다른 문항은 글로 적어요. 문항 사이에 빈 줄을 하나 둬요.",
          "보기는 「-」로 시작하고, 정답 보기 앞에는 「*」를 붙여요. 보기가 없으면 서술형이 돼요.",
          "문항 앞에 「(강사만)」을 붙이면 그 답은 강사만 봐요.",
        ]} />
      </Block>

      <Block title="점수와 랭킹">
        <List items={[
          "퀴즈에 답하면 1점, 정답을 공개했을 때 맞힌 사람은 2점 더 받아요.",
          "설문은 1점, 실습 결과물은 3점이에요.",
          "이름을 적은 학생만 랭킹에 나와요. 랭킹은 「더보기」에서 끌 수 있어요.",
        ]} />
      </Block>
    </Doc>
  );
}
