import type { Metadata } from "next";
import PromoVideo from "@/components/PromoVideo";
import { Block, Cards, Doc, P, Shot } from "./_docs/ui";

export const metadata: Metadata = {
  title: "클래스플로우란? — ClassFlow 가이드",
  description: "ClassFlow에서 할 수 있는 것과 사용법을 기능별로 모았어요. 수업 참여, 배움 오솔길, 강사 기능, 마을, 발자국까지.",
};

// 가이드 첫 문서. 기능별 설명은 왼쪽 목차의 문서마다 따로 있다(app/about/_docs/nav.ts).
export default function AboutPage() {
  return (
    <Doc href="/about" lead={<>ClassFlow는 <b className="text-ink">수업을 보기만 하지 않고 같이 하는 공간</b>이에요. 강사가 화면을 넘기면 학생 휴대폰도 같이 넘어가고, 학생은 그 자리에서 퀴즈와 투표에 답해요. 수업이 끝나면 배움 오솔길에서 복습하고, 쉬는 시간에는 마을에서 캐릭터로 만나요.</>}>
      <div className="aspect-video overflow-hidden rounded-2xl border border-line bg-black">
        <PromoVideo variant="slide" />
      </div>

      <Block title="무엇부터 볼까요">
        <P>궁금한 기능을 골라 보세요. 왼쪽 목차에서도 언제든 옮겨 갈 수 있어요.</P>
        <Cards items={[
          { icon: "📱", title: "수업에 들어오기", href: "/about/student/join", body: "QR이나 코드로 가입 없이 들어와 강사 화면을 따라가요." },
          { icon: "🗳️", title: "퀴즈와 참여 질문", href: "/about/student/activities", body: "퀴즈, 투표, 워드클라우드, 서술형 카드에 답하는 법" },
          { icon: "🧭", title: "배움 오솔길", href: "/about/practice", body: "이론을 읽고 풀고 직접 써 보며 혼자 복습해요." },
          { icon: "🧑‍🏫", title: "강사로 수업 열기", href: "/about/teacher/apply", body: "강사 신청부터 수업 만들기, 실시간 진행, 리포트까지" },
          { icon: "🏘️", title: "마을", href: "/about/village", body: "캐릭터로 걸어 다니며 퀴즈, 의뢰, 미니게임을 해요." },
          { icon: "🐾", title: "발자국과 레벨", href: "/about/footprints", body: "참여하면 쌓이는 발자국과 레벨이 오르는 방식" },
        ]} />
      </Block>

      <Block title="한 사이트에서 이어지는 흐름">
        <Cards items={[
          { icon: "1️⃣", title: "수업 시간", body: "강사 화면을 따라 보고, 퀴즈와 실습에 바로 참여해요." },
          { icon: "2️⃣", title: "수업이 끝난 뒤", body: "내 강의실에서 다시 넘겨 보고, 배움 오솔길에서 문제로 복습해요." },
          { icon: "3️⃣", title: "쉬는 시간", body: "마을에서 다른 수강생과 만나 퀴즈, 의뢰, 대결을 해요." },
          { icon: "4️⃣", title: "쌓이는 기록", body: "참여할수록 발자국이 모이고 레벨이 올라 캐릭터를 받아요." },
        ]} />
        <Shot name="village-plaza" caption="쉬는 시간에 캐릭터로 모이는 마을 중앙 광장" />
      </Block>
    </Doc>
  );
}
