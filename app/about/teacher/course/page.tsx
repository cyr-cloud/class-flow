import type { Metadata } from "next";
import { B, Block, Doc, List, Note, Shot, Steps, Table } from "../../_docs/ui";

export const metadata: Metadata = { title: "수업과 차시 만들기 — ClassFlow 가이드" };

export default function CoursePage() {
  return (
    <Doc href="/about/teacher/course" lead="수업 하나 안에 날짜별 차시가 들어가요. 수업에는 공통 안내를, 차시에는 그날 교안과 실습을 넣어요.">
      <Block title="수업 만들기">
        <Steps items={[
          { title: "「새 수업」 누르기", body: <p>강사 메뉴에서 <B>「새 수업」</B>을 눌러 수업 이름을 정해요.</p> },
          { title: "공개 범위 정하기", body: <p><B>준비 중</B>(나만 봄), <B>링크 있는 사람만</B>, <B>공개</B> 중에서 골라요.</p> },
          { title: "수업 홈 채우기", body: <p>수강생이 수업 홈에서 볼 안내를 넣어요.</p> },
        ]} />
        <Table head={["수업 홈 칸", "넣는 것"]} rows={[
          ["📌 수업 공지", "공지와 안내 사항"],
          ["✅ 강사 연락처", "질문 받을 곳"],
          ["🔗 참고 링크, 🔖 수업자료", "자료 주소와 파일"],
          ["🗺️ 전체 커리큘럼", "전체 일정과 내용"],
          ["📚 추가 학습자료", "더 공부할 거리"],
        ]} />
        <P3>운영자와 수업 팀을 추가해 함께 관리하고, 「수업 참여 현황」에서 수강생 참여를 볼 수 있어요.</P3>
        <Shot name="teacher-courses" caption="마이페이지 「내 수업」에서 「+ 수업 만들기」를 눌러요." />
        <Shot name="teacher-new-course" caption="수업 이름, 주소, 기관, 기간, 공개 범위를 적어요." />
        <Shot name="teacher-course-manage" caption="수업 관리 화면. 학생에게 보낼 링크와 차시, 수업 홈 칸, 참여 현황 탭이 있어요." />
      </Block>

      <Block title="차시 만들기">
        <List items={[
          <>날짜별로 차시를 만들고 종류(<B>수업, 프로젝트, 발표, 멘토링, 특강, 휴강</B>)를 골라요.</>,
          <><B>교안 주소</B>에 PDF나 구글 드라이브 주소를, <B>웹교안 주소</B>에 움직이는 웹교안 주소를 넣어요. 웹교안은 zip으로 올릴 수도 있어요.</>,
          <><B>「📝 실습가이드」</B>와 <B>「🖼️ 실습갤러리」</B>로 실습을 붙여요. 실습마다 가이드를 쓰고 결과물을 모아요.</>,
          "추가 자료와 키트(템플릿, 프롬프트, 예시)를 붙여 둘 수 있어요.",
          <><B>🔒 강사 메모</B>는 강사만 봐요.</>,
        ]} />
        <Note>차시마다 짧은 링크가 생겨요. 수강생에게 보내면 그 차시 페이지로 바로 들어와요.</Note>
        <Shot name="teacher-lesson-form" caption="차시 정보에서 날짜, 제목, 주제와 교안 주소, 웹교안 주소를 넣어요." />
      </Block>
    </Doc>
  );
}

function P3({ children }: { children: React.ReactNode }) {
  return <p className="text-[15px] leading-relaxed text-ink-soft">{children}</p>;
}
