// 오피스 점심 룰렛(GAME-73, 2026-12-03 사용자 「보드 대신 룰렛으로 바꾸고 오늘 점심 메뉴 랜덤 추첨기로」 「메뉴 다양하게 넣어놓고 추천해줘」).
// 서버(chat-server/space.mjs)는 번호만 뽑는다(LUNCH_COUNT). 개수가 같은지는 시험으로 맞춘다 — 메뉴를 더하면 서버 값도 같이 올린다.

export interface Lunch { name: string; kind: string; icon: string; why: string }

export const LUNCH: Lunch[] = [
  // 한식
  { name: "김치찌개", kind: "한식", icon: "🍲", why: "칼칼한 국물에 밥 한 공기, 실패 없는 선택" },
  { name: "된장찌개", kind: "한식", icon: "🍲", why: "속 편하게 든든한 집밥 느낌" },
  { name: "제육볶음", kind: "한식", icon: "🍖", why: "매콤달콤하게 오후 기운 충전" },
  { name: "비빔밥", kind: "한식", icon: "🥗", why: "채소 듬뿍, 가볍지만 배부르게" },
  { name: "순두부찌개", kind: "한식", icon: "🍲", why: "몽글몽글 부드럽고 따뜻하게" },
  { name: "국밥", kind: "한식", icon: "🍲", why: "뜨끈한 국물로 든든하게 한 그릇" },
  { name: "냉면", kind: "한식", icon: "🍜", why: "시원하게 입맛 살리고 싶을 때" },
  { name: "칼국수", kind: "한식", icon: "🍜", why: "후루룩 넘어가는 따끈한 면" },
  { name: "불고기 백반", kind: "한식", icon: "🍱", why: "달짝지근한 고기에 반찬 여러 가지" },
  { name: "닭갈비", kind: "한식", icon: "🍗", why: "여럿이 같이 먹기 좋은 메뉴" },
  { name: "보쌈 정식", kind: "한식", icon: "🥬", why: "담백한 고기를 쌈으로 푸짐하게" },
  { name: "감자탕", kind: "한식", icon: "🍲", why: "뼈해장국으로 든든하게, 팀 점심에도" },
  // 분식
  { name: "떡볶이", kind: "분식", icon: "🌶️", why: "가볍게 먹고 수다 떨기 좋은 날" },
  { name: "김밥", kind: "분식", icon: "🍙", why: "빨리 먹고 쉬는 시간 챙기기" },
  { name: "라면과 김밥", kind: "분식", icon: "🍜", why: "부담 없이 빠르게 한 끼" },
  // 중식
  { name: "짜장면", kind: "중식", icon: "🍜", why: "언제 먹어도 반가운 짜장면" },
  { name: "짬뽕", kind: "중식", icon: "🌶️", why: "얼큰한 국물로 잠 깨우기" },
  { name: "탕수육 세트", kind: "중식", icon: "🍤", why: "팀이 같이 나눠 먹는 즐거움" },
  { name: "마라탕", kind: "중식", icon: "🌶️", why: "먹고 싶은 재료만 골라 담기" },
  { name: "볶음밥", kind: "중식", icon: "🍳", why: "불맛 나는 한 그릇으로 깔끔하게" },
  // 일식
  { name: "초밥", kind: "일식", icon: "🍣", why: "조금 특별한 점심이 필요할 때" },
  { name: "돈까스", kind: "일식", icon: "🍛", why: "바삭하게 기분 전환" },
  { name: "라멘", kind: "일식", icon: "🍜", why: "진한 국물 한 그릇으로 든든하게" },
  { name: "우동", kind: "일식", icon: "🍜", why: "쫄깃한 면에 따뜻한 국물" },
  { name: "규동", kind: "일식", icon: "🍚", why: "빠르고 든든한 덮밥" },
  { name: "회덮밥", kind: "일식", icon: "🐟", why: "산뜻하게 먹고 싶은 날" },
  // 양식
  { name: "햄버거", kind: "양식", icon: "🍔", why: "빨리 먹고 산책까지 하는 날" },
  { name: "파스타", kind: "양식", icon: "🍝", why: "분위기 내고 싶은 점심" },
  { name: "피자", kind: "양식", icon: "🍕", why: "여럿이 나눠 먹기 좋아요" },
  { name: "샐러드", kind: "양식", icon: "🥗", why: "가볍게 먹고 오후를 산뜻하게" },
  { name: "샌드위치", kind: "양식", icon: "🥪", why: "들고 다니며 가볍게" },
  { name: "오므라이스", kind: "양식", icon: "🍳", why: "포근하고 부드러운 한 접시" },
  // 아시안
  { name: "쌀국수", kind: "아시안", icon: "🍜", why: "따뜻하고 개운한 국물" },
  { name: "카레", kind: "아시안", icon: "🍛", why: "향긋하게 든든한 한 접시" },
  { name: "팟타이", kind: "아시안", icon: "🍜", why: "새콤달콤 색다르게" },
  { name: "분짜", kind: "아시안", icon: "🥢", why: "새콤한 소스에 상큼하게" },
  { name: "포케", kind: "아시안", icon: "🥗", why: "건강하게 골라 먹는 한 그릇" },
];

/** 근처 밥집 찾기: 사용자가 직접 적은 동네 + 메뉴로 지도 검색을 연다(위치는 서버로 보내지 않는다) */
export const mapSearch = (area: string, menu: string, site: "naver" | "kakao" = "naver") => {
  const q = encodeURIComponent(`${area.trim()} ${menu}`.trim());
  return site === "kakao" ? `https://map.kakao.com/?q=${q}` : `https://map.naver.com/p/search/${q}`;
};
