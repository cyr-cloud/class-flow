import type { Metadata } from "next";
import { A, B, Block, Doc, List, Note, Shot, Steps } from "../../_docs/ui";

export const metadata: Metadata = { title: "수업에 들어오기 — ClassFlow 가이드" };

export default function JoinPage() {
  return (
    <Doc href="/about/student/join" lead="수업 시간에는 휴대폰 하나면 충분해요. 회원가입이나 앱 설치 없이 바로 들어올 수 있어요.">
      <Block title="들어오는 세 가지 방법">
        <Steps items={[
          { title: "QR 찍기", body: <p>강사님 화면에 뜬 <B>QR을 휴대폰 카메라로 찍으면</B> 수업 화면이 바로 열려요.</p> },
          { title: "참여 코드 넣기", body: <p><A href="/">첫 화면</A> 학생 칸에 강사님이 알려 준 <B>참여 코드</B>를 넣고 「입장」을 눌러요.</p> },
          { title: "링크 누르기", body: <p>강사님이 채팅방이나 메일로 보내 준 <B>학생 입장 링크</B>를 눌러도 돼요.</p> },
        ]} />
        <Shot name="join-home" caption="첫 화면 오른쪽 학생 칸에 참여 코드를 넣고 「입장」을 눌러요." />
        <Shot name="join-lesson" caption="수업 링크로 들어왔다면 「실시간 수업 들어가기」를 눌러요." />
      </Block>

      <Block title="들어온 뒤에는">
        <List items={[
          "강사가 슬라이드를 넘기면 내 화면도 같이 넘어가요.",
          "강사가 화면에 판서하면 내 화면에도 그대로 보여요.",
          "퀴즈 장이 나오면 보기를 눌러 바로 답해요. 자세한 방법은 「퀴즈와 참여 질문」에서 볼 수 있어요.",
          "위쪽 메뉴의 「수업 참여」를 누르면 마지막으로 들어간 수업으로 다시 돌아가요.",
        ]} />
      </Block>

      <Block title="로그인하면 좋은 점">
        <List items={[
          "퀴즈를 맞히거나 실습 결과를 올리면 발자국을 받아요.",
          "들은 수업과 내 답, 결과물이 마이페이지 「내 강의실」에 남아 나중에 복습할 수 있어요.",
          "마을에서 내 캐릭터가 함께 걸어요.",
        ]} />
        <Note>로그인은 구글이나 네이버 계정으로 해요. 로그인하지 않아도 수업 참여는 그대로 할 수 있어요.</Note>
      </Block>
    </Doc>
  );
}
