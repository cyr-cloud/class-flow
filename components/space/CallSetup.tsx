"use client";

// 팀 통화 준비와 설정 창(GAME-357, 2027-01-01 사용자 「미리보기나 마이크 음량 설정 이런 페이지도 있는지 궁금해」)
// 들어가기 전에는 여기서만 켜 본다. 아직 아무에게도 가지 않는다. 통화 중에는 켜 둔 것을 그대로 보여 준다.
import { useEffect, useRef, useState } from "react";
import type { CallKind } from "@/lib/space/callToken";
import { CALL_GEAR, type CallGear } from "@/lib/space/callGear";
import { CallIcon } from "./CallIcon";
import css from "./TeamCall.module.css";

type Streams = Partial<Record<CallKind, MediaStream>>;
const text = (kind: "mic" | "cam", e: unknown) => {
  const n = e instanceof DOMException ? e.name : "", what = kind === "mic" ? "마이크" : "카메라";
  return n === "NotAllowedError" ? `${what}를 허락해 주세요. 주소창 왼쪽의 설정에서 바꿀 수 있어요.` : n === "NotReadableError" ? `다른 프로그램이 ${what}를 쓰고 있어요.` : `${what}를 찾지 못했어요.`;
};

/** 한 가지 장치를 켜 본다. 창을 닫거나 끄면 바로 놓는다 */
function useTry(kind: "mic" | "cam", on: boolean, id: string) {
  const [got, setGot] = useState<{ stream?: MediaStream; error?: string }>({});
  useEffect(() => {
    if (!on) return;
    let live = true, mine: MediaStream | undefined;
    const pick = id ? { deviceId: { ideal: id } } : {};
    const ask = navigator.mediaDevices?.getUserMedia(kind === "mic" ? { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, ...pick } } : { video: { width: { ideal: 640 }, height: { ideal: 360 }, ...pick } }) ?? Promise.reject(Error());
    ask.then((s) => { if (!live) { s.getTracks().forEach((t) => t.stop()); return; } mine = s; setGot({ stream: s }); }, (e) => { if (live) setGot({ error: text(kind, e) }); });
    return () => { live = false; mine?.getTracks().forEach((t) => t.stop()); setGot({}); };
  }, [kind, on, id]);
  return got;
}

/** 말할 때 움직이는 막대. 소리는 재기만 하고 저장하지 않는다 */
function Meter({ stream, gain }: { stream?: MediaStream; gain: number }) {
  const bar = useRef<HTMLElement>(null), g = useRef(gain);
  useEffect(() => { g.current = gain; }, [gain]);
  useEffect(() => {
    const el = bar.current;
    if (!stream || !el) return;
    const ctx = new AudioContext(), a = ctx.createAnalyser(), buf = new Uint8Array(512); a.fftSize = 512; ctx.createMediaStreamSource(stream).connect(a);
    void ctx.resume().catch(() => {});
    const t = setInterval(() => { a.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); el.style.width = `${Math.min(100, Math.round((m / 90) * g.current * 100))}%`; }, 80);
    return () => { clearInterval(t); void ctx.close(); el.style.width = "0%"; };
  }, [stream]);
  return <div className={css.meter} role="img" aria-label="마이크 소리 크기"><i ref={bar} /></div>;
}

export default function CallSetup({ title, joined, mine, on, gear, onGear, onEnter, onClose }: {
  title: string; joined: boolean; mine: Streams; on: { mic: number; cam: number };
  gear: CallGear; onGear: (g: CallGear) => void; onEnter: () => void; onClose: () => void;
}) {
  const box = useRef<HTMLDialogElement>(null), video = useRef<HTMLVideoElement>(null), [list, setList] = useState<MediaDeviceInfo[]>([]), [beep, setBeep] = useState(false);
  const mic = useTry("mic", !joined && gear.useMic, gear.mic), cam = useTry("cam", !joined && gear.useCam, gear.cam);
  const micStream = joined ? mine.mic : mic.stream, camStream = joined ? mine.cam : cam.stream;
  const micOn = joined ? !!on.mic : gear.useMic, camOn = joined ? !!on.cam : gear.useCam;
  useEffect(() => { const d = box.current; if (d && !d.open) d.showModal(); return () => d?.close(); }, []);
  useEffect(() => { const v = video.current; if (!v) return; v.srcObject = camStream ?? null; if (camStream) void v.play().catch(() => {}); }, [camStream]);
  // 장치 이름은 허락한 뒤에야 나온다
  useEffect(() => {
    let live = true; const see = () => void navigator.mediaDevices?.enumerateDevices().then((d) => { if (live) setList(d.filter((x) => x.deviceId)); }, () => {});
    see(); navigator.mediaDevices?.addEventListener?.("devicechange", see);
    return () => { live = false; navigator.mediaDevices?.removeEventListener?.("devicechange", see); };
  }, [micStream, camStream]);
  const set = (v: Partial<CallGear>) => onGear({ ...gear, ...v });
  const pick = (kind: MediaDeviceKind, key: "mic" | "cam" | "out", label: string) => {
    const d = list.filter((x) => x.kind === kind && x.label); if (!d.length) return null;
    return <label className={css.field}><span>{label}</span><select value={d.some((x) => x.deviceId === gear[key]) ? gear[key] : ""} onChange={(e) => set({ [key]: e.target.value })}><option value="">기본 장치</option>{d.filter((x) => x.deviceId !== "default").map((x) => <option key={x.deviceId} value={x.deviceId}>{x.label}</option>)}</select></label>;
  };
  // 들리는지 확인하는 짧은 소리. 고른 스피커와 크기로 낸다
  const ring = async () => {
    setBeep(true); const ctx = new AudioContext(), o = ctx.createOscillator(), v = ctx.createGain(), to = ctx.createMediaStreamDestination(), a = new Audio();
    try { v.gain.setValueAtTime(0.25, ctx.currentTime); v.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9); o.frequency.value = 660; o.connect(v).connect(to); a.srcObject = to.stream; a.volume = gear.vol; if (gear.out) await (a as HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> }).setSinkId?.(gear.out).catch(() => {}); await a.play(); o.start(); o.stop(ctx.currentTime + 1); await new Promise((r) => setTimeout(r, 1000)); }
    catch { /* 소리를 못 내도 통화에는 지장이 없다 */ } finally { void ctx.close(); setBeep(false); }
  };
  return <dialog ref={box} className={css.setup} aria-labelledby="call-setup" onCancel={(e) => { e.preventDefault(); onClose(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
    <header><h2 id="call-setup">{joined ? "통화 설정" : `${title} 통화 준비`}</h2><button type="button" aria-label="닫기" onClick={onClose}>✕</button></header>
    <div className={css.preview}>
      <video ref={video} muted playsInline autoPlay data-mine hidden={!camStream} />
      {!camStream && <p>{cam.error ?? (camOn ? "카메라를 켜는 중이에요" : "카메라가 꺼져 있어요")}</p>}
      {!joined && <div className={css.tries}>
        <button type="button" data-on={micOn || undefined} aria-pressed={micOn} aria-label={micOn ? "마이크 끄기" : "마이크 켜기"} onClick={() => set({ useMic: !micOn })}><CallIcon name="mic" off={!micOn} /></button>
        <button type="button" data-on={camOn || undefined} aria-pressed={camOn} aria-label={camOn ? "카메라 끄기" : "카메라 켜기"} onClick={() => set({ useCam: !camOn })}><CallIcon name="cam" off={!camOn} /></button>
      </div>}
    </div>
    <p className={css.tip}>{joined ? "바꾸면 통화에 바로 적용돼요." : "여기서 켜 본 것은 아직 아무에게도 보이지 않아요. 켠 채로 들어가면 켜진 상태로 시작해요."}</p>
    <Meter stream={micStream} gain={joined ? 1 : gear.gain} />
    <p className={css.tip}>{mic.error ?? (micOn ? "말해 보세요. 초록 막대가 움직이면 잘 들려요." : "마이크를 켜면 소리 크기를 볼 수 있어요.")}</p>
    <label className={css.field}><span>내 마이크 크기 {Math.round(gear.gain * 100)}%</span><input type="range" min={0} max={CALL_GEAR.maxGain * 100} step={5} value={Math.round(gear.gain * 100)} onChange={(e) => set({ gain: Number(e.target.value) / 100 })} /></label>
    <label className={css.field}><span>듣는 소리 크기 {Math.round(gear.vol * 100)}%</span><input type="range" min={0} max={100} step={5} value={Math.round(gear.vol * 100)} onChange={(e) => set({ vol: Number(e.target.value) / 100 })} /></label>
    {pick("audioinput", "mic", "마이크")}{pick("videoinput", "cam", "카메라")}{pick("audiooutput", "out", "스피커")}
    <footer><button type="button" disabled={beep} onClick={() => void ring()}>🔔 {beep ? "소리 나는 중" : "소리 들어 보기"}</button>{joined ? <button type="button" data-main onClick={onClose}>다 됐어요</button> : <button type="button" data-main onClick={onEnter}>들어가기</button>}</footer>
  </dialog>;
}
