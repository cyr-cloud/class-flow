// 발자국이 바뀌었다고 상단 바에 알린다(퀴즈·대결·선물·출석·꼬마 AI 뒤). 상단 바가 다시 읽는다
export const FOOTPRINTS_CHANGED = "classflow:footprints";
export function footprintsChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(FOOTPRINTS_CHANGED));
}
