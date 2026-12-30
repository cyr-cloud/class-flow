import type { Metadata } from "next";
import { B, Block, Doc, List, Note, Shot, Steps, Table } from "../../_docs/ui";

export const metadata: Metadata = { title: "사후 설문과 자료 공개 — ClassFlow 가이드" };

export default function TeacherSurveyPage() {
  return (
    <Doc href="/about/teacher/survey" lead="수업이 끝난 뒤 설문을 받고, 설문을 보낸 사람에게만 자료를 열어 줄 수 있어요. 모두 차시 화면에서 정해요.">
      <Block title="자료 공개 정하기">
        <Shot name="teacher-day-open" caption="1 설문 받은 답 보기, 2 강사 화면 열기, 3 자료 공개 버튼" />
        <Table head={["버튼", "누가 볼 수 있나요"]} rows={[
          ["공개", "수업 링크를 받은 사람은 언제든 볼 수 있어요."],
          ["잠금, 설문을 켠 차시", "수업 시간에는 모두, 그 뒤에는 설문을 보낸 사람만 볼 수 있어요."],
          ["잠금, 설문을 끈 차시", "실시간 수업 중에만 볼 수 있어요."],
        ]} />
        <Note>교안과 실습가이드를 따로 정해요. 웹교안 안에 실습가이드 장이 있으면 교안만 공개해도 그 장은 함께 보여요.</Note>
      </Block>

      <Block title="사후 설문 켜기">
        <Steps items={[
          { title: "체크하기", body: <p>차시 화면의 「사후 설문」에서 <B>「사후 설문 받고, 보낸 사람에게만 자료 열기」</B>를 체크해요.</p> },
          { title: "시간 정하기", body: <p>자료를 여닫는 시간과 설문을 여닫는 시간을 적어요. 설문은 자료가 닫히기 전에 열어야 해요.</p> },
          { title: "늘 열어 둘 실습 적기", body: <p>미리 해 와야 하는 실습이 있으면 번호를 적어요. 비워도 돼요.</p> },
          { title: "저장하고 미리 보기", body: <p><B>「설문 설정 저장」</B>을 누르고 <B>「설문 미리보기」</B>로 학생에게 보일 문항을 확인해요.</p> },
        ]} />
        <Shot name="teacher-survey-settings" caption="1 설문 켜기, 2 설정 저장, 3 받은 답 보기" />
        <Note tone="warn">설문을 새로 켜면 교안과 실습가이드가 모두 잠겨요. 수업이 정한 시간보다 길어져도 실시간 수업을 켜 두는 동안에는 잠기지 않아요.</Note>
      </Block>

      <Block title="받은 답 보기">
        <List items={[
          <><B>「받은 답 보기」</B>를 누르면 점수 그래프와 문항별 의견, 한 사람씩의 답이 나와요.</>,
          "이 수업을 만든 강사만 볼 수 있어요. 학생에게는 보이지 않아요.",
          "이메일을 받는 차시라면 소식을 받겠다고 한 분들의 주소를 한 번에 복사할 수 있어요. 메일을 보낼 때는 숨은참조에 넣어 주세요.",
        ]} />
      </Block>
    </Doc>
  );
}
