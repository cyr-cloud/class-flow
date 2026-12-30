import type { Metadata } from "next";
import { Block, Doc, List, Note, Shot, Table } from "../_docs/ui";

export const metadata: Metadata = { title: "발자국 얻는 법 — ClassFlow 가이드" };

// 숫자 출처: lib/live/reward.ts · lib/practice/reward.ts · lib/space/guide.ts. 규칙이 바뀌면 여기도 고친다.
export default function FootprintsPage() {
  return (
    <Doc href="/about/footprints" lead="발자국은 ClassFlow에서 공부하고 참여하면 쌓이는 포인트예요. 로그인한 상태에서 받아요.">
      <Block title="수업과 복습">
        <Table head={["활동", "발자국"]} rows={[
          ["실시간 수업 퀴즈 정답", "10개"],
          ["실시간 수업 실습 결과 올리기", "20개"],
          ["수업 참여 보상", "강사가 정한 만큼 (10~100개)"],
          ["배움 오솔길 고르기, 빈칸", "1개"],
          ["배움 오솔길 단답형", "2개"],
          ["배움 오솔길 코드 단계", "2개, 4개, 8개"],
        ]} />
        <Shot name="practice-bank" caption="배움 오솔길 문제마다 받을 수 있는 발자국이 보여요." />
      </Block>

      <Block title="마을">
        <Table head={["활동", "발자국"]} rows={[
          ["출석", "하루 2개, 그달 도장 7개마다 5개 더, 한 달을 다 채우면 20개 더"],
          ["강아지 퀴즈, OX 퀴즈", "2개씩 (직업 의상을 입으면 동물 퀴즈 2배)"],
          ["오늘의 의뢰", "15개씩, 셋 다 하면 20개 더"],
          ["이번 주 의뢰", "50개씩, 셋 다 하면 100개 더"],
          ["팀 의뢰", "30개씩, 셋 다 하면 50개 더"],
          ["꼬마 AI 잡기", "50개"],
          ["동굴 보스", "50개"],
          ["사건 수첩", "사건마다 30~120개"],
          ["그림으로 말해요", "1등 30개, 2등 20개, 3등 10개"],
          ["이달의 MVP", "1등 1,000개, 2등 500개, 3등 300개"],
        ]} />
        <List items={[
          "그 밖에 팀 텔레파시, 대결 승리, 친구 선물, 경마 당첨으로도 얻어요.",
          "자세한 규칙은 왼쪽 목차의 마을 존 문서에 있어요.",
        ]} />
      </Block>

      <Block title="하루 한도">
        <Note>하루(한국 시간)에 얻을 수 있는 발자국은 <b>1,000개</b>까지예요. 대결, 선물, 경마장, 스티커 판매, 이달의 MVP 상, 수업 참여 보상은 이 한도와 따로 세요.</Note>
        <Shot name="footprints-history" caption="발자국 내역에서 지금 발자국, 경험치, 레벨과 날짜별 기록을 봐요." />
      </Block>
    </Doc>
  );
}
