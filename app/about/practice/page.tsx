import type { Metadata } from "next";
import { A, B, Block, Cards, Doc, List, Note, Shot, Table } from "../_docs/ui";

export const metadata: Metadata = { title: "배움 오솔길 쓰는 법 — ClassFlow 가이드" };

export default function PracticePage() {
  return (
    <Doc href="/about/practice" lead={<>수업이 끝난 뒤 혼자 한 걸음씩 복습하는 곳이에요. 위쪽 메뉴 <A href="/practice">배움 오솔길</A>에서 열고, 로그인한 회원이 쓸 수 있어요.</>}>
      <Block title="구성">
        <P2 />
        <Cards items={[
          { icon: "📖", title: "이론 읽기", body: "단원마다 핵심 이론을 먼저 읽어요. 예시와 함께 짧게 정리되어 있어요." },
          { icon: "✏️", title: "문제 풀기", body: "보기 고르기, 여러 개 고르기, 빈칸 채우기로 바로 확인해요." },
          { icon: "🐍", title: "코드 세 단계", body: "파이썬은 빈칸, 한 줄 쓰기, 전부 쓰기 세 단계로 실력을 올려요." },
          { icon: "📝", title: "이어서 풀기와 오답 노트", body: "멈춘 곳부터 이어 가고, 틀린 문제는 오답 노트에서 다시 풀어요." },
        ]} />
        <Shot name="practice-home" caption="배움 오솔길 첫 화면. 위쪽 지도에서 진도를 보고, 「이어서 풀기」로 하던 곳부터 시작해요." />
        <Shot name="practice-theory" caption="단원마다 「이론 정리」를 먼저 읽어요. 왼쪽 목차에서 단원과 문제를 골라요." />
        <Shot name="practice-choice" caption="고르기 문제는 보기 하나를 누르고 「채점하기」를 눌러요." />
        <Shot name="practice-code" caption="코드 문제는 빈칸 채우기, 한 줄 쓰기, 전부 쓰기 세 단계예요. 「실행하고 채점하기」로 맞춰 봐요." />
        <Shot name="practice-notes" caption="틀린 문제는 오답 노트에 모여요. 「다시 풀기」로 다시 도전해요." />
      </Block>

      <Block title="받는 발자국">
        <Table head={["문제", "발자국"]} rows={[
          ["보기 고르기", "1개 (처음 한 번에 맞혔을 때만)"],
          ["단답형 (직접 쓰기)", "2개"],
          ["순서 놓기, 짝맞추기, 나눠 담기, OX", "1개"],
          ["코드 단계", "빈칸 2개, 한 줄 쓰기 4개, 전부 쓰기 8개"],
          ["정답을 보고 푼 단계", "받지 않아요"],
        ]} />
        <List items={[
          "발자국은 하루 1,000개 한도 안에서 쌓여요.",
          "발자국을 받으려면 마을까지 가입을 마친 회원이어야 해요.",
        ]} />
        <Note>어떤 과목이 있는지는 <A href="/about/practice/subjects">과목 목록</A>에서 볼 수 있어요.</Note>
        <Shot name="practice-bank" caption="문제 오른쪽 위 상자에 그 문제로 받을 수 있는 발자국과 오늘 받은 양이 보여요." />
      </Block>
    </Doc>
  );
}

function P2() {
  return <p className="text-[15px] leading-relaxed text-ink-soft"><B>분류 → 과목 → 단원</B> 순서로 골라 들어가요. 단원 안에서는 읽기와 풀기가 번갈아 나와요.</p>;
}
