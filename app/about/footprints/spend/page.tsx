import type { Metadata } from "next";
import { A, Block, Doc, List, Shot, Table } from "../../_docs/ui";

export const metadata: Metadata = { title: "발자국 쓰는 곳과 레벨 — ClassFlow 가이드" };

export default function SpendPage() {
  return (
    <Doc href="/about/footprints/spend" lead="모은 발자국으로 옷과 캐릭터를 사고, 공부로 얻은 발자국은 경험치가 되어 레벨을 올려요.">
      <Block title="쓰는 곳">
        <Table head={["어디에", "얼마"]} rows={[
          ["발자국 상점 옷", "100개 (새 옷 80개)"],
          ["캐릭터", "기본 200개, 희귀 500개, 전설 1,500개"],
          ["드래곤 알", "1,500개"],
          ["펫 영양제", "500개"],
          ["얼굴 꾸미기", "10개, 20개, 30개"],
          ["내 집 월세", "일주일 1,500개 (판타지 모험대 집은 1,800개)"],
          ["날개", "500개"],
          ["정령 가호", "500개 (바꾸기 300개)"],
          ["오방신수", "내 정령 3,000개, 다른 정령 5,000개"],
          ["친구에게 선물", "하루 30개까지"],
        ]} />
        <List items={["집 등급 올리기, 경마와 대결에 걸기에도 써요."]} />
        <Shot name="village-wardrobe" caption="옷과 캐릭터는 마을 「내 모습」에서 골라요." />
      </Block>

      <Block title="경험치와 레벨">
        <List items={[
          "공부로 얻은 발자국 합계가 경험치예요. 발자국을 써도 경험치는 줄지 않아요.",
          "대결로 얻은 발자국은 경험치에 들어가지 않아요.",
          "정해진 레벨이 되면 캐릭터를 받아요. 레벨 9까지는 레벨마다 하나씩이고, 그 뒤로는 몇 레벨에 한 번씩이에요.",
          <>레벨 순위는 <A href="/ranking">랭킹</A>에서, 받고 쓴 내역은 마이페이지 <A href="/me/footprints">「발자국 내역」</A>에서 봐요.</>,
        ]} />
        <Shot name="ranking" caption="레벨 랭킹: 쌓인 경험치 순위와 내 등수가 보여요." />
      </Block>
    </Doc>
  );
}
