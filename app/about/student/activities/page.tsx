import type { Metadata } from "next";
import { Block, Doc, List, Note, Shot, Table } from "../../_docs/ui";

export const metadata: Metadata = { title: "퀴즈와 참여 질문 — ClassFlow 가이드" };

export default function ActivitiesPage() {
  return (
    <Doc href="/about/student/activities" lead="수업 중간중간 강사가 띄우는 퀴즈와 참여 질문에 휴대폰으로 바로 답해요.">
      <Block title="참여 종류">
        <Table head={["종류", "어떻게 답하나요"]} rows={[
          ["퀴즈", "보기를 누르는 순간 답이 제출돼요. 정답이 여러 개인 퀴즈는 여러 개를 골라요."],
          ["막대그래프 투표", "선택지 중에 골라요. 결과가 막대, 원형, 도넛 그래프로 바로 보여요."],
          ["워드클라우드", "짧은 단어를 적어요. 많이 나온 단어일수록 크게 보여요."],
          ["서술형 카드", "긴 답을 500자까지 적어요. 답이 화면에 카드로 모여요."],
        ]} />
        <Shot name="wordcloud" caption="워드클라우드: 짧은 단어를 적으면 많이 나온 말이 크게 보여요." />
        <Shot name="cards" caption="서술형 카드: 이름 없이 올라온 답이 카드로 쌓여요." />
      </Block>

      <Block title="퀴즈 정답 확인">
        <List items={[
          "답이 다 모이면 강사가 「정답 공개」를 눌러요. 그때 내 답과 정답을 비교해 볼 수 있어요.",
          "정답이 공개된 뒤에는 답을 바꿀 수 없어요.",
          "로그인한 상태로 맞히면 발자국 10개를 받아요.",
        ]} />
        <Shot name="quiz-question" caption="퀴즈 장: 문제 옆 「한눈에 보기」를 보고 보기를 눌러 골라요." />
        <Shot name="quiz-answered" caption="고른 보기에 「내 선택」이 붙고, 보기마다 고른 사람 수가 보여요." />
      </Block>

      <Block title="반응과 채팅">
        <List items={[
          "👍 ❤️ 😂 😮 👏 🎉 반응을 눌러 지금 기분을 보내요.",
          "수업 채팅에 질문이나 의견을 남길 수 있어요.",
          "강사가 「참여 랭킹」을 켜 두면 참여를 많이 한 순서가 화면에 보여요.",
        ]} />
        <Note>투표와 워드클라우드, 서술형 카드는 이름 없이 모여요. 부담 없이 답해 주세요.</Note>
      </Block>
    </Doc>
  );
}
