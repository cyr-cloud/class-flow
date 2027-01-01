"use client";

// 오피스 팀 통화(GAME-357, 2026-12-31 사용자 「팀구역 내에서 각자 화면이랑 음성, 카메라도 공유가능하도록」)
// 줌처럼 각자 자기 마이크, 카메라, 화면을 껐다 켠다. 처음에는 모두 꺼져 있고, 구역을 벗어나면 나간다.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import type { Socket } from "socket.io-client";
import { CallClient, type CallMedia, type CallOn, type CallPerson } from "@/lib/space/callClient";
import type { CallKind } from "@/lib/space/callToken";
import { readGear, saveGear, type CallGear } from "@/lib/space/callGear";
import { CallIcon } from "./CallIcon";
import CallSetup from "./CallSetup";
import css from "./TeamCall.module.css";

const OFF: CallOn = { mic: 0, cam: 0, screen: 0, sound: 0 };
const NAME: Record<CallKind, string> = { mic: "마이크", cam: "카메라", screen: "화면" };
const why = (kind: CallKind, e: unknown) => {
  const n = e instanceof DOMException ? e.name : "";
  if (n === "NotAllowedError") return kind === "screen" ? "" : `${NAME[kind]}를 쓸 수 있게 허락해 주세요. 주소창 왼쪽의 설정에서 바꿀 수 있어요.`;
  if (n === "NotFoundError") return `${NAME[kind]}를 찾지 못했어요. 연결돼 있는지 확인해 주세요.`;
  if (n === "NotReadableError") return `다른 프로그램이 ${NAME[kind]}를 쓰고 있어요. 줌이나 디스코드를 끄고 다시 눌러 주세요.`;
  return e instanceof Error && !n ? e.message : `${NAME[kind]}를 켜지 못했어요.`;
};

function Video({ stream, mine }: { stream: MediaStream; mine?: boolean }) {
  const el = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (el.current && el.current.srcObject !== stream) { el.current.srcObject = stream; void el.current.play().catch(() => {}); } }, [stream]);
  return <video ref={el} autoPlay playsInline muted data-mine={mine || undefined} />;
}
function Sound({ stream, off, vol, out }: { stream: MediaStream; off: boolean; vol: number; out: string }) {
  const el = useRef<HTMLAudioElement>(null);
  useEffect(() => { if (el.current) { el.current.srcObject = stream; void el.current.play().catch(() => {}); } }, [stream]);
  useEffect(() => { if (el.current) el.current.volume = vol; }, [vol]);
  useEffect(() => { void (el.current as (HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> }) | null)?.setSinkId?.(out).catch(() => {}); }, [out]);
  return <audio ref={el} autoPlay muted={off} />;
}

export default function TeamCall({ actRef, getSocket, me, zone, zoneName, nameOf, faceOf, tell, onScreen }: {
  /** 책상 앞 E로 부르는 동작(내 화면 켜고 끄기) */
  actRef?: RefObject<(() => void) | null>;
  getSocket: () => Socket | null; me: string; zone: string; zoneName: string;
  nameOf: (pid: string) => string; /** 카메라를 끈 사람은 캐릭터 얼굴을 보여 준다 */ faceOf: (pid: string) => string | undefined; tell: (text: string) => void; onScreen: (on: boolean) => void;
}) {
  const [list, setList] = useState<CallPerson[]>([]), [joined, setJoined] = useState(false), [busy, setBusy] = useState(false), [on, setOn] = useState<CallOn>(OFF);
  const [mine, setMine] = useState<Partial<Record<CallKind, MediaStream>>>({}), [media, setMedia] = useState<CallMedia>(new Map());
  const [deaf, setDeaf] = useState(false), [big, setBig] = useState<string | null>(null), [fold, setFold] = useState(false), [talking, setTalking] = useState<string[]>([]);
  const [gear, setGear] = useState<CallGear>(readGear), [setup, setSetup] = useState(false), bigBox = useRef<HTMLDivElement>(null);
  const call = useRef<CallClient | null>(null), tellRef = useRef(tell);
  useEffect(() => { tellRef.current = tell; });

  const ask = useCallback(async () => {
    const s = getSocket(); if (!s) throw Error("마을 연결을 기다리고 있어요.");
    const r = await s.timeout(6000).emitWithAck("call:ticket").catch(() => null) as { ok: boolean; error?: string; token: string; list: CallPerson[] } | null;
    if (!r) throw Error("팀 통화를 준비하고 있어요. 잠시 뒤에 다시 눌러 주세요."); if (!r.ok) throw Error(r.error ?? "통화에 들어가지 못했어요.");
    return r;
  }, [getSocket]);

  // 구역에 들어오면 누가 통화 중인지 받아 온다. 구역이나 접속이 바뀌면 통화를 끝낸다
  useEffect(() => {
    const s = getSocket(); if (!s) return;
    let live = true;
    const see = (m: { zone: string; list: CallPerson[] }) => { if (m.zone !== zone) return; setList(m.list); call.current?.sync(m.list); };
    const gone = (tokens: string[]) => { void fetch("/api/space/call", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: "gone", tokens }) }).catch(() => {}); };
    const cut = () => { if (call.current) { call.current.leave(); call.current = null; tellRef.current("마을 연결이 끊겨 통화에서 나왔어요."); } };
    s.on("calls", see); s.on("call:gone", gone); s.on("disconnect", cut);
    ask().then((r) => { if (live) setList(r.list); }, () => {});
    return () => { live = false; s.off("calls", see); s.off("call:gone", gone); s.off("disconnect", cut); call.current?.leave(); call.current = null; };
  }, [getSocket, zone, me, ask]);
  useEffect(() => { onScreen(!!on.screen); return () => onScreen(false); }, [on.screen, onScreen]);

  const enter = async () => {
    if (call.current) return call.current;
    const c: CallClient = new CallClient(me, {
      ticket: ask,
      set: async (m) => { const r = await getSocket()?.timeout(6000).emitWithAck("call:set", m).catch(() => null) as { ok: boolean; error?: string } | null; if (!r?.ok) throw Error(r?.error ?? "통화에 들어가지 못했어요."); },
      leave: () => getSocket()?.emit("call:leave"),
      change: () => { if (call.current !== c && call.current) return; const live = call.current === c; setOn({ ...c.on }); setMine({ ...c.mine }); setMedia(new Map(c.media)); if (!live) setBig(null); },
      dropped: (t) => { call.current = null; setJoined(false); tellRef.current(t); },
    });
    c.gear = { mic: gear.mic, cam: gear.cam, gain: gear.gain };
    call.current = c;
    try { await c.join(); } catch (e) { c.leave(); call.current = null; throw e; }
    setJoined(true); return c;
  };
  const run = async (job: () => Promise<unknown>, kind: CallKind) => { if (busy) return; setBusy(true); try { await job(); } catch (e) { const t = why(kind, e); if (t) tell(t); } finally { setBusy(false); } };
  const flip = (kind: CallKind) => run(async () => {
    if (kind === "screen" && !navigator.mediaDevices?.getDisplayMedia) throw Error("이 기기에서는 화면을 보여 줄 수 없어요. 컴퓨터에서 해 주세요. 친구 화면은 볼 수 있어요.");
    if (!navigator.mediaDevices) throw Error("이 브라우저에서는 통화할 수 없어요. 크롬이나 사파리로 열어 주세요.");
    const c = await enter(); await (c.on[kind] ? c.stop(kind) : c.start(kind));
  }, kind);
  /** 준비 창에서 켜 둔 것까지 켜고 들어간다 */
  const begin = () => {
    setSetup(false);
    void run(async () => { const c = await enter(); if (gear.useMic) await c.start("mic"); }, "mic").then(() => { if (gear.useCam && call.current) return run(() => call.current!.start("cam"), "cam"); });
  };
  const change = (g: CallGear) => {
    setGear(g); saveGear(g); const c = call.current; if (!c) return;
    c.setGain(g.gain);
    for (const k of ["mic", "cam"] as const) if (g[k] !== gear[k]) { c.gear = { mic: g.mic, cam: g.cam, gain: g.gain }; if (c.on[k]) void run(async () => { await c.stop(k); await c.start(k); }, k); }
  };
  const out = () => { call.current?.leave(); call.current = null; setOn(OFF); setMine({}); setJoined(false); setBig(null); setTalking([]); };
  useEffect(() => { if (!actRef) return; actRef.current = () => void flip("screen"); return () => { actRef.current = null; }; });

  // 말하는 사람 표시: 소리 크기만 재고 저장하지 않는다
  useEffect(() => {
    if (!joined) return;
    const src: [string, MediaStream][] = [...media].flatMap(([pid, m]) => (m.mic ? [[pid, m.mic] as [string, MediaStream]] : [])); if (mine.mic) src.push([me, mine.mic]);
    if (!src.length) return;
    const ctx = new AudioContext(), ears = src.map(([pid, s]) => { const a = ctx.createAnalyser(); a.fftSize = 512; ctx.createMediaStreamSource(s).connect(a); return { pid, a, last: 0 }; }), buf = new Uint8Array(512);
    const t = setInterval(() => { const now = Date.now(); for (const e of ears) { e.a.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); if (m > 9) e.last = now; }
      const next = ears.filter((e) => now - e.last < 600).map((e) => e.pid); setTalking((v) => (v.join() === next.join() ? v : next)); }, 200);
    return () => { clearInterval(t); void ctx.close(); setTalking([]); };
  }, [joined, media, mine.mic, me]);

  useEffect(() => { if (!big) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setBig(null); } }; window.addEventListener("keydown", k, true); return () => window.removeEventListener("keydown", k, true); }, [big]);

  // 친구 화면을 누르면 모니터를 꽉 채운다. 전체화면을 끝내면(ESC) 작게 돌아온다
  const wide = !!big?.endsWith(".screen");
  useEffect(() => {
    if (!wide) return;
    void bigBox.current?.requestFullscreen?.().catch(() => {});
    const see = () => { if (!document.fullscreenElement) setBig(null); };
    document.addEventListener("fullscreenchange", see); return () => document.removeEventListener("fullscreenchange", see);
  }, [wide]);

  const others = list.filter((p) => p.pid !== me), count = others.length + (joined ? 1 : 0);
  const who = joined ? [{ pid: me, ...on }, ...others] : others;
  // 화면 공유가 먼저, 그다음 카메라와 사람
  const shows = joined ? [...who.filter((p) => p.screen).map((p) => ({ key: `${p.pid}.screen`, pid: p.pid, kind: "screen" as const })), ...who.map((p) => ({ key: `${p.pid}.cam`, pid: p.pid, kind: "cam" as const }))] : [];
  const streamOf = (pid: string, kind: CallKind) => (pid === me ? mine[kind] : media.get(pid)?.[kind]);
  const bigShow = shows.find((s) => s.key === big), bigStream = bigShow && streamOf(bigShow.pid, bigShow.kind);
  const label = (pid: string) => (pid === me ? "나" : nameOf(pid));
  return <div className={css.call} data-joined={joined || undefined} onPointerDown={(e) => e.stopPropagation()}>
    <div className={css.bar} role="group" aria-label={`${zoneName} 통화`}>
      <b>📞 {zoneName}{count > 0 && <small>{count}명</small>}</b>
      {joined ? <>
        <button type="button" data-on={!!on.mic || undefined} disabled={busy} aria-pressed={!!on.mic} title={on.mic ? "마이크 끄기" : "마이크 켜기"} aria-label={on.mic ? "마이크 끄기" : "마이크 켜기"} onClick={() => void flip("mic")}><CallIcon name="mic" off={!on.mic} /></button>
        <button type="button" data-on={!!on.cam || undefined} disabled={busy} aria-pressed={!!on.cam} title={on.cam ? "카메라 끄기" : "카메라 켜기"} aria-label={on.cam ? "카메라 끄기" : "카메라 켜기"} onClick={() => void flip("cam")}><CallIcon name="cam" off={!on.cam} /></button>
        <button type="button" className={css.pc} data-on={!!on.screen || undefined} disabled={busy} aria-pressed={!!on.screen} title={on.screen ? "화면 공유 끝내기" : "내 화면 보여 주기"} aria-label={on.screen ? "화면 공유 끝내기" : "내 화면 보여 주기"} onClick={() => void flip("screen")}><CallIcon name="screen" off={!on.screen} /></button>
        <button type="button" data-warn={deaf || undefined} aria-pressed={deaf} title={deaf ? "소리 듣기" : "소리 끄기"} aria-label={deaf ? "소리 듣기" : "소리 끄기"} onClick={() => setDeaf((v) => !v)}><CallIcon name="ear" off={deaf} /></button>
        <button type="button" title="마이크와 카메라 설정" aria-label="마이크와 카메라 설정" onClick={() => setSetup(true)}><CallIcon name="gear" /></button>
        <button type="button" title={fold ? "펼치기" : "접기"} aria-label={fold ? "펼치기" : "접기"} aria-expanded={!fold} onClick={() => setFold((v) => !v)}><CallIcon name={fold ? "down" : "up"} /></button>
        <button type="button" className={css.out} title="통화에서 나가기" aria-label="통화에서 나가기" onClick={out}><CallIcon name="out" /></button>
      </> : <button type="button" className={css.in} disabled={busy} onClick={() => setSetup(true)}>{busy ? "잇는 중…" : "들어가기"}</button>}
    </div>
    {!joined && <p className={css.note}>{others.length ? `${others.slice(0, 4).map((p) => nameOf(p.pid)).join(", ")}${others.length > 4 ? ` 외 ${others.length - 4}명` : ""} 통화 중. ` : ""}이 구역 사람에게만 들리고, 녹화하지 않아요.</p>}
    {/* 공유 화면과 얼굴은 줄과 모양을 나눈다(2027-01-01 「어떤 화면이 얼굴이고 어떤 화면이 공유화면인지 구분하기가 너무 어려운거같음」) */}
    {joined && !fold && <div className={css.tiles}>{(["screen", "cam"] as const).map((kind) => { const row = shows.filter((s) => s.kind === kind); return row.length > 0 && <ul key={kind} data-kind={kind} aria-label={kind === "screen" ? "공유 화면" : "얼굴"}>{row.map((s) => {
      const st = streamOf(s.pid, kind), p = who.find((x) => x.pid === s.pid)!, face = faceOf(s.pid);
      return <li key={s.key} data-talk={(kind === "cam" && talking.includes(s.pid)) || undefined}>
        {kind === "screen" && <b><CallIcon name="screen" />{label(s.pid)}{s.pid === me ? "의 공유 화면" : " 님의 공유 화면"}<small>⛶ 눌러서 크게</small></b>}
        {st ? <button type="button" onClick={() => setBig(s.key)} aria-label={`${label(s.pid)} ${NAME[kind]} 크게 보기`}><Video stream={st} mine={s.pid === me && kind === "cam"} /></button>
          // eslint-disable-next-line @next/next/no-img-element
          : <div className={css.face}>{p[kind] ? "잇는 중…" : face ? <img src={face} alt="" draggable={false} /> : label(s.pid)}</div>}
        {kind === "cam" && <span data-mute={!p.mic || undefined}><CallIcon name="mic" off={!p.mic} />{label(s.pid)}</span>}
      </li>; })}</ul>; })}</div>}
    {joined && [...media].map(([pid, m]) => m.mic && <Sound key={pid} stream={m.mic} off={deaf} vol={gear.vol} out={gear.out} />)}
    {setup && <CallSetup title={zoneName} joined={joined} mine={mine} on={on} gear={gear} onGear={change} onEnter={begin} onClose={() => setSetup(false)} />}
    {bigShow && bigStream && createPortal(<div ref={bigBox} className={css.big} onPointerDown={(e) => e.stopPropagation()} role="dialog" aria-label={`${label(bigShow.pid)} ${NAME[bigShow.kind]}`}>
      <div><b>{label(bigShow.pid)}{bigShow.kind === "screen" ? " 화면" : ""}</b><button type="button" autoFocus onClick={() => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); setBig(null); }}>작게</button></div>
      <Video stream={bigStream} mine={bigShow.pid === me && bigShow.kind === "cam"} />
      {/* 다른 사람의 화면과 얼굴로 바로 옮겨 간다 */}
      {shows.filter((s) => s.key !== big && streamOf(s.pid, s.kind)).length > 0 && <ul>{shows.filter((s) => s.key !== big && streamOf(s.pid, s.kind)).map((s) => <li key={s.key}><button type="button" onClick={() => setBig(s.key)} aria-label={`${label(s.pid)} ${NAME[s.kind]} 크게 보기`}><Video stream={streamOf(s.pid, s.kind)!} mine={s.pid === me && s.kind === "cam"} /><span>{label(s.pid)}{s.kind === "screen" && " 화면"}</span></button></li>)}</ul>}
    </div>, document.body)}
  </div>;
}
