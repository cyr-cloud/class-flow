import type { Metadata } from "next";
import { B, Block, Doc, List, Note, Steps, Table } from "../../_docs/ui";

export const metadata: Metadata = { title: "보조강사, 운영매니저와 함께하기 — ClassFlow 가이드" };

export default function TeamPage() {
  return (
    <Doc href="/about/teacher/team" lead="함께 일하는 분을 수업에 추가하면 수업 자료와 참여 현황을 같이 볼 수 있어요.">
      <Block title="추가하는 순서">
        <Steps items={[
          { title: "가입 확인하기", body: <p>추가할 분이 먼저 ClassFlow에 가입해야 해요.</p> },
          { title: "운영자 탭 열기", body: <p>「내 수업」에서 수업을 열고 <B>「운영자」</B> 탭을 눌러요.</p> },
          { title: "메일과 역할 넣기", body: <p>가입한 메일을 적고 역할을 골라요. 같은 분을 다른 역할로 다시 넣으면 역할이 바뀌어요.</p> },
        ]} />
      </Block>

      <Block title="역할마다 할 수 있는 것">
        <Table head={["역할", "할 수 있는 것"]} rows={[
          ["주강사", "수업을 만든 사람이에요. 수업과 차시를 고치고, 팀을 추가하거나 빼요."],
          ["보조강사, 운영매니저", "차시, 수업 정보, 학생 정보, 참여 현황, 수업 채팅 기록을 봐요. 고칠 수는 없어요."],
        ]} />
        <List items={[
          "강사 메모는 주강사만 봐요.",
          "추가된 분은 마이페이지의 「함께하는 수업」에서 수업을 열어요.",
        ]} />
        <Note tone="warn">다른 분이 실시간 수업을 대신 진행해야 한다면 강사 화면 「더보기」의 「강사용 링크」를 보내 주세요. 이 링크를 가진 사람은 누구나 수업을 넘기고 바꿀 수 있으니 믿을 수 있는 분께만 보내세요.</Note>
      </Block>
    </Doc>
  );
}
