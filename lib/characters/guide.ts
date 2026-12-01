// 내 캐릭터 첫 안내 (ONB-01). 지금 화면에 있는 것만 차례로 알려 준다.

export interface GuideStep { key: "egg" | "scene" | "how" | "locked" | "tabs" | "closet" | "village"; title: string; text: string; /** 직접 해 보면 넘어가는 단계 */ act?: boolean }

const STEPS: Record<GuideStep["key"], GuideStep> = {
  egg: { key: "egg", title: "알을 눌러 보세요", text: "첫 캐릭터가 기다리고 있어요.", act: true },
  scene: { key: "scene", title: "캐릭터를 눌러 보세요", text: "누르면 이 친구의 이야기가 열려요. 누른 채 끌면 집어 들 수도 있어요.", act: true },
  how: { key: "how", title: "여기가 얻는 방법이에요", text: "캐릭터마다 미션이 있어요. 미션을 완료하면 그 캐릭터를 얻을 수 있어요." },
  locked: { key: "locked", title: "아직 못 만난 친구들이에요", text: "그림자를 누르면 어떤 미션을 완료해야 하는지 볼 수 있어요. 하나씩 만나 보세요." },
  tabs: { key: "tabs", title: "컬렉션마다 사는 곳이 달라요", text: "다른 컬렉션 친구를 만나면 여기에 새 장소가 열려요." },
  closet: { key: "closet", title: "옷장이에요", text: "모은 옷으로 갈아입힐 수 있어요." },
  village: { key: "village", title: "이제 같이 공부하러 가요", text: "대표 캐릭터로 마을에 들어가 다른 친구들을 만나요." },
};

/** 이 화면에서 보여 줄 순서. 알을 아직 안 열었으면 알부터, 못 모은 캐릭터가 없으면 그 단계는 뺀다 */
export function guideSteps(has: { egg: boolean; people: boolean; locked: boolean; tabs: boolean; closet: boolean }): GuideStep[] {
  if (has.egg) return [STEPS.egg];
  return (["scene", "how", "locked", "tabs", "closet", "village"] as const)
    .filter((k) => (k === "scene" || k === "how" ? has.people : k === "village" || has[k]))
    .map((k) => STEPS[k]);
}

const KEY = "classflow:guide:characters";
const listeners = new Set<() => void>();
/** 이 브라우저에서 끝냈는지. 저장소를 못 쓰면 그 화면에서만 기억한다 */
let memory = "";
export const guideStore = {
  subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; },
  read() { try { return localStorage.getItem(KEY) ?? memory; } catch { return memory; } },
  /** 서버에서는 안 보이게 */
  server: () => "done",
  write(v: "" | "done") {
    memory = v;
    try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch { /* 기억만 못 할 뿐이다 */ }
    listeners.forEach((f) => f());
  },
};

/** 이름 뒤에 붙는 로/으로 */
export function withRo(name: string): string {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  const last = code >= 0 && code < 11172 ? code % 28 : 0;
  return `${name}${last === 0 || last === 8 ? "로" : "으로"}`;
}
