"use client";

// 실시간 강의 방송(CLS-144, 2026-12-31 사용자 「지금은 구글미트랑 병행해서 수업하는데 여기서 전부다 가능하게」).
// 강사: 마이크, 카메라, 화면을 따로 껐다 켠다. 화면은 탭, 창, 전체 화면 가운데 고른다.
// 학생: 「보고 듣기」를 눌러야 나온다. 한 교실에서 여러 기기가 소리를 내면 울리고, 데이터도 쓰기 때문이다.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { airOff, airStore } from "@/lib/live/airClient";
import type { ShareFrom } from "@/lib/space/callClient";
import { useSync } from "@/lib/sync/useSync";

const useAir = (id: string, role: "teacher" | "student") => { const s = airStore(id, role); return { s, a: useSyncExternalStore(s.subscribe, s.snapshot, airOff) }; };
function Video({ stream, className, label }: { stream: MediaStream; className: string; label: string }) {
  const el = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (el.current && el.current.srcObject !== stream) { el.current.srcObject = stream; void el.current.play().catch(() => {}); } }, [stream]);
  return <video ref={el} autoPlay playsInline muted aria-label={label} className={className} />;
}
function Sound({ stream, off }: { stream: MediaStream; off: boolean }) {
  const el = useRef<HTMLAudioElement>(null);
  useEffect(() => { if (el.current && el.current.srcObject !== stream) { el.current.srcObject = stream; void el.current.play().catch(() => {}); } }, [stream]);
  return <audio ref={el} autoPlay muted={off} />;
}
const SHARE: [ShareFrom, string, string][] = [["browser", "탭 하나", "고른 탭만 보여요. 탭의 소리도 나가요"], ["window", "창 하나", "고른 프로그램 창만 보여요"], ["monitor", "전체 화면", "내 화면이 모두 보여요. 알림도 보일 수 있어요"]];

/** 강사 버튼 줄. dark는 전체화면 조작 바 */
export function AirBar({ sessionId, dark }: { sessionId: string; dark?: boolean }) {
  const { state } = useSync(sessionId), { s, a } = useAir(sessionId, "teacher"), [menu, setMenu] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!menu) return; const f = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setMenu(false); }; document.addEventListener("pointerdown", f); return () => document.removeEventListener("pointerdown", f); }, [menu]);
  const btn = (on: boolean) => `whitespace-nowrap rounded-full border px-3 py-2 text-sm transition-colors disabled:opacity-50 ${on ? "border-tendril bg-tendril font-semibold text-white" : dark ? "border-white/25 text-white hover:border-white" : "border-line-strong text-ink-soft hover:border-mocha hover:text-mocha"}`;
  const elsewhere = !!state.air && !a.on && !a.busy;
  return (
    <div ref={box} role="group" aria-label="강의 방송" className="relative flex flex-wrap items-center gap-1.5">
      {elsewhere ? <button type="button" onClick={s.clear} className={btn(false)} title="새로고침했거나 다른 창에서 켠 방송이에요">📡 방송이 켜져 있어요, 끄기</button> : <>
        <button type="button" aria-pressed={!!a.mine.mic} disabled={a.busy} onClick={() => void s.flip("mic")} className={btn(!!a.mine.mic)}>{a.mine.mic ? "🎤 마이크 켜짐" : "🎤 마이크"}</button>
        <button type="button" aria-pressed={!!a.mine.cam} disabled={a.busy} onClick={() => void s.flip("cam")} className={btn(!!a.mine.cam)}>{a.mine.cam ? "📷 카메라 켜짐" : "📷 카메라"}</button>
        <button type="button" aria-pressed={!!a.mine.screen} aria-expanded={a.mine.screen ? undefined : menu} disabled={a.busy} onClick={() => { if (a.mine.screen) void s.flip("screen"); else setMenu((v) => !v); }} className={btn(!!a.mine.screen)}>{a.mine.screen ? "🖥 공유 그만하기" : "🖥 화면 공유"}</button>
        {a.mine.cam && <Video stream={a.mine.cam} label="내 카메라" className="h-9 w-16 -scale-x-100 rounded-lg bg-ink object-cover" />}
        {a.mine.sound && <span className={`text-xs ${dark ? "text-white/70" : "text-mute"}`}>탭 소리도 나가요</span>}
      </>}
      {menu && !a.mine.screen && <div role="menu" aria-label="무엇을 공유할까요" className={`absolute left-0 z-40 w-72 rounded-2xl border border-line bg-paper p-2 text-ink shadow-lg ${dark ? "bottom-full mb-2" : "top-full mt-2"}`}>
        {SHARE.map(([from, name, note]) => <button key={from} type="button" role="menuitem" onClick={() => { setMenu(false); void s.flip("screen", from); }} className="block w-full rounded-xl px-3 py-2.5 text-left hover:bg-gardenia"><b className="block text-sm">{name}</b><span className="text-xs text-mute">{note}</span></button>)}
      </div>}
      {a.error && <p role="alert" className={`w-full text-xs ${dark ? "text-white" : "text-mocha-deep"}`}>{a.error}</p>}
    </div>
  );
}

/** 학생이 보는 방송. inside는 전체화면: 소리는 아래 깔린 수업 화면이 내므로 그림만 보여 준다 */
export function AirView({ sessionId, inside }: { sessionId: string; inside?: boolean }) {
  const { state } = useSync(sessionId), { s, a } = useAir(sessionId, "student"), [deck, setDeck] = useState(false), full = useRef<HTMLDivElement>(null), air = state.air;
  if (!air) return a.error && !inside ? <p role="status" className="mb-4 text-sm text-mocha-deep">{a.error}</p> : null;
  const what = [air.mic && "목소리", air.cam && "카메라", air.screen && "화면"].filter(Boolean).join(", ");
  const pill = "whitespace-nowrap rounded-full border border-line-strong bg-paper px-3 py-1.5 text-sm text-ink hover:border-mocha";
  if (!a.on) return (
    <div className={inside ? "absolute left-4 top-4 z-20 flex items-center gap-2 rounded-full bg-paper py-1.5 pl-4 pr-1.5 text-sm text-ink shadow-lg" : "mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-mocha-tint px-4 py-3 text-sm text-ink"}>
      <span className="mr-auto"><b>📡 강사님이 방송하고 있어요</b>{!inside && <span className="block text-xs text-ink-soft">{what}. 강의실에 함께 있다면 누르지 않아도 돼요.</span>}</span>
      <button type="button" onClick={s.listen} className="rounded-full bg-mocha px-4 py-2 text-sm font-semibold text-white hover:bg-mocha-deep">보고 듣기</button>
      {a.error && <span role="alert" className="w-full text-xs text-mocha-deep">{a.error}</span>}
    </div>
  );
  const { screen, cam, mic, sound } = a.got, wait = (!!air.mic && !mic) || (!!air.cam && !cam) || (!!air.screen && !screen);
  const tools = <>
    {(air.mic || air.sound) ? <button type="button" aria-pressed={a.muted} onClick={s.mute} className={pill}>{a.muted ? "🔇 소리 켜기" : "🔊 소리 끄기"}</button> : null}
    {inside ? screen && <button type="button" onClick={() => setDeck((v) => !v)} className={pill}>{deck ? "공유 화면 보기" : "교안 보기"}</button>
      : screen && <button type="button" onClick={() => { const box = full.current, v = box?.querySelector("video") as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null; if (box?.requestFullscreen) void box.requestFullscreen().catch(() => {}); else v?.webkitEnterFullscreen?.(); }} className={pill}>크게 보기</button>}
    <button type="button" onClick={s.end} className={pill}>그만 보기</button>
  </>;
  if (inside) return <>
    {screen && !deck && <div className="absolute inset-3 z-10 flex items-center justify-center bg-ink"><Video stream={screen} label="강사님 화면" className="h-full w-full object-contain" /></div>}
    {cam && <Video stream={cam} label="강사님 카메라" className="absolute bottom-5 right-5 z-20 aspect-video w-40 rounded-xl bg-ink object-cover shadow-lg ring-2 ring-white/40 sm:w-56" />}
    <div className="absolute left-4 top-4 z-20 flex flex-wrap gap-1.5">{tools}</div>
  </>;
  return (
    <section aria-label="강사님 방송" className="mb-4 rounded-2xl border border-line bg-paper p-3">
      {mic && <Sound stream={mic} off={a.muted} />}{sound && <Sound stream={sound} off={a.muted} />}
      {(screen || cam) && <div ref={full} className={`relative mb-3 overflow-hidden rounded-xl bg-ink ${screen ? "aspect-video w-full" : "aspect-video w-full max-w-xs"}`}>
        {screen && <Video stream={screen} label="강사님 화면" className="h-full w-full object-contain" />}
        {cam && <Video stream={cam} label="강사님 카메라" className={screen ? "absolute bottom-2 right-2 aspect-video w-1/4 min-w-24 max-w-56 rounded-lg object-cover ring-2 ring-white/50" : "h-full w-full object-cover"} />}
      </div>}
      <div className="flex flex-wrap items-center gap-2 text-sm"><span role="status" className="mr-auto font-semibold">📡 {wait ? "방송을 잇고 있어요…" : mic && !screen && !cam ? "강사님 목소리가 나와요" : "강사님 방송"}</span>{tools}</div>
    </section>
  );
}
