import type { Metadata } from "next";
import { A, Block, Doc, List, Shot, Table } from "../../_docs/ui";

export const metadata: Metadata = { title: "발자국 쓰는 곳과 레벨 — ClassFlow 가이드" };

export default function SpendPage() {
  return (
    <Doc href="/about/footprints/spend" lead="모은 발자국으로 옷과 캐릭터를 사고, 공부로 얻은 발자국은 경험치가 되어 레벨을 올려요.">
      <Block title="쓰는 곳">
        <Table head={["어디에", "얼마"]} rows={[
          ["발자국 상점 옷", "100개 (새 옷 80개)"],
          ["캐릭터", "200개, 500개, 1500개"],
          ["용 알, 펫 영양제", "150개, 100개"],
          ["날개", "500개"],
          ["정령 가호", "500개 (바꾸기 300개)"],
          ["오방신수", "3000개, 5000개"],
          ["친구에게 선물", "한 번에 1개부터 100개까지"],
        ]} />
        <List items={["집 월세, 분장실, 경마와 대결에 걸기에도 써요."]} />
        <Shot name="village-wardrobe" caption="옷과 캐릭터는 마을 「내 모습」에서 골라요." />
      </Block>

      <Block title="경험치와 레벨">
        <List items={[
          "공부로 얻은 발자국 합계가 경험치예요. 발자국을 써도 경험치는 줄지 않아요.",
          "대결로 얻은 발자국은 경험치에 들어가지 않아요.",
          "레벨이 오를 때마다 캐릭터를 받아요.",
          <>레벨 순위는 <A href="/ranking">랭킹</A>에서, 받고 쓴 내역은 마이페이지 <A href="/me/footprints">「발자국 내역」</A>에서 봐요.</>,
        ]} />
        <Shot name="ranking" caption="레벨 랭킹: 쌓인 경험치 순위와 내 등수가 보여요." />
      </Block>
    </Doc>
  );
}
