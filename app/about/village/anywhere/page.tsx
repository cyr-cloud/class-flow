import type { Metadata } from "next";
import { GUIDE_ANYWHERE, GUIDE_ANYWHERE_MORE } from "@/lib/space/guide";
import { Block, Doc, List } from "../../_docs/ui";

export const metadata: Metadata = { title: "어느 존에서나 — ClassFlow 가이드" };

export default function AnywherePage() {
  return (
    <Doc href="/about/village/anywhere" lead="존과 상관없이 마을 어디서나 할 수 있는 것들이에요.">
      <Block title="한눈에">
        <List items={GUIDE_ANYWHERE} />
      </Block>
      <Block title="자세한 규칙">
        <List items={GUIDE_ANYWHERE_MORE} />
      </Block>
    </Doc>
  );
}
