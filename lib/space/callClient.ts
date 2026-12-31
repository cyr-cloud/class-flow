// 팀 통화(GAME-357): 브라우저가 Cloudflare 중계에 붙어 내 것을 한 번 보내고, 같은 구역 사람 것을 받는다.
// 끄면 장치도 끈다(카메라 불도 꺼진다). 다시 켜면 번호(n)를 올려 새로 보낸다. 녹음과 녹화는 하지 않는다.
import type { CallKind } from "./callToken";

export interface CallPerson { pid: string; session: string; mic: number; cam: number; screen: number }
export type CallOn = Record<CallKind, number>;
export type CallMedia = Map<string, Partial<Record<CallKind, MediaStream>>>;
interface Wire {
  ticket: () => Promise<{ token: string; list: CallPerson[] }>;
  set: (m: { push: string; pull: string } & CallOn) => Promise<void>;
  leave: () => void;
  /** 받은 것이나 내 것이 바뀜 */
  change: () => void;
  /** 끊김(글은 그대로 보여 준다) */
  dropped: (text: string) => void;
}
class Closed extends Error {}
const KINDS: CallKind[] = ["mic", "cam", "screen"];
const ICE: RTCConfiguration = { iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }], bundlePolicy: "max-bundle" };
/** 받는 양을 줄이려고 카메라는 작게, 화면 공유는 글씨가 보이게 */
const RATE: Record<CallKind, number> = { mic: 40_000, cam: 250_000, screen: 1_500_000 };

/** 켜야 할 것과 지금 받는 것을 비교한다. 열쇠는 `사람.종류.번호` */
export function callDiff(list: CallPerson[], me: string, have: Iterable<string>): { add: { key: string; session: string; pid: string; kind: CallKind; n: number }[]; drop: string[] } {
  const want = new Map<string, { session: string; pid: string; kind: CallKind; n: number }>(list.filter((p) => p.pid !== me).flatMap((p) => KINDS.filter((k) => p[k] > 0).map((k) => [`${p.pid}.${k}.${p[k]}`, { session: p.session, pid: p.pid, kind: k, n: p[k] }] as const)));
  const now = new Set(have);
  return { add: [...want].filter(([key]) => !now.has(key)).map(([key, w]) => ({ key, ...w })), drop: [...now].filter((key) => !want.has(key)) };
}

export class CallClient {
  on: CallOn = { mic: 0, cam: 0, screen: 0 };
  mine: Partial<Record<CallKind, MediaStream>> = {};
  media: CallMedia = new Map();
  private n = 0; private dead = false; private names = { push: "", pull: "" };
  private push?: RTCPeerConnection; private pull?: RTCPeerConnection;
  private sent: Partial<Record<CallKind, RTCRtpTransceiver>> = {};
  private got = new Map<string, string>(); private list: CallPerson[] = [];
  private lineA: Promise<unknown> = Promise.resolve(); private lineB: Promise<unknown> = Promise.resolve();
  private token = ""; private tokenAt = 0; private retry?: ReturnType<typeof setTimeout>;
  private me: string; private w: Wire;
  constructor(me: string, w: Wire) {
    this.me = me; this.w = w;
  }
  /** 연결은 처음 켜거나 받을 때 만든다. 빈 연결은 중계가 곧 닫아 버린다 */
  private async line(way: "push" | "pull") {
    const old = this[way]; if (old) return old;
    const { session } = await this.api({ do: "new" }) as { session: string };
    if (this.dead) throw Error("통화에서 나왔어요.");
    const pc = new RTCPeerConnection(ICE); this[way] = pc; this.names[way] = session;
    pc.addEventListener("connectionstatechange", () => { if (pc.connectionState === "failed" && this[way] === pc && !this.dead) { this.leave(); this.w.dropped("통화가 끊겼어요. 다시 들어와 주세요."); } });
    return pc;
  }
  private drop(way: "push" | "pull") { this[way]?.close(); this[way] = undefined; this.names[way] = ""; }
  private async api(body: Record<string, unknown>) {
    if (Date.now() - this.tokenAt > 80_000) { this.token = (await this.w.ticket()).token; this.tokenAt = Date.now(); }
    const r = await fetch("/api/space/call", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: this.token, ...body }) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 410) throw new Closed();
    if (!r.ok) throw Error(j.message ?? "통화를 잇지 못했어요.");
    return j;
  }
  // 같은 연결을 동시에 바꾸면 중계가 거절해서 줄을 세운다
  private seq<T>(line: "lineA" | "lineB", job: () => Promise<T>): Promise<T> { const p = this[line].then(job, job); this[line] = p.catch(() => {}); return p; }
  async join() {
    const t = await this.w.ticket(); this.token = t.token; this.tokenAt = Date.now();
    await this.tell();
    if (!this.list.length) this.sync(t.list);
  }
  private tell() { return this.dead ? Promise.resolve() : this.w.set({ ...this.names, ...this.on }); }
  /** 켜기. 브라우저 허락 창을 거절하면 예외가 난다 */
  async start(kind: CallKind) {
    if (this.on[kind] || this.dead) return;
    const d = navigator.mediaDevices;
    const s = kind === "mic" ? await d.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      : kind === "cam" ? await d.getUserMedia({ video: { width: { ideal: 480 }, height: { ideal: 270 }, frameRate: { ideal: 15, max: 20 }, facingMode: "user" } })
      : await d.getDisplayMedia({ video: { width: { max: 1920 }, height: { max: 1080 }, frameRate: { ideal: 12, max: 15 } }, audio: false });
    const track = s.getTracks()[0];
    if (this.dead || this.on[kind]) { track.stop(); return; }
    if (kind === "screen") track.contentHint = "detail";
    // 브라우저의 「공유 중지」나 장치가 빠졌을 때도 꺼진다
    track.addEventListener("ended", () => { if (this.mine[kind] === s) void this.stop(kind).catch(() => {}); });
    this.mine[kind] = s; const n = ++this.n; this.w.change();
    try {
      await this.seq("lineA", () => this.again1(async () => {
        const pc = await this.line("push"), tr = pc.addTransceiver(track, { direction: "sendonly", sendEncodings: [{ maxBitrate: RATE[kind] }] });
        await pc.setLocalDescription(await pc.createOffer());
        const j = await this.api({ do: "push", session: this.names.push, sdp: pc.localDescription!.sdp, tracks: [{ mid: tr.mid, kind, n }] });
        await pc.setRemoteDescription({ type: "answer", sdp: j.sdp });
        this.sent[kind] = tr;
        await connected(pc);
      }));
      if (this.mine[kind] !== s) return;
      this.on[kind] = n; await this.tell(); this.w.change();
    } catch (e) { track.stop(); if (this.mine[kind] === s) delete this.mine[kind]; this.w.change(); throw e; }
  }
  /** 보내던 것이 없어 닫힌 연결이면 한 번만 새로 만든다 */
  private async again1(job: () => Promise<void>) { try { await job(); } catch (e) { if (!(e instanceof Closed) || Object.keys(this.sent).length || this.dead) throw e; this.drop("push"); await job(); } }
  async stop(kind: CallKind) {
    const s = this.mine[kind], tr = this.sent[kind];
    s?.getTracks().forEach((t) => t.stop());
    delete this.mine[kind]; delete this.sent[kind]; this.on[kind] = 0; this.w.change();
    await this.tell();
    if (tr?.mid) { const mid = tr.mid; await this.seq("lineA", async () => { await tr.sender.replaceTrack(null); tr.direction = "inactive"; await this.api({ do: "close", session: this.names.push, mids: [mid] }); }).catch(() => {}); }
  }
  /** 구역 사람이 켜고 끈 것에 맞춰 받는다 */
  sync(list: CallPerson[]) { this.list = list; void this.seq("lineB", () => this.match()).catch((e) => { if (e instanceof Closed) { this.drop("pull"); this.got.clear(); this.media.clear(); this.w.change(); } this.again(); }); }
  private again() { clearTimeout(this.retry); if (!this.dead) this.retry = setTimeout(() => this.sync(this.list), 1500); }
  private async match() {
    if (this.dead) return;
    const { add, drop } = callDiff(this.list, this.me, this.got.keys());
    if (drop.length) {
      const mids = drop.map((k) => this.got.get(k)!);
      for (const k of drop) { this.got.delete(k); const [pid, kind] = k.split("."), m = this.media.get(pid); if (m && ![...this.got.keys()].some((g) => g.startsWith(`${pid}.${kind}.`))) { delete m[kind as CallKind]; if (!Object.keys(m).length) this.media.delete(pid); } }
      this.w.change();
      await this.api({ do: "close", session: this.names.pull, mids }).catch(() => {});
    }
    if (!add.length) return;
    const fresh = !this.pull, pc = await this.line("pull");
    const j = await this.api({ do: "pull", session: this.names.pull, want: add.map(({ session, pid, kind, n }) => ({ session, pid, kind, n })) }) as { mids: (string | null)[]; sdp: string | null };
    if (j.sdp) {
      await pc.setRemoteDescription({ type: "offer", sdp: j.sdp });
      await pc.setLocalDescription(await pc.createAnswer());
      await this.api({ do: "answer", session: this.names.pull, sdp: pc.localDescription!.sdp });
    }
    add.forEach((a, i) => {
      const mid = j.mids[i], track = mid && pc.getTransceivers().find((t) => t.mid === mid)?.receiver.track;
      if (!mid || !track) return;
      this.got.set(a.key, mid);
      const m = this.media.get(a.pid) ?? {}; m[a.kind] = new MediaStream([track]); this.media.set(a.pid, m);
    });
    this.w.change();
    if (fresh) await this.tell(); // 나갈 때 닫을 수 있게 마을 서버에 받는 연결도 알린다
    if (j.mids.some((m) => !m)) this.again();
  }
  leave() {
    if (this.dead) return;
    this.dead = true; clearTimeout(this.retry);
    for (const s of Object.values(this.mine)) s?.getTracks().forEach((t) => t.stop());
    this.mine = {}; this.media.clear(); this.drop("push"); this.drop("pull"); this.w.leave(); this.w.change();
  }
}
/** 이어질 때까지 기다린다. 먼저 알리면 받는 쪽이 빈 것을 부탁하게 된다 */
function connected(pc: RTCPeerConnection) {
  if (pc.connectionState === "connected") return Promise.resolve();
  return new Promise<void>((ok, no) => {
    const end = () => { clearTimeout(t); pc.removeEventListener("connectionstatechange", see); }, t = setTimeout(() => { end(); no(Error("연결이 막혀 있어요. 다른 와이파이나 휴대폰 데이터로 해 보세요.")); }, 12_000);
    const see = () => { if (pc.connectionState === "connected") { end(); ok(); } else if (pc.connectionState === "failed" || pc.connectionState === "closed") { end(); no(Error("통화가 끊겼어요.")); } };
    pc.addEventListener("connectionstatechange", see);
  });
}
