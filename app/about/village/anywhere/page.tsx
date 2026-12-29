import type { Metadata } from "next";
import { GUIDE_ANYWHERE, GUIDE_ANYWHERE_MORE } from "@/lib/space/guide";
import { GuideKeys } from "@/components/space/GuideDialog";
import { Block, Doc, List, Shot } from "../../_docs/ui";

export const metadata: Metadata = { title: "어느 존에서나 — ClassFlow 가이드" };

export default function AnywherePage() {
  return (
    <Doc href="/about/village/anywhere" lead="존과 상관없이 마을 어디서나 할 수 있는 것들이에요.">
      <Block title="한눈에">
        <List items={GUIDE_ANYWHERE} />
        <Shot name="village-games" caption="「게임」 메뉴에서 숨바꼭질과 그림으로 말해요를 열어요." />
        <Shot name="village-attendance" caption="「출석」을 누르면 이달 출석 도장과 보너스가 보여요." />
      </Block>
      <Block title="키보드로 하기">
        <GuideKeys />
      </Block>
      <Block title="자세한 규칙">
        <List items={GUIDE_ANYWHERE_MORE} />
      </Block>
    </Doc>
  );
}
