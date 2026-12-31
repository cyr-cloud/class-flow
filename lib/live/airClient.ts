// 강의 방송(CLS-144)의 브라우저 쪽. 강사 화면과 전체화면이 같은 방송을 보고 끌 수 있게, 수업마다 하나만 둔다.
import { CallClient, type CallPerson, type ShareFrom } from "@/lib/space/callClient";
import { AIR_HOST, type LiveAir } from "./air";
import { liveClient } from "./client";

type AirButton = "mic" | "cam" | "screen";
export interface AirNow { /** 강사: 켠 것, 학생: 듣는 중 */ on: boolean; busy: boolean; error: string; mine: Partial<Record<AirButton | "sound", MediaStream>>; got: Partial<Record<AirButton | "sound", MediaStream>>; muted: boolean }
const EMPTY: AirNow = { on: false, busy: false, error: "", mine: {}, got: {}, muted: false };
const NAME: Record<AirButton, string> = { mic: "마이크", cam: "카메라", screen: "화면" };
const same = (a?: LiveAir | null, b?: LiveAir | null) => (a ?? null) === (b ?? null) || (!!a && !!b && a.push === b.push && a.mic === b.mic && a.cam === b.cam && a.screen === b.screen && a.sound === b.sound);
const why = (kind: AirButton, e: unknown) => {
  const n = e instanceof DOMException ? e.name : "";
  if (n === "NotAllowedError") return kind === "screen" ? "" : `${NAME[kind]}를 쓸 수 있게 허락해 주세요. 주소창 왼쪽의 설정에서 바꿀 수 있어요.`;
  if (n === "NotFoundError") return `${NAME[kind]}를 찾지 못했어요. 연결돼 있는지 확인해 주세요.`;
  if (n === "NotReadableError") return `다른 프로그램이 ${NAME[kind]}를 쓰고 있어요. 줌이나 구글미트를 끄고 다시 눌러 주세요.`;
  return e instanceof Error && !n ? e.message : `${NAME[kind]}를 켜지 못했어요.`;
};

class AirStore {
  now: AirNow = EMPTY;
  private call: CallClient | null = null; private told: LiveAir | null = null; private seen = false; private listeners = new Set<() => void>(); private off?: () => void;
  constructor(private id: string, private role: "teacher" | "student") {}
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  snapshot = () => this.now;
  private set(p: Partial<AirNow>) { this.now = { ...this.now, ...p }; this.listeners.forEach((f) => f()); }
  private air = () => liveClient(this.id).snapshot().session.air ?? null;
  private list = (): CallPerson[] => { const a = this.air(); return a ? [{ pid: AIR_HOST, session: a.push, mic: a.mic, cam: a.cam, screen: a.screen, sound: a.sound }] : []; };
  private open() {
    if (this.call) return this.call;
    const teacher = this.role === "teacher";
    const c: CallClient = new CallClient(teacher ? AIR_HOST : "viewer", {
      url: `/api/live/${encodeURIComponent(this.id)}/air`, role: this.role, big: true,
      headers: () => (teacher ? liveClient(this.id).teacherHeaders() as Record<string, string> : {}),
      ticket: async () => ({ token: "", list: [] }),
      set: async (m) => {
        if (!teacher) return;
        const any = m.mic || m.cam || m.screen || m.sound;
        this.told = any ? { push: c.pushId, mic: m.mic, cam: m.cam, screen: m.screen, sound: m.sound ?? 0 } : null; this.seen = false;
        await liveClient(this.id).send({ action: "patch", partial: { air: this.told } });
      },
      leave: () => {},
      change: () => { if (this.call === c) this.set({ mine: { ...c.mine }, got: { ...c.media.get(AIR_HOST) }, on: teacher ? Object.keys(c.mine).length > 0 : true }); },
      dropped: (error) => { if (this.call === c) this.quit(error); },
    });
    this.call = c;
    this.off = liveClient(this.id).subscribe(() => this.follow());
    if (teacher) window.addEventListener("pagehide", this.bye);
    return c;
  }
  /** 수업 상태가 바뀔 때마다: 학생은 맞춰 받고, 강사는 다른 창에서 껐는지 본다 */
  private follow() {
    const a = this.air();
    if (this.role === "student") { if (a) this.call?.sync(this.list()); else this.quit(); return; }
    if (!this.told) return;
    if (same(a, this.told)) this.seen = true;
    else if (this.seen && a?.push !== this.told.push) this.quit("다른 창에서 방송을 껐어요.");
  }
  // 창을 닫으면 학생 화면에 방송이 남지 않게 꺼진 것을 알린다
  private bye = () => { if (this.told) void fetch(`/api/live/${encodeURIComponent(this.id)}`, { method: "POST", keepalive: true, headers: { "content-type": "application/json", ...liveClient(this.id).teacherHeaders() as Record<string, string> }, body: JSON.stringify({ action: "patch", partial: { air: null } }) }).catch(() => {}); };
  private quit(error = "") {
    const c = this.call, told = this.told; this.call = null; this.told = null; this.off?.(); this.off = undefined; window.removeEventListener("pagehide", this.bye);
    c?.leave(); this.set({ ...EMPTY, error });
    if (this.role === "teacher" && told && this.air()?.push === told.push) void liveClient(this.id).send({ action: "patch", partial: { air: null } }).catch(() => {});
  }
  /** 강사: 하나를 껐다 켠다 */
  async flip(kind: AirButton, from?: ShareFrom) {
    if (this.now.busy) return;
    this.set({ busy: true, error: "" });
    try {
      if (!navigator.mediaDevices) throw Error("이 브라우저에서는 방송할 수 없어요. 크롬으로 열어 주세요.");
      if (kind === "screen" && !navigator.mediaDevices.getDisplayMedia) throw Error("이 기기에서는 화면을 공유할 수 없어요. 컴퓨터에서 해 주세요.");
      const c = this.open(); await (c.on[kind] ? c.stop(kind) : c.start(kind, from));
    } catch (e) { this.set({ error: why(kind, e) }); } finally { this.set({ busy: false }); }
  }
  end = () => this.quit();
  /** 새로고침하거나 다른 창에서 켠 방송 끄기 */
  clear = () => { if (this.role === "teacher") void liveClient(this.id).send({ action: "patch", partial: { air: null } }).catch(() => this.set({ error: "끄지 못했어요. 다시 눌러 주세요." })); };
  listen = () => { if (this.role === "student" && this.air()) { this.set({ on: true, error: "" }); this.open().sync(this.list()); } };
  mute = () => this.set({ muted: !this.now.muted });
}
const stores = new Map<string, AirStore>();
export function airStore(id: string, role: "teacher" | "student") {
  const key = `${role}:${id}`; let s = stores.get(key);
  if (!s) { s = new AirStore(id, role); stores.set(key, s); }
  return s;
}
export const airOff = () => EMPTY;
