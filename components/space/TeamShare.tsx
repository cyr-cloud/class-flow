"use client";

// 오피스 팀 화면 공유(2026-12-07 사용자 「팀원끼리 화면공유는 반영해볼만한듯, 팀플할때 필요할거같아」)
// 사용자 결정: 같은 팀 구역 안 사람에게만, 한 구역에 한 명씩, 보는 사람 6명까지.
// 화면은 서버를 거치지 않고 공유하는 사람 브라우저가 보는 사람 브라우저로 바로 보낸다(WebRTC).
// 마을 서버는 연결 신호(want/offer/answer/bye)만 같은 구역 사람 사이에 건넨다(chat-server/team.mjs).
// 신호를 아끼려고 ICE 후보를 하나씩 보내지 않고, 다 모은 뒤 SDP에 담아 한 번에 보낸다.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { Socket } from "socket.io-client";
import styles from "./SpaceRoom.module.css";

const ICE: RTCConfiguration = { iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }] };
/** 공유하는 사람이 받아 주는 사람 수(서버 SHARE_VIEWERS와 같다) */
const VIEWERS = 6;

type Signal = { type: "want" | "offer" | "answer" | "bye"; sdp?: string; full?: boolean };

/** ICE 후보를 다 모을 때까지(최대 2.5초) 기다린다 */
function gathered(pc: RTCPeerConnection) {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise<void>((done) => {
    const t = setTimeout(done, 2500);
    pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); done(); } });
  });
}

export const canShareScreen = () => typeof navigator !== "undefined" && !!navigator.mediaDevices?.getDisplayMedia;

export default function TeamShare({ actRef, getSocket, me, zone, zoneName, sharer, sharerName, tell }: {
  /** 책상 앞 E로 부르는 동작(공유 중이면 끝내기, 팀원이 공유 중이면 보기, 아니면 공유 시작) */
  actRef?: RefObject<(() => void) | null>;
  /** 마을 소켓(한 번 만들어 계속 쓴다) */
  getSocket: () => Socket | null;
  me: string;
  /** 내가 있는 팀 구역 id(팀 구역 밖이면 null) */
  zone: string | null;
  zoneName: string;
  /** 이 구역에서 공유 중인 사람 pid */
  sharer: string | null;
  sharerName: string;
  tell: (text: string) => void;
}) {
  const sharing = !!zone && sharer === me;
  const stream = useRef<MediaStream | null>(null);
  const peers = useRef(new Map<string, RTCPeerConnection>());
  const [count, setCount] = useState(0);
  // 누구 화면을 보고 있는지(그 사람이 공유를 끝내면 저절로 안 보인다)
  const [watchFor, setWatchFor] = useState<string | null>(null);
  const [big, setBig] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const viewPc = useRef<RTCPeerConnection | null>(null);
  // 보는 쪽 연결 상태(검은 화면일 때 어디서 막혔는지 보여 준다, 2026-12-07 「검정색 화면으로밖에 안 보인대」)
  const [link, setLink] = useState<"wait" | "connecting" | "on" | "fail">("wait");

  const send = useCallback((to: string, data: Signal) => getSocket()?.emit("rtc", { to, data }), [getSocket]);
  const dropPeer = useCallback((pid: string) => {
    peers.current.get(pid)?.close();
    peers.current.delete(pid);
    setCount(peers.current.size);
  }, []);

  // 공유하는 사람: 보고 싶다는 사람에게 화면을 보낸다
  useEffect(() => {
    const socket = getSocket();
    if (!socket || !sharing) return;
    const on = async ({ from, data }: { from: string; data: Signal }) => {
      if (data.type === "want") {
        if (!stream.current) return;
        if (peers.current.size >= VIEWERS && !peers.current.has(from)) { send(from, { type: "bye", full: true }); return; }
        peers.current.get(from)?.close();
        const pc = new RTCPeerConnection(ICE);
        peers.current.set(from, pc);
        setCount(peers.current.size);
        stream.current.getTracks().forEach((t) => pc.addTrack(t, stream.current!));
        pc.addEventListener("connectionstatechange", () => { if (pc.connectionState === "failed" || pc.connectionState === "closed") dropPeer(from); });
        await pc.setLocalDescription(await pc.createOffer());
        await gathered(pc);
        if (peers.current.get(from) === pc && pc.localDescription) send(from, { type: "offer", sdp: pc.localDescription.sdp });
      } else if (data.type === "answer" && data.sdp) {
        await peers.current.get(from)?.setRemoteDescription({ type: "answer", sdp: data.sdp }).catch(() => dropPeer(from));
      } else if (data.type === "bye") dropPeer(from);
    };
    socket.on("rtc", on);
    return () => { socket.off("rtc", on); };
  }, [getSocket, sharing, send, dropPeer]);

  // 공유가 끝나면(구역을 떠나거나 끝내기) 화면과 연결을 모두 닫는다
  useEffect(() => {
    if (sharing) return;
    const map = peers.current;
    for (const [pid, pc] of map) { pc.close(); send(pid, { type: "bye" }); }
    map.clear();
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, [sharing, send]);

  const start = async () => {
    const socket = getSocket();
    if (!socket || !zone) return;
    if (!canShareScreen()) { tell("이 기기에서는 화면 공유를 할 수 없어요. PC에서 해 주세요."); return; }
    let s: MediaStream;
    try { s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 15 }, audio: false }); }
    catch { return; } // 고르기 창에서 취소
    socket.emit("share:start", (r: { ok: boolean; error?: string }) => {
      if (!r.ok) { s.getTracks().forEach((t) => t.stop()); tell(r.error ?? "공유하지 못했어요."); return; }
      stream.current = s;
      // 브라우저의 「공유 중지」 버튼으로 끝내도 모두에게 알린다
      s.getVideoTracks()[0]?.addEventListener("ended", () => socket.emit("share:stop"));
      tell(`${zoneName} 사람들에게 화면을 공유해요. 보는 사람은 ${VIEWERS}명까지예요.`);
    });
  };
  const stop = () => getSocket()?.emit("share:stop");

  // 보는 사람: 「보기」를 누르면 공유하는 사람에게 부탁하고, 받은 화면을 띄운다
  const other = !!zone && !!sharer && sharer !== me;
  const watching = other && watchFor === sharer;
  const watch = () => { setLink("wait"); setWatchFor(sharer); };
  // 크게 볼 때: ⛶ 전체화면은 모니터 전체(브라우저 막대까지 가림), Esc는 작게로 돌아오기
  const box = useRef<HTMLDivElement>(null);
  const full = () => { void box.current?.requestFullscreen?.().catch(() => {}); };
  const isBig = Boolean(watching && big);
  useEffect(() => {
    if (!isBig) {
      if (document.fullscreenElement && document.fullscreenElement === box.current) void document.exitFullscreen().catch(() => {});
      return;
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.fullscreenElement) setBig(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isBig]);
  useEffect(() => {
    const socket = getSocket();
    if (!socket || !other || !watching || !sharer) return;
    const on = async ({ from, data }: { from: string; data: Signal }) => {
      if (from !== sharer) return;
      if (data.type === "offer" && data.sdp) {
        viewPc.current?.close();
        const pc = new RTCPeerConnection(ICE);
        viewPc.current = pc;
        setLink("connecting");
        pc.addEventListener("track", (e) => {
          const v = video.current;
          if (!v) return;
          v.srcObject = e.streams[0] ?? new MediaStream([e.track]);
          v.play().catch(() => {});
        });
        pc.addEventListener("connectionstatechange", () => {
          if (viewPc.current !== pc) return;
          const st = pc.connectionState;
          setLink(st === "connected" ? "on" : st === "failed" ? "fail" : st === "closed" ? "wait" : "connecting");
        });
        await pc.setRemoteDescription({ type: "offer", sdp: data.sdp });
        await pc.setLocalDescription(await pc.createAnswer());
        await gathered(pc);
        if (viewPc.current === pc && pc.localDescription) send(from, { type: "answer", sdp: pc.localDescription.sdp });
      } else if (data.type === "bye") {
        if (data.full) tell(`이미 ${VIEWERS}명이 보고 있어요. 조금 뒤에 다시 눌러 주세요.`);
        setWatchFor(null);
      }
    };
    socket.on("rtc", on);
    send(sharer, { type: "want" });
    return () => {
      socket.off("rtc", on);
      viewPc.current?.close();
      viewPc.current = null;
      send(sharer, { type: "bye" });
    };
  }, [getSocket, other, watching, sharer, send, tell]);

  // 책상 앞 E(2026-12-07 「컴퓨터쪽에 가까이 가면 e눌러서 뜰수있으면」)
  useEffect(() => {
    if (!actRef) return;
    actRef.current = () => { if (sharing) stop(); else if (other) watch(); else void start(); };
    return () => { actRef.current = null; };
  });

  if (!zone) return null;
  return (
    <div ref={box} className={styles.share} data-big={isBig || undefined} onPointerDown={(e) => e.stopPropagation()}>
      {sharing ? (
        <div className={styles.shareBar}><span>🖥️ 내 화면 공유 중 · 보는 사람 <b>{count}</b>/{VIEWERS}</span><button type="button" onClick={stop}>공유 끝내기</button></div>
      ) : other ? (
        watching ? (
          <div className={styles.shareView}>
            <div className={styles.shareBar}><span>📺 {sharerName}님 화면</span><button type="button" onClick={() => setBig((v) => !v)}>{big ? "작게" : "크게"}</button>{big && <button type="button" onClick={full} title="모니터 전체를 채워요 · Esc로 돌아와요">⛶ 전체화면</button>}<button type="button" onClick={() => { setWatchFor(null); setBig(false); }}>닫기</button></div>
            <video ref={video} autoPlay playsInline muted />
            {link !== "on" && <p className={styles.shareNote} role="status">{link === "fail" ? "연결하지 못했어요. 두 사람 네트워크(학교·회사 와이파이 등)가 막고 있을 수 있어요." : link === "connecting" ? "화면을 잇는 중…" : `${sharerName}님 응답을 기다리는 중…`}</p>}
          </div>
        ) : (
          <div className={styles.shareBar}><span>📺 {sharerName}님이 화면을 공유하고 있어요</span><button type="button" onClick={watch}>보기</button></div>
        )
      ) : (
        // 공유 시작 버튼은 두지 않는다: 팀 책상 앞에서 E(가운데 「화면 공유하기」)로 연다 (2026-12-07 사용자 「오른쪽 밑에 있는 화면공유는 빼도될듯, 어차피 가운데 뜨니까」)
        null
      )}
    </div>
  );
}
