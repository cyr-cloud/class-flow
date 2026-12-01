// 내 대표 캐릭터 그림. 헤더 프로필과 수업 화면의 걷는 캐릭터가 한 번 받은 것을 같이 쓴다.
// 캐릭터는 공개 전이라 관리자만 받아 온다(부르는 쪽이 확인한다).

export interface MyCharacter { name: string; stand: string; walk: string; held: string }

/** 닉네임·대표·의상이 바뀌면 보낸다. 헤더가 다시 읽는다 */
export const PROFILE_CHANGED = "classflow:profile-changed";
export const tellProfileChanged = () => window.dispatchEvent(new Event(PROFILE_CHANGED));

let now: MyCharacter | null = null;
let egg = false;
let asked: Promise<void> | null = null;
const listeners = new Set<() => void>();
const set = (v: MyCharacter | null) => { now = v; listeners.forEach((f) => f()); };

export const myCharacter = {
  subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; },
  read: () => now,
  server: (): MyCharacter | null => null,
  /** 첫 알을 아직 열지 않았다. 모르면 false */
  egg: () => egg,
  eggServer: () => false,
  /** 여러 곳에서 불러도 한 번만 받는다. 실패하면 다음에 다시 받는다 */
  load(again = false) {
    if (asked && !again) return asked;
    const mine = fetch("/api/space/me", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })
      .then((r) => { if (!r.ok) throw Error(); return r.json(); })
      .then((d) => { if (asked === mine) { egg = d?.egg === true; set(d?.me ?? null); } })
      .catch(() => { if (asked === mine) asked = null; });
    asked = mine;
    return mine;
  },
  /** 로그아웃했거나 그림이 깨졌을 때 */
  clear() { asked = null; const had = egg || now; egg = false; if (had) set(null); },
};
