/** 팀 통화에서 고른 장치와 소리 크기(GAME-357). 이 기기에만 저장한다 */
export interface CallGear { mic: string; cam: string; out: string; /** 내 마이크 크기(1 = 그대로) */ gain: number; /** 듣는 크기 */ vol: number; useMic: boolean; useCam: boolean }
export const CALL_GEAR = { key: "classflow-call", maxGain: 2 };
const num = (v: unknown, max: number) => (typeof v === "number" && v >= 0 && v <= max ? v : 1), str = (v: unknown) => (typeof v === "string" ? v : "");
/** 처음에는 마이크와 카메라를 모두 끈다(교실에서 소리가 울리지 않게) */
export const gearOf = (v: unknown): CallGear => { const g = (v && typeof v === "object" ? v : {}) as Record<string, unknown>; return { mic: str(g.mic), cam: str(g.cam), out: str(g.out), gain: num(g.gain, CALL_GEAR.maxGain), vol: num(g.vol, 1), useMic: g.useMic === true, useCam: g.useCam === true }; };
export const readGear = (): CallGear => { try { return gearOf(JSON.parse(localStorage.getItem(CALL_GEAR.key) ?? "{}")); } catch { return gearOf(null); } };
export const saveGear = (g: CallGear) => { try { localStorage.setItem(CALL_GEAR.key, JSON.stringify(g)); } catch { /* 저장하지 못해도 이번 통화에는 쓴다 */ } };
