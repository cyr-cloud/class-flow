/**
 * 집 안 가구 목록 (GAME-212 2단계 준비, 2026-12-18 사용자 「넣을수있는 가구 목록을 만들어줘, 다양하게, 일단 100개 정도」) — 지금 110개.
 *
 * 가구는 집이 아니라 **사람(계정)** 것이다 — 집이 비워져도 사라지지 않고 「내 모습」의 보유 가구에서 보이며,
 * 다음에 집을 얻으면 다시 놓는다(사용자 「가구는 집이 없어지더라도 내 모습에서 보유 가구 확인할수있게」).
 * 그래서 "가진 것"(보유)과 "놓은 것"(배치)을 따로 둔다: 배치는 집에 묶이고 집이 비워지면 지워지지만 보유는 남는다.
 *
 * 아직 그림 · 구매 · 배치 화면은 없다. 이 파일은 목록과 숫자의 기준이다.
 * 크기는 방 좌표(캐릭터 키 약 150), 값은 발자국. 주 월세가 1,500~1,800이라 작은 소품은 그보다 훨씬 싸게, 큰 가구는 월세 한두 번 값.
 */

export type FurnitureCat = "rest" | "study" | "storage" | "kitchen" | "light" | "plant" | "wall" | "rug" | "hobby" | "pet" | "theme" | "set";
/** floor: 바닥에 놓고 막힌다 · rug: 바닥에 깔고 밟는다 · wall: 뒷벽에 건다 */
export type FurniturePlace = "floor" | "rug" | "wall";
export type Furniture = { id: string; name: string; cat: FurnitureCat; place: FurniturePlace; w: number; h: number; price: number };

export const FURNITURE_CATS: Record<FurnitureCat, string> = {
  rest: "쉬는 곳", study: "공부", storage: "수납", kitchen: "주방 · 식탁", light: "조명", plant: "식물",
  wall: "벽 장식", rug: "깔개", hobby: "취미 · 놀이", pet: "친구 자리", theme: "테마", set: "세트",
};

type Row = [id: string, name: string, place: FurniturePlace, w: number, h: number, price: number];
const rows: Record<FurnitureCat, Row[]> = {
  rest: [
    ["bed-single", "나무 침대", "floor", 150, 187, 900], ["bed-double", "넓은 침대", "floor", 220, 179, 1800], ["bed-canopy", "커튼 침대", "floor", 170, 201, 3000],
    ["bed-bunk", "이층 침대", "floor", 150, 296, 2200], ["hammock", "해먹", "floor", 100, 261, 1200], ["sofa-2", "2인 소파", "floor", 170, 97, 1000],
    ["sofa-3", "긴 소파", "floor", 240, 106, 1600], ["armchair", "안락의자", "floor", 120, 105, 700], ["beanbag", "빈백", "floor", 110, 88, 500],
    ["rocking-chair", "흔들의자", "floor", 100, 114, 800], ["floor-cushion", "방석", "rug", 80, 54, 150], ["kotatsu", "이불 탁자", "floor", 150, 89, 1400],
  ],
  study: [
    ["desk-wood", "나무 책상", "floor", 150, 97, 800], ["desk-corner", "ㄱ자 책상", "floor", 200, 112, 1500], ["desk-standing", "서서 쓰는 책상", "floor", 130, 114, 1100],
    ["chair-study", "공부 의자", "floor", 80, 121, 300], ["chair-gaming", "게이밍 의자", "floor", 90, 116, 900], ["laptop", "노트북", "floor", 60, 49, 600],
    ["monitor-dual", "모니터 두 대", "floor", 110, 69, 1300], ["desk-lamp", "책상 스탠드", "floor", 45, 59, 250], ["whiteboard", "화이트보드", "wall", 150, 99, 700],
    ["corkboard", "메모판", "wall", 120, 95, 350], ["globe", "지구본", "floor", 55, 77, 400], ["book-stack", "쌓아 둔 책", "floor", 55, 49, 120],
  ],
  storage: [
    ["bookshelf-s", "작은 책장", "floor", 130, 128, 500], ["bookshelf-l", "큰 책장", "floor", 130, 176, 1200], ["bookshelf-ladder", "사다리 책장", "floor", 200, 145, 2000],
    ["wardrobe", "옷장", "floor", 130, 130, 1000], ["drawer", "서랍장", "floor", 120, 110, 600], ["chest", "보물 상자", "floor", 95, 72, 800],
    ["display-case", "진열장", "floor", 120, 154, 1500], ["shoe-rack", "신발장", "floor", 110, 108, 300], ["coat-rack", "옷걸이", "floor", 60, 102, 200],
    ["basket", "바구니", "floor", 70, 52, 100],
  ],
  kitchen: [
    ["table-round", "둥근 식탁", "floor", 110, 89, 700], ["table-long", "긴 식탁", "floor", 220, 101, 1400], ["dining-chair", "식탁 의자", "floor", 76, 112, 200],
    ["stool", "스툴", "floor", 60, 57, 120], ["kitchen-counter", "조리대", "floor", 160, 146, 1100], ["fridge", "냉장고", "floor", 95, 136, 1200],
    ["oven", "화덕 오븐", "floor", 120, 119, 1000], ["tea-set", "찻잔 세트", "floor", 60, 50, 250], ["coffee-machine", "커피 머신", "floor", 60, 75, 600],
    ["snack-bowl", "간식 그릇", "floor", 50, 41, 100],
  ],
  light: [
    ["floor-lamp", "키 큰 스탠드", "floor", 50, 102, 350], ["candle", "촛대", "floor", 34, 69, 120], ["lantern", "랜턴", "floor", 44, 68, 200],
    ["chandelier", "샹들리에", "wall", 130, 121, 2000], ["string-lights", "줄 전구", "wall", 240, 97, 400], ["neon-sign", "네온 사인", "wall", 110, 97, 900],
    ["mood-lamp", "달 무드등", "floor", 50, 57, 450], ["fireplace", "벽난로", "wall", 170, 126, 2500],
  ],
  plant: [
    ["pot-small", "작은 화분", "floor", 45, 52, 100], ["pot-monstera", "몬스테라", "floor", 80, 91, 350], ["pot-cactus", "선인장", "floor", 50, 68, 150],
    ["pot-tree", "실내 나무", "floor", 90, 124, 700], ["flower-vase", "꽃병", "floor", 45, 65, 150], ["hanging-plant", "걸이 화분", "wall", 80, 93, 250],
    ["bonsai", "분재", "floor", 80, 76, 500], ["herb-box", "허브 상자", "floor", 110, 77, 300], ["mushroom-pot", "버섯 화분", "floor", 60, 75, 300],
    ["flower-bed", "실내 꽃밭", "floor", 150, 83, 800],
  ],
  wall: [
    ["frame-small", "작은 액자", "wall", 70, 87, 150], ["frame-large", "큰 액자", "wall", 100, 98, 500], ["frame-set", "액자 세 개", "wall", 170, 71, 600],
    ["clock", "벽시계", "wall", 70, 71, 300], ["cuckoo-clock", "뻐꾸기시계", "wall", 75, 98, 700], ["mirror", "거울", "wall", 75, 101, 400],
    ["window", "창문", "wall", 120, 111, 600], ["window-curtain", "커튼 창문", "wall", 170, 120, 900], ["map-poster", "세계 지도", "wall", 160, 137, 400],
    ["calendar", "달력", "wall", 70, 85, 100], ["shelf-wall", "벽 선반", "wall", 140, 89, 300], ["trophy-shelf", "트로피 선반", "wall", 150, 89, 1200],
  ],
  rug: [
    ["rug-round", "둥근 러그", "rug", 320, 181, 400], ["rug-long", "긴 러그", "rug", 448, 154, 600], ["rug-check", "체크 러그", "rug", 352, 195, 500],
    ["rug-fur", "털 러그", "rug", 320, 163, 900], ["rug-star", "별 러그", "rug", 288, 254, 700], ["rug-leaf", "잎사귀 러그", "rug", 320, 213, 700],
    // 러그는 1.6배(2026-12-19 사용자 「러그가 다 너무 작다」 → 질문지 「1.6배」)
    ["carpet-red", "붉은 융단", "rug", 544, 259, 1500], ["tatami", "돗자리", "rug", 352, 190, 350],
  ],
  hobby: [
    ["piano", "피아노", "floor", 150, 146, 2800], ["guitar", "기타", "floor", 55, 109, 600], ["drum", "드럼", "floor", 150, 135, 1800],
    ["record-player", "턴테이블", "floor", 90, 111, 900], ["game-console", "게임기와 TV", "floor", 170, 144, 1600], ["arcade", "오락기", "floor", 90, 116, 2000],
    ["easel", "이젤", "floor", 90, 115, 500], ["telescope", "망원경", "floor", 90, 105, 1200], ["chess-table", "체스 탁자", "floor", 110, 89, 800],
    ["aquarium", "어항", "floor", 150, 138, 1500], ["train-set", "기차 장난감", "rug", 200, 122, 1000], ["plush-bear", "곰 인형", "floor", 70, 88, 400],
  ],
  pet: [
    ["pet-bed", "친구 방석", "rug", 110, 77, 400], ["pet-house", "친구 집", "floor", 110, 110, 900], ["pet-bowl", "밥그릇", "floor", 80, 28, 100],
    ["pet-tower", "놀이 타워", "floor", 110, 126, 800], ["dragon-nest", "드래곤 둥지", "rug", 180, 119, 2000], ["spirit-altar", "신수 제단", "floor", 150, 163, 3000],
  ],
  theme: [
    ["m-armor", "기사 갑옷", "floor", 80, 139, 1500], ["m-throne", "왕좌", "floor", 120, 147, 3000], ["m-banner", "왕국 깃발", "wall", 80, 94, 500],
    ["m-barrel", "나무 통", "floor", 75, 83, 200], ["f-crystal", "빛나는 수정", "floor", 80, 88, 1200], ["f-cauldron", "마법 솥", "floor", 100, 115, 1400],
    ["f-spellbook", "마법 책 받침", "floor", 80, 99, 1000], ["f-mushroom-seat", "버섯 의자", "floor", 90, 80, 400], ["o-watercooler", "정수기", "floor", 60, 100, 500],
    ["o-server", "서버 랙", "floor", 85, 111, 1800],
  ],
  // 세트 가구(2026-12-19 사용자 「세트 느낌이 나는 컬렉션도 있음좋겠어」「세트 구성을 더 많이」「10개씩 말고 더 늘려」): 8세트 × 16개. 다 모으면 세트 칭호
  set: [
    ["sw-bed", "화이트 우드 침대", "floor", 150, 191, 1200], ["sw-sofa", "화이트 우드 소파", "floor", 170, 101, 1100], ["sw-table", "화이트 우드 탁자", "floor", 130, 67, 600], ["sw-desk", "화이트 우드 책상", "floor", 150, 109, 800], ["sw-chair", "화이트 우드 의자", "floor", 70, 106, 400], ["sw-shelf", "화이트 우드 책장", "floor", 110, 125, 900], ["sw-dresser", "화이트 우드 서랍장", "floor", 120, 117, 800], ["sw-lamp", "화이트 우드 스탠드", "floor", 59, 110, 500], ["sw-rug", "화이트 우드 러그", "rug", 320, 170, 700], ["sw-wall", "화이트 우드 벽 장식", "wall", 84, 86, 500], ["sw-armchair", "화이트 우드 1인 의자", "floor", 95, 88, 700], ["sw-nightstand", "화이트 우드 협탁", "floor", 72, 61, 400], ["sw-wardrobe", "화이트 우드 옷장", "floor", 120, 142, 1000], ["sw-plant", "화이트 우드 화분", "floor", 87, 100, 300], ["sw-clock", "화이트 우드 벽시계", "wall", 64, 66, 400], ["sw-tlamp", "화이트 우드 탁상 조명", "floor", 40, 52, 300],
    ["sp-bed", "핑크 드림 침대", "floor", 150, 203, 1200], ["sp-sofa", "핑크 드림 소파", "floor", 170, 120, 1100], ["sp-table", "핑크 드림 탁자", "floor", 130, 93, 600], ["sp-desk", "핑크 드림 책상", "floor", 150, 108, 800], ["sp-chair", "핑크 드림 의자", "floor", 70, 110, 400], ["sp-shelf", "핑크 드림 책장", "floor", 110, 152, 900], ["sp-dresser", "핑크 드림 서랍장", "floor", 120, 124, 800], ["sp-lamp", "핑크 드림 스탠드", "floor", 62, 110, 500], ["sp-rug", "핑크 드림 러그", "rug", 320, 218, 700], ["sp-wall", "핑크 드림 벽 장식", "wall", 84, 79, 500], ["sp-armchair", "핑크 드림 1인 의자", "floor", 95, 93, 700], ["sp-nightstand", "핑크 드림 협탁", "floor", 72, 61, 400], ["sp-wardrobe", "핑크 드림 옷장", "floor", 120, 161, 1000], ["sp-plant", "핑크 드림 화분", "floor", 83, 100, 300], ["sp-clock", "핑크 드림 벽시계", "wall", 64, 70, 400], ["sp-tlamp", "핑크 드림 탁상 조명", "floor", 41, 52, 300],
    ["sc-bed", "중세 성 침대", "floor", 150, 204, 1200], ["sc-sofa", "중세 성 소파", "floor", 170, 126, 1100], ["sc-table", "중세 성 탁자", "floor", 130, 103, 600], ["sc-desk", "중세 성 책상", "floor", 150, 103, 800], ["sc-chair", "중세 성 의자", "floor", 70, 101, 400], ["sc-shelf", "중세 성 책장", "floor", 110, 146, 900], ["sc-dresser", "중세 성 서랍장", "floor", 120, 103, 800], ["sc-lamp", "중세 성 스탠드", "floor", 76, 110, 500], ["sc-rug", "중세 성 러그", "rug", 320, 145, 700], ["sc-wall", "중세 성 벽 장식", "wall", 84, 85, 500], ["sc-armchair", "중세 성 1인 의자", "floor", 95, 101, 700], ["sc-nightstand", "중세 성 협탁", "floor", 72, 60, 400], ["sc-wardrobe", "중세 성 옷장", "floor", 120, 164, 1000], ["sc-plant", "중세 성 화분", "floor", 89, 100, 300], ["sc-clock", "중세 성 벽시계", "wall", 64, 65, 400], ["sc-tlamp", "중세 성 탁상 조명", "floor", 33, 52, 300],
    ["sf-bed", "요정 숲 침대", "floor", 150, 192, 1200], ["sf-sofa", "요정 숲 소파", "floor", 170, 114, 1100], ["sf-table", "요정 숲 탁자", "floor", 130, 74, 600], ["sf-desk", "요정 숲 책상", "floor", 150, 79, 800], ["sf-chair", "요정 숲 의자", "floor", 70, 82, 400], ["sf-shelf", "요정 숲 책장", "floor", 110, 102, 900], ["sf-dresser", "요정 숲 서랍장", "floor", 120, 67, 800], ["sf-lamp", "요정 숲 스탠드", "floor", 67, 110, 500], ["sf-rug", "요정 숲 러그", "rug", 320, 183, 700], ["sf-wall", "요정 숲 벽 장식", "wall", 84, 82, 500], ["sf-armchair", "요정 숲 1인 의자", "floor", 95, 95, 700], ["sf-nightstand", "요정 숲 협탁", "floor", 72, 57, 400], ["sf-wardrobe", "요정 숲 옷장", "floor", 120, 123, 1000], ["sf-plant", "요정 숲 화분", "floor", 78, 100, 300], ["sf-clock", "요정 숲 벽시계", "wall", 64, 62, 400], ["sf-tlamp", "요정 숲 탁상 조명", "floor", 36, 52, 300],
    ["sm-bed", "바닷가 마린 침대", "floor", 150, 191, 1200], ["sm-sofa", "바닷가 마린 소파", "floor", 170, 126, 1100], ["sm-table", "바닷가 마린 탁자", "floor", 130, 62, 600], ["sm-desk", "바닷가 마린 책상", "floor", 150, 110, 800], ["sm-chair", "바닷가 마린 의자", "floor", 70, 107, 400], ["sm-shelf", "바닷가 마린 책장", "floor", 110, 127, 900], ["sm-dresser", "바닷가 마린 서랍장", "floor", 120, 128, 800], ["sm-lamp", "바닷가 마린 스탠드", "floor", 62, 110, 500], ["sm-rug", "바닷가 마린 러그", "rug", 320, 233, 700], ["sm-wall", "바닷가 마린 벽 장식", "wall", 84, 90, 500], ["sm-armchair", "바닷가 마린 1인 의자", "floor", 95, 93, 700], ["sm-nightstand", "바닷가 마린 협탁", "floor", 72, 63, 400], ["sm-wardrobe", "바닷가 마린 옷장", "floor", 120, 133, 1000], ["sm-plant", "바닷가 마린 화분", "floor", 88, 100, 300], ["sm-clock", "바닷가 마린 벽시계", "wall", 64, 69, 400], ["sm-tlamp", "바닷가 마린 탁상 조명", "floor", 46, 52, 300],
    ["ss-bed", "우주 별빛 침대", "floor", 150, 183, 1200], ["ss-sofa", "우주 별빛 소파", "floor", 170, 119, 1100], ["ss-table", "우주 별빛 탁자", "floor", 130, 62, 600], ["ss-desk", "우주 별빛 책상", "floor", 150, 101, 800], ["ss-chair", "우주 별빛 의자", "floor", 70, 112, 400], ["ss-shelf", "우주 별빛 책장", "floor", 110, 147, 900], ["ss-dresser", "우주 별빛 서랍장", "floor", 120, 109, 800], ["ss-lamp", "우주 별빛 스탠드", "floor", 61, 110, 500], ["ss-rug", "우주 별빛 러그", "rug", 320, 179, 700], ["ss-wall", "우주 별빛 벽 장식", "wall", 84, 96, 500], ["ss-armchair", "우주 별빛 1인 의자", "floor", 95, 92, 700], ["ss-nightstand", "우주 별빛 협탁", "floor", 72, 53, 400], ["ss-wardrobe", "우주 별빛 옷장", "floor", 120, 155, 1000], ["ss-plant", "우주 별빛 화분", "floor", 88, 100, 300], ["ss-clock", "우주 별빛 벽시계", "wall", 64, 65, 400], ["ss-tlamp", "우주 별빛 탁상 조명", "floor", 42, 52, 300],
    ["sk-bed", "카페 레트로 침대", "floor", 150, 176, 1200], ["sk-sofa", "카페 레트로 소파", "floor", 170, 102, 1100], ["sk-table", "카페 레트로 탁자", "floor", 130, 68, 600], ["sk-desk", "카페 레트로 책상", "floor", 150, 99, 800], ["sk-chair", "카페 레트로 의자", "floor", 70, 101, 400], ["sk-shelf", "카페 레트로 책장", "floor", 110, 135, 900], ["sk-dresser", "카페 레트로 서랍장", "floor", 120, 104, 800], ["sk-lamp", "카페 레트로 스탠드", "floor", 66, 110, 500], ["sk-rug", "카페 레트로 러그", "rug", 320, 159, 700], ["sk-wall", "카페 레트로 벽 장식", "wall", 84, 103, 500], ["sk-armchair", "카페 레트로 1인 의자", "floor", 95, 79, 700], ["sk-nightstand", "카페 레트로 협탁", "floor", 72, 58, 400], ["sk-wardrobe", "카페 레트로 옷장", "floor", 120, 157, 1000], ["sk-plant", "카페 레트로 화분", "floor", 87, 100, 300], ["sk-clock", "카페 레트로 벽시계", "wall", 64, 65, 400], ["sk-tlamp", "카페 레트로 탁상 조명", "floor", 40, 52, 300],
    ["sj-bed", "다다미 침대", "floor", 150, 124, 1200], ["sj-sofa", "다다미 소파", "floor", 170, 102, 1100], ["sj-table", "다다미 탁자", "floor", 130, 58, 600], ["sj-desk", "다다미 책상", "floor", 150, 94, 800], ["sj-chair", "다다미 의자", "floor", 70, 92, 400], ["sj-shelf", "다다미 책장", "floor", 110, 104, 900], ["sj-dresser", "다다미 서랍장", "floor", 120, 104, 800], ["sj-lamp", "다다미 스탠드", "floor", 50, 110, 500], ["sj-rug", "다다미 러그", "rug", 320, 154, 700], ["sj-wall", "다다미 벽 장식", "wall", 84, 67, 500], ["sj-armchair", "다다미 1인 의자", "floor", 95, 87, 700], ["sj-nightstand", "다다미 협탁", "floor", 72, 56, 400], ["sj-wardrobe", "다다미 옷장", "floor", 120, 142, 1000], ["sj-plant", "다다미 화분", "floor", 94, 100, 300], ["sj-clock", "다다미 벽시계", "wall", 64, 66, 400], ["sj-tlamp", "다다미 탁상 조명", "floor", 33, 52, 300],
    // 세트마다 24개 더(2026-12-20 사용자 「세트 구성수가 부족한거같음」 → 질문지 「세트당 40개」)
    ["sw-sofa3", "화이트 우드 3인 소파", "floor", 210, 103, 1400], ["sw-dtable", "화이트 우드 식탁", "floor", 150, 96, 900], ["sw-dchair", "화이트 우드 식탁 의자", "floor", 70, 105, 400], ["sw-stool", "화이트 우드 스툴", "floor", 60, 57, 250], ["sw-bench", "화이트 우드 벤치", "floor", 140, 55, 500], ["sw-ottoman", "화이트 우드 발받침", "floor", 75, 58, 300],
    ["sw-sidetable", "화이트 우드 사이드 테이블", "floor", 80, 61, 400], ["sw-tvstand", "화이트 우드 TV장", "floor", 150, 119, 900], ["sw-fridge", "화이트 우드 냉장고", "floor", 94, 150, 1000], ["sw-counter", "화이트 우드 조리대", "floor", 140, 130, 900], ["sw-stove", "화이트 우드 레인지", "floor", 120, 143, 900], ["sw-cabinet", "화이트 우드 장식장", "floor", 114, 150, 1000],
    ["sw-vanity", "화이트 우드 화장대", "floor", 120, 155, 900], ["sw-screen", "화이트 우드 칸막이", "floor", 160, 149, 700], ["sw-coatrack", "화이트 우드 옷걸이", "floor", 82, 140, 300], ["sw-fireplace", "화이트 우드 벽난로", "floor", 160, 162, 1500], ["sw-plant2", "화이트 우드 꽃 화분", "floor", 52, 60, 200], ["sw-vase", "화이트 우드 꽃병", "floor", 37, 56, 200],
    ["sw-toybox", "화이트 우드 수납 상자", "floor", 110, 59, 500], ["sw-rug2", "화이트 우드 작은 러그", "rug", 200, 90, 400], ["sw-window", "화이트 우드 커튼 창문", "wall", 140, 105, 700], ["sw-wshelf", "화이트 우드 벽 선반", "wall", 110, 65, 400], ["sw-frame", "화이트 우드 액자", "wall", 100, 97, 400], ["sw-garland", "화이트 우드 가랜드", "wall", 170, 57, 300],
    ["sp-sofa3", "핑크 드림 3인 소파", "floor", 210, 129, 1400], ["sp-dtable", "핑크 드림 식탁", "floor", 150, 99, 900], ["sp-dchair", "핑크 드림 식탁 의자", "floor", 70, 113, 400], ["sp-stool", "핑크 드림 스툴", "floor", 60, 56, 250], ["sp-bench", "핑크 드림 벤치", "floor", 140, 63, 500], ["sp-ottoman", "핑크 드림 발받침", "floor", 75, 65, 300],
    ["sp-sidetable", "핑크 드림 사이드 테이블", "floor", 80, 69, 400], ["sp-tvstand", "핑크 드림 TV장", "floor", 150, 136, 900], ["sp-fridge", "핑크 드림 냉장고", "floor", 93, 150, 1000], ["sp-counter", "핑크 드림 조리대", "floor", 140, 133, 900], ["sp-stove", "핑크 드림 레인지", "floor", 120, 138, 900], ["sp-cabinet", "핑크 드림 장식장", "floor", 110, 150, 1000],
    ["sp-vanity", "핑크 드림 화장대", "floor", 120, 164, 900], ["sp-screen", "핑크 드림 칸막이", "floor", 160, 140, 700], ["sp-coatrack", "핑크 드림 옷걸이", "floor", 79, 140, 300], ["sp-fireplace", "핑크 드림 벽난로", "floor", 160, 146, 1500], ["sp-plant2", "핑크 드림 꽃 화분", "floor", 46, 60, 200], ["sp-vase", "핑크 드림 꽃병", "floor", 37, 56, 200],
    ["sp-toybox", "핑크 드림 수납 상자", "floor", 110, 81, 500], ["sp-rug2", "핑크 드림 작은 러그", "rug", 200, 125, 400], ["sp-window", "핑크 드림 커튼 창문", "wall", 140, 140, 700], ["sp-wshelf", "핑크 드림 벽 선반", "wall", 110, 79, 400], ["sp-frame", "핑크 드림 액자", "wall", 100, 88, 400], ["sp-garland", "핑크 드림 가랜드", "wall", 170, 80, 300],
    ["sc-sofa3", "중세 성 3인 소파", "floor", 210, 128, 1400], ["sc-dtable", "중세 성 식탁", "floor", 150, 92, 900], ["sc-dchair", "중세 성 식탁 의자", "floor", 70, 122, 400], ["sc-stool", "중세 성 스툴", "floor", 60, 62, 250], ["sc-bench", "중세 성 벤치", "floor", 140, 55, 500], ["sc-ottoman", "중세 성 발받침", "floor", 75, 65, 300],
    ["sc-sidetable", "중세 성 사이드 테이블", "floor", 80, 96, 400], ["sc-tvstand", "중세 성 TV장", "floor", 150, 129, 900], ["sc-fridge", "중세 성 냉장고", "floor", 90, 150, 1000], ["sc-counter", "중세 성 조리대", "floor", 140, 131, 900], ["sc-stove", "중세 성 레인지", "floor", 120, 139, 900], ["sc-cabinet", "중세 성 장식장", "floor", 114, 150, 1000],
    ["sc-vanity", "중세 성 화장대", "floor", 120, 175, 900], ["sc-screen", "중세 성 칸막이", "floor", 160, 138, 700], ["sc-coatrack", "중세 성 옷걸이", "floor", 78, 140, 300], ["sc-fireplace", "중세 성 벽난로", "floor", 160, 133, 1500], ["sc-plant2", "중세 성 꽃 화분", "floor", 52, 60, 200], ["sc-vase", "중세 성 꽃병", "floor", 40, 56, 200],
    ["sc-toybox", "중세 성 수납 상자", "floor", 110, 79, 500], ["sc-rug2", "중세 성 작은 러그", "rug", 200, 94, 400], ["sc-window", "중세 성 커튼 창문", "wall", 140, 116, 700], ["sc-wshelf", "중세 성 벽 선반", "wall", 110, 79, 400], ["sc-frame", "중세 성 액자", "wall", 100, 91, 400], ["sc-garland", "중세 성 가랜드", "wall", 170, 76, 300],
    ["sf-sofa3", "요정 숲 3인 소파", "floor", 210, 117, 1400], ["sf-dtable", "요정 숲 식탁", "floor", 150, 92, 900], ["sf-dchair", "요정 숲 식탁 의자", "floor", 70, 83, 400], ["sf-stool", "요정 숲 스툴", "floor", 60, 57, 250], ["sf-bench", "요정 숲 벤치", "floor", 140, 66, 500], ["sf-ottoman", "요정 숲 발받침", "floor", 75, 59, 300],
    ["sf-sidetable", "요정 숲 사이드 테이블", "floor", 80, 65, 400], ["sf-tvstand", "요정 숲 TV장", "floor", 150, 130, 900], ["sf-fridge", "요정 숲 냉장고", "floor", 120, 150, 1000], ["sf-counter", "요정 숲 조리대", "floor", 140, 116, 900], ["sf-stove", "요정 숲 레인지", "floor", 120, 119, 900], ["sf-cabinet", "요정 숲 장식장", "floor", 141, 150, 1000],
    ["sf-vanity", "요정 숲 화장대", "floor", 120, 163, 900], ["sf-screen", "요정 숲 칸막이", "floor", 160, 137, 700], ["sf-coatrack", "요정 숲 옷걸이", "floor", 82, 140, 300], ["sf-fireplace", "요정 숲 벽난로", "floor", 160, 132, 1500], ["sf-plant2", "요정 숲 꽃 화분", "floor", 56, 60, 200], ["sf-vase", "요정 숲 꽃병", "floor", 34, 56, 200],
    ["sf-toybox", "요정 숲 수납 상자", "floor", 110, 84, 500], ["sf-rug2", "요정 숲 작은 러그", "rug", 200, 108, 400], ["sf-window", "요정 숲 커튼 창문", "wall", 140, 127, 700], ["sf-wshelf", "요정 숲 벽 선반", "wall", 110, 68, 400], ["sf-frame", "요정 숲 액자", "wall", 100, 86, 400], ["sf-garland", "요정 숲 가랜드", "wall", 170, 82, 300],
    ["sm-sofa3", "바닷가 마린 3인 소파", "floor", 210, 131, 1400], ["sm-dtable", "바닷가 마린 식탁", "floor", 150, 101, 900], ["sm-dchair", "바닷가 마린 식탁 의자", "floor", 70, 109, 400], ["sm-stool", "바닷가 마린 스툴", "floor", 60, 59, 250], ["sm-bench", "바닷가 마린 벤치", "floor", 140, 62, 500], ["sm-ottoman", "바닷가 마린 발받침", "floor", 75, 62, 300],
    ["sm-sidetable", "바닷가 마린 사이드 테이블", "floor", 80, 90, 400], ["sm-tvstand", "바닷가 마린 TV장", "floor", 150, 125, 900], ["sm-fridge", "바닷가 마린 냉장고", "floor", 91, 150, 1000], ["sm-counter", "바닷가 마린 조리대", "floor", 140, 134, 900], ["sm-stove", "바닷가 마린 레인지", "floor", 120, 161, 900], ["sm-cabinet", "바닷가 마린 장식장", "floor", 122, 150, 1000],
    ["sm-vanity", "바닷가 마린 화장대", "floor", 120, 157, 900], ["sm-screen", "바닷가 마린 칸막이", "floor", 160, 135, 700], ["sm-coatrack", "바닷가 마린 옷걸이", "floor", 78, 140, 300], ["sm-fireplace", "바닷가 마린 벽난로", "floor", 160, 168, 1500], ["sm-plant2", "바닷가 마린 꽃 화분", "floor", 49, 60, 200], ["sm-vase", "바닷가 마린 꽃병", "floor", 36, 56, 200],
    ["sm-toybox", "바닷가 마린 수납 상자", "floor", 110, 79, 500], ["sm-rug2", "바닷가 마린 작은 러그", "rug", 200, 119, 400], ["sm-window", "바닷가 마린 커튼 창문", "wall", 140, 136, 700], ["sm-wshelf", "바닷가 마린 벽 선반", "wall", 110, 74, 400], ["sm-frame", "바닷가 마린 액자", "wall", 100, 97, 400], ["sm-garland", "바닷가 마린 가랜드", "wall", 170, 74, 300],
    ["ss-sofa3", "우주 별빛 3인 소파", "floor", 210, 109, 1400], ["ss-dtable", "우주 별빛 식탁", "floor", 150, 95, 900], ["ss-dchair", "우주 별빛 식탁 의자", "floor", 70, 110, 400], ["ss-stool", "우주 별빛 스툴", "floor", 60, 55, 250], ["ss-bench", "우주 별빛 벤치", "floor", 140, 60, 500], ["ss-ottoman", "우주 별빛 발받침", "floor", 75, 61, 300],
    ["ss-sidetable", "우주 별빛 사이드 테이블", "floor", 80, 89, 400], ["ss-tvstand", "우주 별빛 TV장", "floor", 150, 129, 900], ["ss-fridge", "우주 별빛 냉장고", "floor", 89, 150, 1000], ["ss-counter", "우주 별빛 조리대", "floor", 140, 139, 900], ["ss-stove", "우주 별빛 레인지", "floor", 120, 160, 900], ["ss-cabinet", "우주 별빛 장식장", "floor", 112, 150, 1000],
    ["ss-vanity", "우주 별빛 화장대", "floor", 120, 176, 900], ["ss-screen", "우주 별빛 칸막이", "floor", 160, 137, 700], ["ss-coatrack", "우주 별빛 옷걸이", "floor", 80, 140, 300], ["ss-fireplace", "우주 별빛 벽난로", "floor", 160, 152, 1500], ["ss-plant2", "우주 별빛 꽃 화분", "floor", 51, 60, 200], ["ss-vase", "우주 별빛 꽃병", "floor", 37, 56, 200],
    ["ss-toybox", "우주 별빛 수납 상자", "floor", 110, 89, 500], ["ss-rug2", "우주 별빛 작은 러그", "rug", 200, 93, 400], ["ss-window", "우주 별빛 커튼 창문", "wall", 140, 141, 700], ["ss-wshelf", "우주 별빛 벽 선반", "wall", 110, 76, 400], ["ss-frame", "우주 별빛 액자", "wall", 100, 105, 400], ["ss-garland", "우주 별빛 가랜드", "wall", 170, 70, 300],
    ["sk-sofa3", "카페 레트로 3인 소파", "floor", 210, 98, 1400], ["sk-dtable", "카페 레트로 식탁", "floor", 150, 88, 900], ["sk-dchair", "카페 레트로 식탁 의자", "floor", 70, 105, 400], ["sk-stool", "카페 레트로 스툴", "floor", 60, 62, 250], ["sk-bench", "카페 레트로 벤치", "floor", 140, 57, 500], ["sk-ottoman", "카페 레트로 발받침", "floor", 75, 67, 300],
    ["sk-sidetable", "카페 레트로 사이드 테이블", "floor", 80, 88, 400], ["sk-tvstand", "카페 레트로 TV장", "floor", 150, 123, 900], ["sk-fridge", "카페 레트로 냉장고", "floor", 88, 150, 1000], ["sk-counter", "카페 레트로 조리대", "floor", 140, 129, 900], ["sk-stove", "카페 레트로 레인지", "floor", 120, 143, 900], ["sk-cabinet", "카페 레트로 장식장", "floor", 104, 150, 1000],
    ["sk-vanity", "카페 레트로 화장대", "floor", 120, 155, 900], ["sk-screen", "카페 레트로 칸막이", "floor", 160, 148, 700], ["sk-coatrack", "카페 레트로 옷걸이", "floor", 76, 140, 300], ["sk-fireplace", "카페 레트로 벽난로", "floor", 160, 149, 1500], ["sk-plant2", "카페 레트로 꽃 화분", "floor", 50, 60, 200], ["sk-vase", "카페 레트로 꽃병", "floor", 42, 56, 200],
    ["sk-toybox", "카페 레트로 수납 상자", "floor", 110, 85, 500], ["sk-rug2", "카페 레트로 작은 러그", "rug", 200, 111, 400], ["sk-window", "카페 레트로 커튼 창문", "wall", 140, 142, 700], ["sk-wshelf", "카페 레트로 벽 선반", "wall", 110, 69, 400], ["sk-frame", "카페 레트로 액자", "wall", 100, 93, 400], ["sk-garland", "카페 레트로 가랜드", "wall", 170, 72, 300],
    ["sj-sofa3", "다다미 3인 소파", "floor", 210, 101, 1400], ["sj-dtable", "다다미 식탁", "floor", 150, 82, 900], ["sj-dchair", "다다미 식탁 의자", "floor", 70, 93, 400], ["sj-stool", "다다미 스툴", "floor", 60, 58, 250], ["sj-bench", "다다미 벤치", "floor", 140, 47, 500], ["sj-ottoman", "다다미 발받침", "floor", 75, 54, 300],
    ["sj-sidetable", "다다미 사이드 테이블", "floor", 80, 64, 400], ["sj-tvstand", "다다미 TV장", "floor", 150, 123, 900], ["sj-fridge", "다다미 냉장고", "floor", 86, 150, 1000], ["sj-counter", "다다미 조리대", "floor", 140, 116, 900], ["sj-stove", "다다미 레인지", "floor", 120, 145, 900], ["sj-cabinet", "다다미 장식장", "floor", 136, 150, 1000],
    ["sj-vanity", "다다미 화장대", "floor", 120, 144, 900], ["sj-screen", "다다미 칸막이", "floor", 160, 134, 700], ["sj-coatrack", "다다미 옷걸이", "floor", 75, 140, 300], ["sj-fireplace", "다다미 벽난로", "floor", 160, 125, 1500], ["sj-plant2", "다다미 꽃 화분", "floor", 49, 60, 200], ["sj-vase", "다다미 꽃병", "floor", 37, 56, 200],
    ["sj-toybox", "다다미 수납 상자", "floor", 110, 71, 500], ["sj-rug2", "다다미 작은 러그", "rug", 200, 78, 400], ["sj-window", "다다미 커튼 창문", "wall", 140, 100, 700], ["sj-wshelf", "다다미 벽 선반", "wall", 110, 62, 400], ["sj-frame", "다다미 액자", "wall", 100, 75, 400], ["sj-garland", "다다미 가랜드", "wall", 170, 78, 300],
    // 세트마다 화장실 · 주방 8개 + 친구 자리 2개(2026-12-21 방 나누기 뒤 「화장실 · 주방 가구 시안」 「왜 펫 쿠션이랑 드래곤 데리고올수있는 가구는 없어?」 → 「방석 + 둥지 둘」)
    ["sw-bathtub", "화이트 우드 욕조", "floor", 180, 118, 1200], ["sw-toilet", "화이트 우드 변기", "floor", 80, 122, 500], ["sw-washstand", "화이트 우드 세면대", "floor", 110, 157, 700], ["sw-towelshelf", "화이트 우드 수건 선반", "floor", 95, 134, 500], ["sw-towelstand", "화이트 우드 수건 스탠드", "floor", 90, 97, 300], ["sw-bathmat", "화이트 우드 욕실 매트", "rug", 160, 90, 300], ["sw-island", "화이트 우드 아일랜드 조리대", "floor", 190, 124, 1000], ["sw-hutch", "화이트 우드 그릇장", "floor", 130, 156, 900], ["sw-petbed", "화이트 우드 친구 방석", "rug", 140, 103, 600], ["sw-nest", "화이트 우드 큰 둥지", "rug", 260, 131, 2200],
    ["sp-bathtub", "핑크 드림 욕조", "floor", 180, 166, 1200], ["sp-toilet", "핑크 드림 변기", "floor", 80, 144, 500], ["sp-washstand", "핑크 드림 세면대", "floor", 110, 151, 700], ["sp-towelshelf", "핑크 드림 수건 선반", "floor", 95, 188, 500], ["sp-towelstand", "핑크 드림 수건 스탠드", "floor", 90, 105, 300], ["sp-bathmat", "핑크 드림 욕실 매트", "rug", 160, 105, 300], ["sp-island", "핑크 드림 아일랜드 조리대", "floor", 190, 120, 1000], ["sp-hutch", "핑크 드림 그릇장", "floor", 130, 199, 900], ["sp-petbed", "핑크 드림 친구 방석", "rug", 140, 110, 600], ["sp-nest", "핑크 드림 큰 둥지", "rug", 260, 162, 2200],
    ["sc-bathtub", "중세 성 욕조", "floor", 180, 153, 1200], ["sc-toilet", "중세 성 변기", "floor", 80, 146, 500], ["sc-washstand", "중세 성 세면대", "floor", 110, 179, 700], ["sc-towelshelf", "중세 성 수건 선반", "floor", 95, 187, 500], ["sc-towelstand", "중세 성 수건 스탠드", "floor", 90, 96, 300], ["sc-bathmat", "중세 성 욕실 매트", "rug", 160, 102, 300], ["sc-island", "중세 성 아일랜드 조리대", "floor", 190, 134, 1000], ["sc-hutch", "중세 성 그릇장", "floor", 130, 191, 900], ["sc-petbed", "중세 성 친구 방석", "rug", 140, 112, 600], ["sc-nest", "중세 성 큰 둥지", "rug", 260, 155, 2200],
    ["sf-bathtub", "요정 숲 욕조", "floor", 180, 158, 1200], ["sf-toilet", "요정 숲 변기", "floor", 80, 135, 500], ["sf-washstand", "요정 숲 세면대", "floor", 110, 170, 700], ["sf-towelshelf", "요정 숲 수건 선반", "floor", 95, 171, 500], ["sf-towelstand", "요정 숲 수건 스탠드", "floor", 90, 100, 300], ["sf-bathmat", "요정 숲 욕실 매트", "rug", 160, 104, 300], ["sf-island", "요정 숲 아일랜드 조리대", "floor", 190, 123, 1000], ["sf-hutch", "요정 숲 그릇장", "floor", 130, 190, 900], ["sf-petbed", "요정 숲 친구 방석", "rug", 140, 119, 600], ["sf-nest", "요정 숲 큰 둥지", "rug", 260, 183, 2200],
    ["sm-bathtub", "바닷가 마린 욕조", "floor", 180, 147, 1200], ["sm-toilet", "바닷가 마린 변기", "floor", 80, 148, 500], ["sm-washstand", "바닷가 마린 세면대", "floor", 110, 168, 700], ["sm-towelshelf", "바닷가 마린 수건 선반", "floor", 95, 182, 500], ["sm-towelstand", "바닷가 마린 수건 스탠드", "floor", 90, 109, 300], ["sm-bathmat", "바닷가 마린 욕실 매트", "rug", 160, 99, 300], ["sm-island", "바닷가 마린 아일랜드 조리대", "floor", 190, 136, 1000], ["sm-hutch", "바닷가 마린 그릇장", "floor", 130, 180, 900], ["sm-petbed", "바닷가 마린 친구 방석", "rug", 140, 111, 600], ["sm-nest", "바닷가 마린 큰 둥지", "rug", 260, 163, 2200],
    ["ss-bathtub", "우주 별빛 욕조", "floor", 180, 160, 1200], ["ss-toilet", "우주 별빛 변기", "floor", 80, 134, 500], ["ss-washstand", "우주 별빛 세면대", "floor", 110, 163, 700], ["ss-towelshelf", "우주 별빛 수건 선반", "floor", 95, 202, 500], ["ss-towelstand", "우주 별빛 수건 스탠드", "floor", 90, 93, 300], ["ss-bathmat", "우주 별빛 욕실 매트", "rug", 160, 100, 300], ["ss-island", "우주 별빛 아일랜드 조리대", "floor", 190, 128, 1000], ["ss-hutch", "우주 별빛 그릇장", "floor", 130, 176, 900], ["ss-petbed", "우주 별빛 친구 방석", "rug", 140, 104, 600], ["ss-nest", "우주 별빛 큰 둥지", "rug", 260, 134, 2200],
    ["sk-bathtub", "카페 레트로 욕조", "floor", 180, 155, 1200], ["sk-toilet", "카페 레트로 변기", "floor", 80, 127, 500], ["sk-washstand", "카페 레트로 세면대", "floor", 110, 161, 700], ["sk-towelshelf", "카페 레트로 수건 선반", "floor", 95, 187, 500], ["sk-towelstand", "카페 레트로 수건 스탠드", "floor", 90, 99, 300], ["sk-bathmat", "카페 레트로 욕실 매트", "rug", 160, 100, 300], ["sk-island", "카페 레트로 아일랜드 조리대", "floor", 190, 132, 1000], ["sk-hutch", "카페 레트로 그릇장", "floor", 130, 177, 900], ["sk-petbed", "카페 레트로 친구 방석", "rug", 140, 112, 600], ["sk-nest", "카페 레트로 큰 둥지", "rug", 260, 149, 2200],
    ["sj-bathtub", "다다미 욕조", "floor", 180, 119, 1200], ["sj-toilet", "다다미 변기", "floor", 80, 125, 500], ["sj-washstand", "다다미 세면대", "floor", 110, 141, 700], ["sj-towelshelf", "다다미 수건 선반", "floor", 95, 172, 500], ["sj-towelstand", "다다미 수건 스탠드", "floor", 90, 91, 300], ["sj-bathmat", "다다미 욕실 매트", "rug", 160, 98, 300], ["sj-island", "다다미 아일랜드 조리대", "floor", 190, 121, 1000], ["sj-hutch", "다다미 그릇장", "floor", 130, 157, 900], ["sj-petbed", "다다미 친구 방석", "rug", 140, 102, 600], ["sj-nest", "다다미 큰 둥지", "rug", 260, 147, 2200],
    // 프린세스 세트(2026-12-21 사용자 「우리집은 완전 공주방 해주면 좋겠어, 레이스침대랑 샹들리에 넘 좋아」「완전 고급진느낌으로! 핑크색 아니어도 되니까 반짝 반짝 화려하게」
    // → 시안 10개 「이대로, 50개로 채우기」). 다른 세트와 같은 50부분, 거울 · 샹들리에 · 티아라가 벽 장식 · 가랜드 · 작은 화분 자리
    ["sr-bed", "프린세스 레이스 캐노피 침대", "floor", 200, 204, 1800], ["sr-sofa", "프린세스 소파", "floor", 170, 136, 1600], ["sr-table", "프린세스 탁자", "floor", 130, 105, 900], ["sr-desk", "프린세스 책상", "floor", 150, 109, 1200],
    ["sr-chair", "프린세스 의자", "floor", 70, 130, 600], ["sr-shelf", "프린세스 책장", "floor", 110, 175, 1400], ["sr-dresser", "프린세스 서랍장", "floor", 120, 97, 1200], ["sr-lamp", "프린세스 스탠드", "floor", 59, 107, 800],
    ["sr-rug", "프린세스 러그", "rug", 320, 183, 1000], ["sr-wall", "프린세스 벽 거울", "wall", 95, 122, 900], ["sr-armchair", "프린세스 1인 의자", "floor", 95, 125, 1000], ["sr-nightstand", "프린세스 협탁", "floor", 72, 69, 600],
    ["sr-wardrobe", "프린세스 옷장", "floor", 120, 180, 1500], ["sr-plant", "프린세스 화분", "floor", 87, 102, 400], ["sr-clock", "프린세스 벽시계", "wall", 64, 70, 600], ["sr-tlamp", "프린세스 탁상 조명", "floor", 40, 59, 400],
    ["sr-sofa3", "프린세스 3인 소파", "floor", 210, 122, 2100], ["sr-dtable", "프린세스 식탁", "floor", 150, 81, 1400], ["sr-dchair", "프린세스 식탁 의자", "floor", 70, 120, 600], ["sr-stool", "프린세스 스툴", "floor", 60, 48, 400],
    ["sr-bench", "프린세스 벤치", "floor", 140, 64, 800], ["sr-ottoman", "프린세스 발받침", "floor", 75, 53, 400], ["sr-sidetable", "프린세스 사이드 테이블", "floor", 80, 84, 600], ["sr-tvstand", "프린세스 TV장", "floor", 150, 178, 1400],
    ["sr-fridge", "프린세스 냉장고", "floor", 94, 181, 1500], ["sr-counter", "프린세스 조리대", "floor", 140, 142, 1400], ["sr-stove", "프린세스 레인지", "floor", 120, 161, 1400], ["sr-cabinet", "프린세스 장식장", "floor", 114, 169, 1500],
    ["sr-vanity", "프린세스 화장대", "floor", 120, 180, 1400], ["sr-screen", "프린세스 칸막이", "floor", 160, 161, 1000], ["sr-coatrack", "프린세스 옷걸이", "floor", 82, 112, 400], ["sr-fireplace", "프린세스 벽난로", "floor", 160, 178, 2200],
    ["sr-plant2", "프린세스 티아라 받침", "floor", 75, 77, 1200], ["sr-vase", "프린세스 꽃병", "floor", 37, 50, 300], ["sr-toybox", "프린세스 수납 상자", "floor", 110, 108, 800], ["sr-rug2", "프린세스 작은 러그", "rug", 200, 129, 600],
    ["sr-window", "프린세스 커튼 창문", "wall", 140, 174, 1000], ["sr-wshelf", "프린세스 벽 선반", "wall", 110, 105, 600], ["sr-frame", "프린세스 액자", "wall", 100, 112, 600], ["sr-garland", "프린세스 크리스털 샹들리에", "wall", 170, 210, 2000],
    ["sr-bathtub", "프린세스 욕조", "floor", 180, 169, 1800], ["sr-toilet", "프린세스 변기", "floor", 80, 149, 800], ["sr-washstand", "프린세스 세면대", "floor", 110, 153, 1000], ["sr-towelshelf", "프린세스 수건 선반", "floor", 95, 179, 800],
    ["sr-towelstand", "프린세스 수건 스탠드", "floor", 90, 138, 400], ["sr-bathmat", "프린세스 욕실 매트", "rug", 160, 95, 400], ["sr-island", "프린세스 아일랜드 조리대", "floor", 190, 130, 1500], ["sr-hutch", "프린세스 그릇장", "floor", 130, 188, 1400],
    ["sr-petbed", "프린세스 친구 방석", "rug", 140, 103, 900], ["sr-nest", "프린세스 큰 둥지", "rug", 260, 197, 3000],
  ],
};

export const FURNITURE: Furniture[] = (Object.keys(rows) as FurnitureCat[]).flatMap((cat) =>
  rows[cat].map(([id, name, place, w, h, price]) => ({ id, name, cat, place, w, h, price })));
const BY_ID = new Map(FURNITURE.map((f) => [f.id, f]));
export const furnitureOf = (id: string): Furniture | undefined => BY_ID.get(id);
/** 세트(2026-12-19). 세트 가구는 「{세트 이름} {부분}」이고 번호는 「{세트}-{부분}」이다. 50개를 모두 가지면 세트 칭호(titles.ts set*)를 얻는다 */
export interface FurnitureSet { id: string; name: string; icon: string; /** 칭호 열쇠(DB my_house_titles가 센다) */ metric: string }
export const FURNITURE_SETS: FurnitureSet[] = [
  { id: 'sw', name: '화이트 우드', icon: '🤍', metric: 'setw' },
  { id: 'sp', name: '핑크 드림', icon: '💗', metric: 'setp' },
  { id: 'sc', name: '중세 성', icon: '🏰', metric: 'setc' },
  { id: 'sf', name: '요정 숲', icon: '🍄', metric: 'setf' },
  { id: 'sm', name: '바닷가 마린', icon: '⚓', metric: 'setm' },
  { id: 'ss', name: '우주 별빛', icon: '🪐', metric: 'sets' },
  { id: 'sk', name: '카페 레트로', icon: '☕', metric: 'setk' },
  { id: 'sj', name: '다다미', icon: '🎋', metric: 'setj' },
  { id: 'sr', name: '프린세스', icon: '👑', metric: 'setr' },
];
export const SET_PARTS = ['bed', 'sofa', 'table', 'desk', 'chair', 'shelf', 'dresser', 'lamp', 'rug', 'wall', 'armchair', 'nightstand', 'wardrobe', 'plant', 'clock', 'tlamp',
  'sofa3', 'dtable', 'dchair', 'stool', 'bench', 'ottoman', 'sidetable', 'tvstand', 'fridge', 'counter', 'stove', 'cabinet',
  'vanity', 'screen', 'coatrack', 'fireplace', 'plant2', 'vase', 'toybox', 'rug2', 'window', 'wshelf', 'frame', 'garland',
  'bathtub', 'toilet', 'washstand', 'towelshelf', 'towelstand', 'bathmat', 'island', 'hutch', 'petbed', 'nest'] as const;
export const setOf = (item: string) => FURNITURE_SETS.find((s) => item.startsWith(s.id + '-'));
export const setItems = (set: string) => SET_PARTS.map((p) => `${set}-${p}`);


/** 집 등급마다 놓을 수 있는 가구 수 (2026-12-18 질문지 답 「등급별 제한」). 보유 수에는 제한이 없다. */
export const FURNITURE_MAX: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 10, 2: 18, 3: 28, 4: 40, 5: 60 };

/** 가구 그림(2026-12-18 코덱스, 마을 가구 그림체 · 실제 캐릭터 키 118 기준 크기). 그림은 게임 크기의 2배로 저장한다 */
export const furnitureSrc = (id: string) => `/space/furniture/${id}.webp`;
/** 같은 가구를 가질 수 있는 수 */
export const FURNITURE_QTY_MAX = 20;

/** 방 바닥 · 벽지(2026-12-18 사용자 「바닥이나 벽지도 변경 가능하면 좋겠어, 지금 바닥이 너무 정신사나워서 가구가 티가 안남」).
 *  0은 그 집 종류의 원래 무늬, 1은 기본(잔잔한 마루 · 크림 벽)이고 둘 다 값이 없다. 2부터는 사서 계정에 남는다(가구와 같다) */
export interface RoomSkin { id: number; name: string; price: number }
export const ROOM_FLOORS: RoomSkin[] = [
  { id: 1, name: '밝은 나무 마루', price: 0 }, { id: 2, name: '크림 타일', price: 300 }, { id: 3, name: '헤링본 마루', price: 400 },
  { id: 4, name: '세이지 카펫', price: 400 }, { id: 5, name: '돌 바닥', price: 500 }, { id: 6, name: '분홍 카펫', price: 400 },
  // 세트와 짝인 바닥(2026-12-19 사용자 「바닥이랑 벽지도 이쁜거 더 마니 만들구」): 7~14가 세트 순서와 같다
  { id: 7, name: '하얀 나무 마루', price: 300 }, { id: 8, name: '분홍 체크 타일', price: 400 }, { id: 9, name: '성 돌바닥', price: 500 }, { id: 10, name: '꽃 이끼 바닥', price: 400 },
  { id: 11, name: '모래빛 갑판', price: 400 }, { id: 12, name: '별밤 바닥', price: 500 }, { id: 13, name: '초콜릿 쪽마루', price: 400 }, { id: 14, name: '다다미', price: 400 },
  { id: 15, name: '대리석 궁전 바닥', price: 700 },
  { id: 0, name: '이 집의 옛 무늬', price: 0 },
];
export const ROOM_WALLS: RoomSkin[] = [
  { id: 1, name: '크림 벽', price: 0 }, { id: 2, name: '민트 줄무늬', price: 300 }, { id: 3, name: '하늘 물방울', price: 300 },
  { id: 4, name: '나무 징두리', price: 400 }, { id: 5, name: '살구 꽃무늬', price: 400 }, { id: 6, name: '연보라 벽', price: 300 },
  { id: 7, name: '흰 판자 · 세이지 벽', price: 400 }, { id: 8, name: '하트 분홍 벽', price: 300 }, { id: 9, name: '성 돌벽', price: 500 }, { id: 10, name: '덩굴잎 벽', price: 400 },
  { id: 11, name: '하늘 줄무늬 벽', price: 300 }, { id: 12, name: '별밤 벽', price: 500 }, { id: 13, name: '민트 · 나무 징두리', price: 400 }, { id: 14, name: '장지문 벽', price: 500 },
  { id: 15, name: '궁전 금테 벽', price: 700 },
  { id: 0, name: '이 집의 옛 벽', price: 0 },
];
/** 바닥 · 벽지의 보유 번호(가구와 같은 표에 적는다): rf2 · rw5 */
export const skinItem = (kind: 'floor' | 'wall', id: number) => `${kind === 'floor' ? 'rf' : 'rw'}${id}`;
export const skinSrc = (kind: 'floor' | 'wall', id: number) => `/space/furniture/${kind}-${id}.webp`;

/** 친구 자리(2026-12-18 사용자 「펫이 없는데 사료통은왜있어?」 → 「놓으면 내 펫이 와 있게」): 놓고 내 드래곤 · 신수를 고르면 그 자리에 와 있다.
 *  dy: 가구 바닥선에서 친구 발까지(위로 −), w: 친구 폭(마당처럼 실제 크기와 상관없이 잘 보이게) */
/** 상판이 있는 가구: 그림 위쪽에서 상판이 차지하는 높이 비율 [위, 아래]. 작은 물건을 끌어다 놓으면 이 띠 위에 올라간다
 *  (2026-12-18 사용자 「이런건 책상위에 컴터가 올라가게 해야지」, 확인판으로 맞춤) */
export const TABLE_TOPS: Record<string, [number, number]> = {
  'desk-wood': [0.08, 0.3], 'desk-corner': [0.08, 0.42], 'desk-standing': [0.04, 0.15], 'table-round': [0.1, 0.42], 'table-long': [0.06, 0.3],
  'kitchen-counter': [0.3, 0.44], kotatsu: [0.06, 0.3], drawer: [0.02, 0.12], 'bookshelf-s': [0.2, 0.32], 'shoe-rack': [0.02, 0.12],
  // 세트 책상 · 탁자 · 서랍장 · 협탁(확인판으로 맞춤)
  ...Object.fromEntries(['sw', 'sp', 'sc', 'sf', 'sm', 'ss', 'sk', 'sj', 'sr'].flatMap((s) => [[`${s}-desk`, [0.04, 0.26]], [`${s}-table`, [0.06, 0.36]], [`${s}-dresser`, [0.03, 0.14]], [`${s}-nightstand`, [0.03, 0.2]], [`${s}-dtable`, [0.06, 0.3]], [`${s}-sidetable`, [0.04, 0.3]]])) as Record<string, [number, number]>,
};
/** 상판에 올릴 수 있는 작은 물건(질문지 답 「작은 물건 전부」). 바닥에도 그대로 놓을 수 있다 */
export const TABLETOP = new Set([
  'laptop', 'monitor-dual', 'desk-lamp', 'globe', 'book-stack', 'tea-set', 'coffee-machine', 'snack-bowl', 'candle', 'lantern', 'mood-lamp',
  'pot-small', 'pot-cactus', 'flower-vase', 'bonsai', 'mushroom-pot', 'record-player', 'plush-bear', 'f-crystal', 'f-spellbook', 'basket', 'chest',
  'sw-tlamp', 'sp-tlamp', 'sc-tlamp', 'sf-tlamp', 'sm-tlamp', 'ss-tlamp', 'sk-tlamp', 'sj-tlamp',
  'sw-plant2', 'sp-plant2', 'sc-plant2', 'sf-plant2', 'sm-plant2', 'ss-plant2', 'sk-plant2', 'sj-plant2', 'sw-vase', 'sp-vase', 'sc-vase', 'sf-vase', 'sm-vase', 'ss-vase', 'sk-vase', 'sj-vase',
  'sr-tlamp', 'sr-vase', 'sr-plant2',
]);
export const PET_SPOTS: Record<string, { dy: number; w: number }> = {
  // 2026-12-18 운영에서 보니 방석 위 친구(폭 70)가 너무 작아 키움(마당처럼 「실제 크기 상관없이 잘 보이게」)
  // 다시 키움(사용자 「엥 드래곤이 뭐가 저리 조그매?」): 운영 화면에서 방석은 폭 170 · dy -35일 때 캐릭터만 하고 방석 위에 앉음. 나머지는 같은 비율로 맞춤
  'pet-bed': { dy: -35, w: 170 }, 'pet-house': { dy: -12, w: 150 }, 'dragon-nest': { dy: -47, w: 230 }, 'spirit-altar': { dy: -14, w: 200 },
  // 세트 친구 방석(작은 친구) · 큰 둥지(드래곤 · 신수까지)
  'sw-petbed': { dy: -46, w: 170 }, 'sw-nest': { dy: -55, w: 300 }, 'sp-petbed': { dy: -50, w: 170 }, 'sp-nest': { dy: -68, w: 300 }, 'sc-petbed': { dy: -50, w: 170 }, 'sc-nest': { dy: -65, w: 300 }, 'sf-petbed': { dy: -54, w: 170 }, 'sf-nest': { dy: -77, w: 300 }, 'sm-petbed': { dy: -50, w: 170 }, 'sm-nest': { dy: -68, w: 300 }, 'ss-petbed': { dy: -47, w: 170 }, 'ss-nest': { dy: -56, w: 300 }, 'sk-petbed': { dy: -50, w: 170 }, 'sk-nest': { dy: -63, w: 300 }, 'sj-petbed': { dy: -46, w: 170 }, 'sj-nest': { dy: -62, w: 300 },
  'sr-petbed': { dy: -46, w: 170 }, 'sr-nest': { dy: -83, w: 300 },
};

/**
 * 앉을 · 누울 자리(2026-12-18 사용자 「침대랑 소파에 앉기·눕기 연결해줘」).
 * 자리는 가구 바닥 가운데에서 x만큼 옆, 발 줄 2px 앞이다(마을 의자처럼). 같은 가구 자리끼리는 30 넘게 떨어진다(마을 서버가 30 안이면 같은 자리로 본다).
 * lift: 앉는 판 높이(마을 의자와 같은 뜻). 그림마다 캐릭터를 겹쳐 그린 시험판으로 맞춘 값.
 */
export const SIT_SPOTS: Record<string, { x: number; lift: number }[]> = {
  'sofa-2': [{ x: -40, lift: 35 }, { x: 40, lift: 35 }], 'sofa-3': [{ x: -70, lift: 40 }, { x: 0, lift: 40 }, { x: 70, lift: 40 }],
  armchair: [{ x: 0, lift: 35 }], beanbag: [{ x: 0, lift: 40 }], 'rocking-chair': [{ x: 0, lift: 42 }], 'chair-study': [{ x: 0, lift: 48 }],
  'chair-gaming': [{ x: 0, lift: 45 }], 'dining-chair': [{ x: 0, lift: 45 }], stool: [{ x: 0, lift: 48 }], 'm-throne': [{ x: 0, lift: 38 }],
  'f-mushroom-seat': [{ x: 0, lift: 70 }],
  // 세트 소파 · 의자 · 1인 의자
  ...Object.fromEntries(['sw', 'sp', 'sc', 'sf', 'sm', 'ss', 'sk', 'sj', 'sr'].flatMap((s) => [[`${s}-sofa`, [{ x: -40, lift: 35 }, { x: 40, lift: 35 }]], [`${s}-chair`, [{ x: 0, lift: 45 }]], [`${s}-armchair`, [{ x: 0, lift: 35 }]],
    [`${s}-sofa3`, [{ x: -60, lift: 38 }, { x: 0, lift: 38 }, { x: 60, lift: 38 }]], [`${s}-dchair`, [{ x: 0, lift: 45 }]], [`${s}-stool`, [{ x: 0, lift: 45 }]],
    [`${s}-bench`, [{ x: -35, lift: 32 }, { x: 35, lift: 32 }]], [`${s}-ottoman`, [{ x: 0, lift: 35 }]]])),
};
/**
 * 누울 자리(질문지 답 「이불 덮고 얼굴만」): 얼굴만 베개 위에 보이고 몸은 이불에 덮인다.
 * head: 얼굴 가운데의 가로 비율, cover: 사람 앞에 한 번 더 그리는 이불 띠(그림 높이 비율 위 · 아래). 턱이 이불 위 끝에 걸린다.
 * 이층 침대는 위 칸(사다리 쪽 오른 자리)과 아래 칸 둘이다.
 */
export const LIE_SPOTS: Record<string, { x: number; head: number; cover: [number, number]; /** 얼굴 밑변이 이불 선보다 위로 오는 높이(없으면 LIE_CHIN) */ chin?: number;
  /** 이불 위 끝 하얀 접힌 단(그림 높이 비율 top~cover[0], 가로 x)을 up만큼 위로 한 장 더 덧대 턱 밑을 덮는다(2026-12-22 사용자 「이 하얀부분을 덧대서」) */ band?: { x: [number, number]; top: number; up: number } }[]> = {
  'bed-single': [{ x: 0, head: 0.5, cover: [0.36, 1] }],
  'bed-double': [{ x: -37, head: 0.33, cover: [0.36, 1] }, { x: 37, head: 0.66, cover: [0.36, 1] }],
  'bed-canopy': [{ x: 0, head: 0.5, cover: [0.5, 1] }],
  'bed-bunk': [{ x: 20, head: 0.5, cover: [0.22, 0.53] }, { x: -20, head: 0.43, cover: [0.69, 1] }],
  hammock: [{ x: 0, head: 0.5, cover: [0.37, 1] }],
  // 세트 침대: 이불 접힌 띠 위 끝(그림에서 찾은 윤곽선)부터 덮어 눈까지만 보인다(2026-12-19 사용자 「이불선으로 한번더 덮던가」「이불선이랑 안맞잖아」
  // → 시험판 8개를 하나씩 보여 주고 허락받음, 중세 성은 크림색 띠 위 끝 0.355로 고침)
  ...Object.fromEntries(Object.entries({ sw: 0.366, sp: 0.397, sc: 0.355, sf: 0.451, sm: 0.374, ss: 0.363, sk: 0.372, sj: 0.363 })
    .map(([s, top]) => [`${s}-bed`, [{ x: 0, head: 0.5, cover: [top, 1] as [number, number] }]])),
  // 프린세스: 다른 세트 침대 각도로 다시 그리고 레이스를 높은 왕관에서 퍼지게(2026-12-21 사용자 「베개랑 얼굴이 따로놀아」「침대 각도때문에」「레이스가 너무 약한데」「더 위쪽에서 퍼지지않나」 → 시험판 C)
  // 얼굴을 베개 위로 올리고 하얀 접힌 단을 10 위로 덧대 턱에 바로 붙였다(2026-12-22 「이불덮으려면 더 위로」「하얀부분을 덧대서」「사이에 여백은 왜」 → 시험판 A)
  'sr-bed': [{ x: 0, head: 0.5, cover: [0.515, 1], chin: 20, band: { x: [0.255, 0.755], top: 0.515, up: 10 } }],
};
/** 이불 띠(cover[0])는 이불 접힌 선 위 끝에서 시작하고, 잘린 얼굴 그림 밑변이 그보다 이만큼 위에 온다(얼굴이 0.75배일 때).
 *  눈까지만 보이고 입 · 턱은 이불 선 아래로 덮인다(2026-12-18 사용자 「이불선이 잇는곳에서 얼굴이 덮여야할거같은데」) */
export const LIE_CHIN = 14;
