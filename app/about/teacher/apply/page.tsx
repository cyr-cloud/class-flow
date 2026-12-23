import type { Metadata } from "next";
import { A, B, Block, Doc, List, Note, Shot, Steps } from "../../_docs/ui";

export const metadata: Metadata = { title: "강사 신청 — ClassFlow 가이드" };

export default function ApplyPage() {
  return (
    <Doc href="/about/teacher/apply" lead="수업을 열려면 강사 승인이 필요해요. 신청은 마이페이지에서 한 번만 하면 돼요.">
      <Block title="신청하는 법">
        <Steps items={[
          { title: "로그인", body: <p>구글이나 네이버 계정, 또는 이메일로 로그인하고 닉네임을 정해요.</p> },
          { title: "강사 신청 보내기", body: <p><A href="/me">마이페이지</A>에서 <B>「강사 신청」</B>을 눌러요. 어떤 강의를 하는지 적어 주면 승인이 빨라요(선택).</p> },
          { title: "승인 기다리기", body: <p>관리자가 승인하면 「강사 모드는 승인 후에 열려요」 안내가 사라지고 강사 기능이 열려요.</p> },
        ]} />
        <Shot name="teacher-apply-me" caption="마이페이지 계정 정보에서 모드 옆 「강사 신청」을 눌러요." />
        <Shot name="teacher-apply-form" caption="어떤 강의를 하는지 적고(선택) 「강사 신청하기」를 눌러요." />
      </Block>

      <Block title="승인되면 달라지는 것">
        <List items={[
          <>위쪽에 <B>강사 | 학생</B> 전환 버튼이 생겨요. 강사로 두면 강사 메뉴, 학생으로 두면 학생 메뉴가 보여요.</>,
          <>강사 메뉴에서 <B>「새 수업」</B>으로 수업을 만들 수 있어요.</>,
          "만든 수업은 「내 수업」에 모여요.",
        ]} />
        <Note>강사도 학생으로 바꾸면 배움 오솔길과 내 강의실을 그대로 쓸 수 있어요.</Note>
      </Block>
    </Doc>
  );
}
