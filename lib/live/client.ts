"use client";
import { initialSessionState } from "../sync/types";
import type { Socket } from "socket.io-client";
import { createPendingSlide } from "./pendingSlide";
import { ABSENT_WAIT, BROKEN_FOR, MIN_WAIT, errorWait, pollWait, restWait, ringWait } from "./pace";
import type { LiveCommand, LiveState } from "./types";

export interface ClientState extends LiveState { status: string; error: string }
export const emptyLive: ClientState = { session: initialSessionState, deck: null, responses: [], posts: [], revision: -1, status: "연결 중…", error: "" };
const clients = new Map<string, ReturnType<typeof createClient>>();
// CLS-91: 복습 화면으로 연 수업. 이 탭에서 보내는 답·결과물에 «복습» 표시를 붙인다(랭킹·발자국에서 빠진다)
const reviewing = new Set<string>();
export function setReviewing(id: string, on: boolean) { if (on) reviewing.add(id); else reviewing.delete(id); }
export const isReviewing = (id: string) => reviewing.has(id);
export function responderId() {
  if (typeof window === "undefined") return "";
  let id = sessionStorage.getItem("classflow:responderId");
  if (!id) { id = `r_${Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("")}`; sessionStorage.setItem("classflow:responderId", id); }
  return id;
}
function createClient(id: string) {
  let state = emptyLive;
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let queue = Promise.resolve();
  const pendingSlide = createPendingSlide();
  const url = `/api/live/${encodeURIComponent(id)}`;
  function headers(create = false): Record<string, string> {
    // 서버는 남의 식별자를 가명으로 바꿔 준다 — 내 것만 알아보도록 내 식별자를 함께 보낸다
    const mine = { "x-responder-id": responderId() };
    if (!window.location.pathname.startsWith("/teacher/")) return mine;
    const key = `classflow:teacher:${id}`;
    let token = localStorage.getItem(key);
    if (!token && create) {
      const bytes = crypto.getRandomValues(new Uint8Array(24));
      token = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
      localStorage.setItem(key, token);
    }
    return token ? { ...mine, "x-teacher-token": token } : mine;
  }
  function update(next: ClientState) { state = next; listeners.forEach(l => l()); }
  function accept(next: LiveState, saved = false) {
    if (next.revision >= state.revision) update({ ...next, status: "실시간 연결됨", error: saved ? "" : state.error });
  }
  /**
   * 다음에 물어볼 때까지 기다리는 시간.
   *
   * 강사가 슬라이드를 넘기는 순간은 빨리 따라가야 하지만, 한 장을 몇 분씩 설명하는
   * 동안에도 0.7초마다 묻는 건 낭비다 — 학생 서른 명이면 세 시간에 오십만 번이 된다.
   * 그래서 바뀐 게 없으면 조금씩 늘리고, 바뀌는 순간 다시 빨라진다.
   * 늘어난 동안에도 넘김이 늦게 보이지는 않는다 — 넘긴 쪽이 응답으로 최신 상태를 받고,
   * 보는 쪽은 최대 MAX_WAIT 안에 따라잡는다.
   *
   * 실시간 서버에 이어지면 바뀔 때만 알림(ring)을 받아 묻고, 스스로는 가끔만 확인한다.
   * 이어지지 않거나 알림을 놓친 것을 알게 되면 예전처럼 계속 묻는다. 시간은 pace.ts에 있다.
   */
  let wait = MIN_WAIT;
  let socket: Socket | null = null, bell = "", opening = false, closing: ReturnType<typeof setTimeout> | undefined;
  let heard = 0, brokenUntil = 0, askedAt = 0, asking = false, again = false, dueAt = Infinity;
  let asTeacher = "", tries = 0;
  // OPS-08: 오류가 이어진 횟수, 마지막으로 바뀐 때 — 안 보는 화면·끝난 수업이 계속 묻지 않게
  let fails = 0, changedAt = Date.now();
  const teacherPage = () => window.location.pathname.startsWith("/teacher/");
  const ringing = () => !!socket?.connected && Date.now() >= brokenUntil;

  function next(ms: number) {
    clearTimeout(timer);
    dueAt = Date.now() + ms;
    if (listeners.size) timer = setTimeout(poll, ms);
  }
  /** 더 일찍 물을 일이 생겼을 때만 당긴다 */
  function sooner(ms: number) { if (asking) again = true; else if (Date.now() + ms < dueAt) next(ms); }

  function openBell(to: string) {
    if (socket || opening || !to) return;
    opening = true;
    bell = to;
    import("socket.io-client").then(({ io }) => {
      if (!listeners.size || bell !== to) return;
      const s = io(`${to}/live`, { auth: { room: id }, transports: ["websocket"], reconnectionDelayMax: 5000 });
      socket = s;
      // 이어지기 전에 바뀐 것이 있을 수 있다
      s.on("connect", () => sooner(Math.random() * 400));
      s.on("disconnect", () => sooner(Math.random() * MIN_WAIT));
      s.on("ring", ({ r, k }: { r: number; k: "t" | "s" }) => {
        if (!Number.isSafeInteger(r)) return;
        heard = Math.max(heard, r);
        if (r <= state.revision) return;
        // 다른 탭을 보는 학생은 돌아왔을 때 받는다
        if (document.hidden && !teacherPage()) return;
        sooner(ringWait(k, teacherPage(), Date.now() - askedAt, Math.random()));
      });
    }).catch(() => {}).finally(() => { opening = false; });
  }
  function closeBell() { socket?.disconnect(); socket = null; bell = ""; }
  // 돌아오면 바로 묻는다 — 가려진 동안에는 천천히 물었으니(OPS-08)
  const back = () => { if (!document.hidden) sooner(0); };

  async function poll() {
    if (asking) { again = true; return; }
    clearTimeout(timer);
    dueAt = Infinity;
    asking = true;
    again = false;
    askedAt = Date.now();
    try {
      const want = heard > state.revision ? heard : 0;
      const auth = headers();
      // 강사 열쇠가 새로 생기면 강사에게만 보이는 것까지 처음부터 받는다
      const rev = asTeacher === (auth["x-teacher-token"] ?? "") ? state.revision : -1;
      asTeacher = auth["x-teacher-token"] ?? "";
      const res = await fetch(`${url}?rev=${rev}${want ? `&want=${want}` : ""}`, { headers: auth, cache: "no-store", signal: AbortSignal.timeout(8000) });
      const to = res.headers.get("x-live-bell") ?? "";
      if (to) openBell(to);
      if (res.status === 204 || res.ok) {
        const fresh = res.status === 204 ? null : await res.json() as LiveState;
        const changed = !!fresh && fresh.revision !== state.revision;
        fails = 0;
        if (changed) changedAt = Date.now();
        // 이어져 있는데 알림 없이 바뀌었다면, 잠깐 기다려도 안 오는지 보고 예전 방식으로 돌아간다
        if (changed && state.revision >= 0 && fresh.revision > heard && ringing()) {
          const seen = fresh.revision;
          setTimeout(() => { if (heard < seen && socket?.connected) { brokenUntil = Date.now() + BROKEN_FOR; sooner(MIN_WAIT); } }, 2500);
        }
        if (fresh) accept(fresh);
        else if (state.status !== "실시간 연결됨") update({ ...state, status: "실시간 연결됨" });
        wait = pollWait({ ring: ringing(), changed, last: wait });
        // 알림보다 옛것을 받았으면 곧 다시
        if (heard <= state.revision) tries = 0;
        else if (ringing()) { if (++tries < 6) wait = 500; else { heard = state.revision; tries = 0; } }
      }
      else if (res.status === 404) { fails = 0; wait = ABSENT_WAIT; update({ ...state, status: "수업 준비 대기", error: "" }); }
      else throw new Error();
    } catch { wait = errorWait(++fails); update({ ...state, status: "연결 끊김 · 다시 연결 중…" }); }
    finally {
      asking = false;
      // 오류가 이어질 때는 알림·전송이 와도 간격을 지킨다 — 막힌 서버를 계속 두드리지 않게
      if (again && !fails) next(Math.min(wait, MIN_WAIT));
      else next(restWait(wait, { hidden: document.hidden, teacher: teacherPage(), ring: ringing(), quietFor: Date.now() - changedAt }));
    }
  }
  return {
    snapshot: () => state,
    // CLS-61 · 2026-12-07 사용자 「기존 강사 판별 방식 재사용」: 통과증도 같은 세션 토큰을 쓴다.
    // 읽기 요청에서는 새 토큰을 만들지 않는다. 학생 화면에는 강사 헤더를 보내지 않는다.
    teacherHeaders: () => headers(),
    /** 가려던 슬라이드. 보내는 중인 이동이 없으면 지금 슬라이드. */
    targetSlide: () => pendingSlide.from(state.session.currentSlide),
    subscribe(listener: () => void) {
      listeners.add(listener);
      clearTimeout(closing);
      if (listeners.size === 1 && id) { document.addEventListener("visibilitychange", back); void poll(); }
      return () => {
        listeners.delete(listener);
        if (listeners.size) return;
        clearTimeout(timer);
        document.removeEventListener("visibilitychange", back);
        // 화면이 잠깐 바뀌는 사이에 끊었다 잇지 않게
        closing = setTimeout(closeBell, 3000);
      };
    },
    send(command: LiveCommand): Promise<void> {
      if (reviewing.has(id) && (command.action === "respond" || command.action === "addPost")) command = { ...command, review: true };
      const slide = command.action === "patch" ? command.partial.currentSlide : undefined;
      const settle = slide === undefined ? undefined : pendingSlide.start(slide);
      const task = queue.then(async () => {
        try {
          const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers(true) },
            body: JSON.stringify(command), signal: AbortSignal.timeout(15000) });
          const body = await res.json();
          if (!res.ok) throw new Error(body.error ?? "저장하지 못했어요.");
          accept(body, true);
          changedAt = Date.now();
          // 내가 방금 바꿨으니 남들도 곧 따라온다 — 느슨해져 있었다면 다시 당긴다
          if (!ringing()) sooner(MIN_WAIT);
        } catch (error) {
          const message = error instanceof Error ? error.message : "전송하지 못했어요. 다시 눌러 주세요.";
          update({ ...state, error: message });
          throw error;
        } finally {
          settle?.();
        }
      });
      queue = task.catch(() => {});
      return task;
    },
  };
}
export function liveClient(id: string) {
  let client = clients.get(id);
  if (!client) { client = createClient(id); clients.set(id, client); }
  return client;
}
export function sendLive(id: string, command: LiveCommand) { void liveClient(id).send(command).catch(() => {}); }
