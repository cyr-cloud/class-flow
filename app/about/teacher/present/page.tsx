import type { Metadata } from "next";
import { B, Block, Doc, List, Note, Shot, Steps } from "../../_docs/ui";

export const metadata: Metadata = { title: "전체화면 발표와 대본 — ClassFlow 가이드" };

export default function PresentPage() {
  return (
    <Doc href="/about/teacher/present" lead="「전체화면 발표」를 누르면 슬라이드가 크게 보이고, 오른쪽에 참여 상황이 나와요.">
      <Block title="전체화면에서 할 수 있는 것">
        <Shot name="host-present" caption="PPT 수업 화면이에요. 1 정답 공개, 2 대본 띄우기, 3 학생 답과 랭킹" />
        <Note>웹교안 수업은 퀴즈가 교안 안에 있어요. 학생이 고른 답과 결과도 그 장에 바로 나오고, 오른쪽에는 QR과 랭킹만 보여요. 수업 중에 「퀴즈와 실습」으로 넣은 문항은 웹교안에서도 오른쪽에 나와요.</Note>
        <List items={[
          <>← → 키로 넘기고 Esc로 나가요.</>,
          <><B>「판서」</B>로 슬라이드 위에 쓰면 학생 화면에도 보여요.</>,
          <><B>「오른쪽 패널 접기」</B>를 누르면 슬라이드가 더 커져요.</>,
          <>오른쪽 위 QR로 늦게 온 학생도 바로 들어올 수 있어요.</>,
        ]} />
      </Block>

      <Block title="대본 띄우기">
        <Steps items={[
          { title: "버튼 누르기", body: <p>아래 줄의 <B>「대본 띄우기」</B>를 누르면 작은 창이 화면 위에 떠요.</p> },
          { title: "원하는 곳에 두기", body: <p>창을 끌어 옮기고 「가−」, 「가＋」로 글자 크기를 바꿔요.</p> },
          { title: "넘기기", body: <p>장을 넘기면 대본도 바뀌어요. 대본 창에서 화살표 키를 눌러도 넘어가요.</p> },
        ]} />
        <Note tone="warn">줌이나 구글 미트에서는 화면 공유로 「탭」을 고르세요. 전체 화면을 공유하면 대본 창도 학생에게 보여요. 크롬이나 엣지에서 쓰는 것을 권해요.</Note>
      </Block>

      <Block title="실습 시간에 진행 상황 보기">
        <Shot name="host-lab" caption="1 이 실습의 가이드와 결과물, 2 참여 랭킹" />
        <List items={[
          <>교안 안의 실습 가이드 장에서는 오른쪽에 <B>「단계별 참여 현황」</B>이 나와요. 단계마다 끝난 사람과 막힌 사람 수를 볼 수 있어요.</>,
          <>막힌 사람이 많은 단계는 잠시 멈추고 같이 해 보세요.</>,
          <><B>「타이머」</B>로 남은 시간을 모두의 화면에 띄워요.</>,
        ]} />
      </Block>
    </Doc>
  );
}
