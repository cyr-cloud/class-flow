import type { Metadata } from "next";
import { GUIDE_ZONES } from "@/lib/space/guide";
import { A, B, Block, Cards, Doc, List, Note, Shot, Table } from "../_docs/ui";
import { zoneTitle } from "../_docs/nav";

export const metadata: Metadata = { title: "마을 시작하기 — ClassFlow 가이드" };

export default function VillagePage() {
  return (
    <Doc href="/about/village" lead="마을은 내 캐릭터로 걸어 다니며 다른 수강생을 만나고, 퀴즈와 의뢰, 미니게임으로 발자국을 모으는 곳이에요.">
      <Block title="누가 들어갈 수 있나요">
        <List items={[
          "약관에 동의하고 닉네임을 정한 회원이면 들어가요. 위쪽 메뉴에 「마을」 탭이 보여요.",
          "점검 중일 때는 잠시 닫혀 있을 수 있어요.",
          "로그인하지 않은 학생도 수업 참여는 그대로 할 수 있어요.",
        ]} />
      </Block>

      <Block title="조작법">
        <Table head={["하고 싶은 것", "키"]} rows={[
          ["걷기", "방향키 또는 WASD (휴대폰은 화면 조이스틱)"],
          ["말 걸기, 열기", "사물이나 사람 앞에서 E"],
          ["감정 표현", "1~5"],
          ["펀치, 춤", "6, 7"],
          ["앉기", "스페이스"],
          ["집중하기 (25분, 50분)", "X"],
          ["타기, 날기", "Z"],
        ]} />
        <Shot name="village-plaza" caption="마을 화면. 위쪽에 출석, 존 메뉴, 게임, 할 거리가 있고 아래쪽에 채팅과 감정 표현이 있어요." />
      </Block>

      <Block title="캐릭터와 옷">
        <List items={[
          "정해진 레벨이 되면 캐릭터를 받아요. 레벨 9까지는 레벨마다 하나씩이에요.",
          <>마이페이지 <A href="/me/characters">「내 캐릭터」</A>에서 옷장을 열어 직업 의상을 갈아입어요.</>,
          "자기 직업 의상을 입으면 동물 퀴즈 발자국이 2배가 돼요.",
          "발자국 상점에서 옷과 캐릭터를 더 살 수 있어요.",
        ]} />
        <Shot name="village-wardrobe" caption="「내 모습」에서 캐릭터를 고르고 기본 옷과 직업 의상을 바꿔요." />
      </Block>

      <Block title="존 둘러보기">
        <P4>마을에는 여러 존이 있고, 캐릭터를 모을수록 하나씩 열려요. 마을 안 <B>「🧭 할 거리」</B>를 누르면 지금 존에서 할 수 있는 것이 나와요.</P4>
        <Cards items={GUIDE_ZONES.map((z) => ({ icon: z.label.split(" ")[0], title: zoneTitle(z.label), body: z.enter, href: `/about/village/${z.id}` }))} />
        <Note>어느 존에서나 할 수 있는 대결, 선물, 가호 나누기는 <A href="/about/village/anywhere">어느 존에서나</A>에 정리했어요.</Note>
        <Shot name="village-zones" caption="위쪽 존 메뉴에서 다른 존이나 내 집으로 바로 갈 수 있어요." />
      </Block>
    </Doc>
  );
}

function P4({ children }: { children: React.ReactNode }) {
  return <p className="text-[15px] leading-relaxed text-ink-soft">{children}</p>;
}
