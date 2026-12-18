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

export type FurnitureCat = "rest" | "study" | "storage" | "kitchen" | "light" | "plant" | "wall" | "rug" | "hobby" | "pet" | "theme";
/** floor: 바닥에 놓고 막힌다 · rug: 바닥에 깔고 밟는다 · wall: 뒷벽에 건다 */
export type FurniturePlace = "floor" | "rug" | "wall";
export type Furniture = { id: string; name: string; cat: FurnitureCat; place: FurniturePlace; w: number; h: number; price: number };

export const FURNITURE_CATS: Record<FurnitureCat, string> = {
  rest: "쉬는 곳", study: "공부", storage: "수납", kitchen: "주방 · 식탁", light: "조명", plant: "식물",
  wall: "벽 장식", rug: "깔개", hobby: "취미 · 놀이", pet: "친구 자리", theme: "테마",
};

type Row = [id: string, name: string, place: FurniturePlace, w: number, h: number, price: number];
const rows: Record<FurnitureCat, Row[]> = {
  rest: [
    ["bed-single", "나무 침대", "floor", 150, 230, 900], ["bed-double", "넓은 침대", "floor", 240, 240, 1800], ["bed-canopy", "커튼 침대", "floor", 250, 260, 3000],
    ["bed-bunk", "이층 침대", "floor", 160, 240, 2200], ["hammock", "해먹", "floor", 230, 110, 1200], ["sofa-2", "2인 소파", "floor", 220, 110, 1000],
    ["sofa-3", "긴 소파", "floor", 320, 120, 1600], ["armchair", "안락의자", "floor", 120, 120, 700], ["beanbag", "빈백", "floor", 120, 110, 500],
    ["rocking-chair", "흔들의자", "floor", 110, 130, 800], ["floor-cushion", "방석", "rug", 90, 70, 150], ["kotatsu", "이불 탁자", "floor", 200, 160, 1400],
  ],
  study: [
    ["desk-wood", "나무 책상", "floor", 200, 110, 800], ["desk-corner", "ㄱ자 책상", "floor", 260, 200, 1500], ["desk-standing", "서서 쓰는 책상", "floor", 180, 100, 1100],
    ["chair-study", "공부 의자", "floor", 80, 90, 300], ["chair-gaming", "게이밍 의자", "floor", 90, 100, 900], ["laptop", "노트북", "floor", 70, 50, 600],
    ["monitor-dual", "모니터 두 대", "floor", 160, 70, 1300], ["desk-lamp", "책상 스탠드", "floor", 50, 60, 250], ["whiteboard", "화이트보드", "wall", 220, 150, 700],
    ["corkboard", "메모판", "wall", 160, 120, 350], ["globe", "지구본", "floor", 70, 90, 400], ["book-stack", "쌓아 둔 책", "floor", 70, 60, 120],
  ],
  storage: [
    ["bookshelf-s", "작은 책장", "floor", 120, 90, 500], ["bookshelf-l", "큰 책장", "floor", 220, 100, 1200], ["bookshelf-ladder", "사다리 책장", "floor", 260, 110, 2000],
    ["wardrobe", "옷장", "floor", 180, 100, 1000], ["drawer", "서랍장", "floor", 140, 90, 600], ["chest", "보물 상자", "floor", 110, 90, 800],
    ["display-case", "진열장", "floor", 180, 90, 1500], ["shoe-rack", "신발장", "floor", 130, 70, 300], ["coat-rack", "옷걸이", "floor", 60, 70, 200],
    ["basket", "바구니", "floor", 70, 60, 100],
  ],
  kitchen: [
    ["table-round", "둥근 식탁", "floor", 160, 150, 700], ["table-long", "긴 식탁", "floor", 300, 150, 1400], ["dining-chair", "식탁 의자", "floor", 70, 80, 200],
    ["stool", "스툴", "floor", 60, 60, 120], ["kitchen-counter", "조리대", "floor", 240, 100, 1100], ["fridge", "냉장고", "floor", 110, 100, 1200],
    ["oven", "화덕 오븐", "floor", 130, 110, 1000], ["tea-set", "찻잔 세트", "floor", 70, 50, 250], ["coffee-machine", "커피 머신", "floor", 70, 60, 600],
    ["snack-bowl", "간식 그릇", "floor", 60, 45, 100],
  ],
  light: [
    ["floor-lamp", "키 큰 스탠드", "floor", 60, 70, 350], ["candle", "촛대", "floor", 45, 50, 120], ["lantern", "랜턴", "floor", 55, 60, 200],
    ["chandelier", "샹들리에", "wall", 200, 140, 2000], ["string-lights", "줄 전구", "wall", 300, 70, 400], ["neon-sign", "네온 사인", "wall", 180, 90, 900],
    ["mood-lamp", "달 무드등", "floor", 60, 60, 450], ["fireplace", "벽난로", "wall", 240, 200, 2500],
  ],
  plant: [
    ["pot-small", "작은 화분", "floor", 50, 55, 100], ["pot-monstera", "몬스테라", "floor", 90, 100, 350], ["pot-cactus", "선인장", "floor", 55, 70, 150],
    ["pot-tree", "실내 나무", "floor", 110, 120, 700], ["flower-vase", "꽃병", "floor", 50, 60, 150], ["hanging-plant", "걸이 화분", "wall", 80, 120, 250],
    ["bonsai", "분재", "floor", 80, 70, 500], ["herb-box", "허브 상자", "floor", 130, 60, 300], ["mushroom-pot", "버섯 화분", "floor", 70, 70, 300],
    ["flower-bed", "실내 꽃밭", "floor", 200, 90, 800],
  ],
  wall: [
    ["frame-small", "작은 액자", "wall", 80, 90, 150], ["frame-large", "큰 액자", "wall", 180, 140, 500], ["frame-set", "액자 세 개", "wall", 240, 120, 600],
    ["clock", "벽시계", "wall", 80, 80, 300], ["cuckoo-clock", "뻐꾸기시계", "wall", 90, 130, 700], ["mirror", "거울", "wall", 100, 160, 400],
    ["window", "창문", "wall", 160, 160, 600], ["window-curtain", "커튼 창문", "wall", 220, 180, 900], ["map-poster", "세계 지도", "wall", 220, 140, 400],
    ["calendar", "달력", "wall", 80, 100, 100], ["shelf-wall", "벽 선반", "wall", 180, 60, 300], ["trophy-shelf", "트로피 선반", "wall", 200, 90, 1200],
  ],
  rug: [
    ["rug-round", "둥근 러그", "rug", 220, 160, 400], ["rug-long", "긴 러그", "rug", 360, 140, 600], ["rug-check", "체크 러그", "rug", 260, 190, 500],
    ["rug-fur", "털 러그", "rug", 240, 170, 900], ["rug-star", "별 러그", "rug", 200, 200, 700], ["rug-leaf", "잎사귀 러그", "rug", 230, 170, 700],
    ["carpet-red", "붉은 융단", "rug", 420, 220, 1500], ["tatami", "돗자리", "rug", 260, 180, 350],
  ],
  hobby: [
    ["piano", "피아노", "floor", 220, 130, 2800], ["guitar", "기타", "floor", 60, 70, 600], ["drum", "드럼", "floor", 180, 150, 1800],
    ["record-player", "턴테이블", "floor", 100, 70, 900], ["game-console", "게임기와 TV", "floor", 200, 90, 1600], ["arcade", "오락기", "floor", 100, 100, 2000],
    ["easel", "이젤", "floor", 90, 90, 500], ["telescope", "망원경", "floor", 90, 100, 1200], ["chess-table", "체스 탁자", "floor", 130, 130, 800],
    ["aquarium", "어항", "floor", 180, 90, 1500], ["train-set", "기차 장난감", "rug", 240, 180, 1000], ["plush-bear", "곰 인형", "floor", 80, 80, 400],
  ],
  pet: [
    ["pet-bed", "친구 방석", "rug", 130, 100, 400], ["pet-house", "친구 집", "floor", 150, 130, 900], ["pet-bowl", "밥그릇", "floor", 60, 40, 100],
    ["pet-tower", "놀이 타워", "floor", 120, 110, 800], ["dragon-nest", "드래곤 둥지", "rug", 220, 180, 2000], ["spirit-altar", "신수 제단", "floor", 200, 150, 3000],
  ],
  theme: [
    ["m-armor", "기사 갑옷", "floor", 90, 90, 1500], ["m-throne", "왕좌", "floor", 150, 140, 3000], ["m-banner", "왕국 깃발", "wall", 90, 180, 500],
    ["m-barrel", "나무 통", "floor", 80, 80, 200], ["f-crystal", "빛나는 수정", "floor", 80, 90, 1200], ["f-cauldron", "마법 솥", "floor", 120, 110, 1400],
    ["f-spellbook", "마법 책 받침", "floor", 90, 90, 1000], ["f-mushroom-seat", "버섯 의자", "floor", 90, 80, 400], ["o-watercooler", "정수기", "floor", 70, 70, 500],
    ["o-server", "서버 랙", "floor", 100, 90, 1800],
  ],
};

export const FURNITURE: Furniture[] = (Object.keys(rows) as FurnitureCat[]).flatMap((cat) =>
  rows[cat].map(([id, name, place, w, h, price]) => ({ id, name, cat, place, w, h, price })));
const BY_ID = new Map(FURNITURE.map((f) => [f.id, f]));
export const furnitureOf = (id: string): Furniture | undefined => BY_ID.get(id);

/** 집 등급마다 놓을 수 있는 가구 수 (2026-12-18 질문지 답 「등급별 제한」). 보유 수에는 제한이 없다. */
export const FURNITURE_MAX: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 10, 2: 18, 3: 28, 4: 40, 5: 60 };
