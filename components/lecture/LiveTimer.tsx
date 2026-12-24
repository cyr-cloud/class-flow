"use client";

// 남은 시간 알림 타이머 (TIMER-01·02·03·04). 화면 우측 상단에 뜬다.
// 쉬는 시간 · 점심시간 · 실습 시간 등 어디에나 쓴다.
// 강사: 「⏱ 타이머」 버튼 → 이름(쉬는 시간 · 점심시간 · 실습 시간)
//       → 「몇 분 동안」 또는 「몇 시까지」 → 음악(유튜브 플레이리스트) 고르고 시작.
//       켜져 있을 때: 일시정지 · +1분 · 음악 끄기 · 종료.
// 학생: 강사가 켰을 때만 이름과 남은 시간이 보인다. 음악은 강사 화면에서만 나온다.
// 「크게 띄우기」면 화면 앞에 큰 팝업(BigTimer)으로 뜬다. 「작게 보기」로 접으면 우측 상단 작은 타이머.
// 마지막 1분은 색이 바뀌고, 10초 전부터 깜빡이고, 끝나면 「시간 종료」와 짧은 소리.
// 공지(TIMER-06): 타이머에 공지 문장을 붙이거나, 「공지만 띄우기」로 시간 없이 공지만 띄운다.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useSync } from "@/lib/sync/useSync";
import {
  LiveTimer as Timer, NOTICE_MAX, TIMER_LABELS, TIMER_PRESETS_MIN, TimerMusic, addToTimer, formatClock, formatLeft,
  musicEmbedUrl, parseYoutube, pauseTimer, resumeTimer, startNotice, startTimer, startUntil, timerLeft,
} from "@/lib/live/timer";

interface Props {
  sessionId: string;
  role: "teacher" | "student";
  /** 발표 화면 안에서는 그 화면 기준으로 붙인다 */
  inside?: boolean;
}

const MUSIC_KEY = "classflow:timer-music";

export default function LiveTimer({ sessionId, role, inside }: Props) {
  const { state, patch } = useSync(sessionId);
  const timer = state.timer ?? null;
  const isTeacher = role === "teacher";
  const [open, setOpen] = useState(false);
  // 「작게 보기」 한 타이머 id. 새 타이머가 시작되면 다시 크게 뜬다
  const [smallId, setSmallId] = useState<string | null>(null);
  // 유튜브 플레이어가 놓일 자리(작게: 우측 상단 / 크게: 팝업 안). 플레이어는 하나라 옮겨도 노래가 끊기지 않는다
  const [smallSlot, setSmallSlot] = useState<HTMLDivElement | null>(null);
  const [bigSlot, setBigSlot] = useState<HTMLDivElement | null>(null);
  const now = useNow(!!timer && timer.endsAt !== null);
  const left = timer ? timerLeft(timer, now) : 0;
  const done = !!timer && left <= 0;
  useEndBeep(timer, done);
  // 강사 페이지에는 타이머가 두 개(본 화면 · 발표 화면) 있다. 음악은 하나만 튼다
  const presenting = usePresenting(inside);
  const playsMusic = isTeacher && !!timer?.music && !done && timer.endsAt !== null && (inside || !presenting);

  const set = (next: Timer | null) => patch({ timer: next });

  if (!isTeacher && !timer) return null;

  const timerId = timer?.id ?? "";
  const showBig = !!timer?.big && smallId !== timerId;
  const pos = inside ? "absolute right-5 top-5" : "fixed right-4 top-[4.5rem]";
  const paused = !!timer && timer.endsAt === null;
  const tone = timer?.noticeOnly
    ? "bg-mocha text-white"
    : done
    ? "bg-rosetan-deep text-white"
    : left <= 10_000 && !paused ? "bg-rosetan-deep text-white animate-pulse"
    : left <= 60_000 ? "bg-rosetan text-white"
    : inside ? "bg-paper text-ink" : "bg-ink text-white";

  return (
    <>
      {timer && showBig && (
        <BigTimer
          timer={timer} left={left} done={done} paused={paused} inside={inside} isTeacher={isTeacher}
          videoSlot={playsMusic ? setBigSlot : undefined}
          onSmall={() => { setSmallId(timerId); setOpen(false); }}
          onSet={next => { set(next); setOpen(false); }}
        />
      )}
      <div className={`${pos} z-[47] flex flex-col items-end gap-2`} data-testid="live-timer">
        {timer && showBig ? null : timer ? (
          <button
            type="button"
            onClick={() => (isTeacher ? setOpen(o => !o) : timer.big && setSmallId(null))}
            disabled={!isTeacher && !timer.big}
            className={`flex items-center gap-2 rounded-full px-4 py-2 font-bold tabular-nums shadow-lg ${tone} ${isTeacher || timer.big ? "cursor-pointer" : "cursor-default"}`}
            aria-label={isTeacher ? "타이머 조작 열기" : timer.big ? "크게 보기" : "남은 시간"}
          >
            {timer.noticeOnly ? (
              <>
                <span aria-hidden>📢</span>
                <span className="text-sm font-semibold opacity-90">{timer.label ?? "공지"}</span>
                <span className="max-w-[16rem] truncate text-base">{timer.notice}</span>
              </>
            ) : (
              <>
                <span aria-hidden>{timer.music && !done ? "♪" : "⏱"}</span>
                {timer.label && <span className="text-sm font-semibold opacity-90">{timer.label}</span>}
                <span className="text-xl">{done ? "시간 종료" : formatLeft(left)}</span>
                {paused && !done && <span className="text-xs font-medium opacity-80">일시정지</span>}
                {!paused && !done && timer.endsAt !== null && (
                  <span className="text-xs font-medium opacity-70">~{formatClock(timer.endsAt)}</span>
                )}
                {timer.notice && <span className="hidden max-w-[12rem] truncate text-sm font-semibold opacity-90 sm:inline">📢 {timer.notice}</span>}
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setOpen(o => !o)}
            className="rounded-full border border-line-strong bg-paper px-4 py-2 text-sm font-bold text-ink shadow-md hover:bg-cream"
          >
            ⏱ 타이머
          </button>
        )}

        {isTeacher && open && (
          <TimerPanel
            timer={timer}
            done={done}
            paused={paused}
            onSet={next => { set(next); setOpen(false); }}
            onBig={timer?.big && !showBig ? () => { setSmallId(null); setOpen(false); } : undefined}
            onClose={() => setOpen(false)}
          />
        )}

        {playsMusic && !showBig && <PlayerSlot ref={setSmallSlot} className="w-64" />}
      </div>
      {playsMusic && timer?.music && (
        <MusicPlayer
          music={timer.music}
          anchor={showBig ? bigSlot : smallSlot}
          onStop={() => set({ ...timer, music: null })}
        />
      )}
    </>
  );
}

/** 화면 앞에 크게 뜨는 남은 시간. 그동안은 수업을 하지 않는다는 걸 분명히 알린다.
 *  강사 화면에 음악(유튜브)이 있으면 왼쪽 남은 시간 · 오른쪽 유튜브 화면 */
function BigTimer({ timer, left, done, paused, inside, isTeacher, videoSlot, onSmall, onSet }: {
  timer: Timer; left: number; done: boolean; paused: boolean; inside?: boolean; isTeacher: boolean;
  videoSlot?: (el: HTMLDivElement | null) => void;
  onSmall: () => void; onSet: (next: Timer | null) => void;
}) {
  const ratio = timer.totalMs > 0 ? Math.min(1, left / timer.totalMs) : 0;
  const digits = done ? "text-rosetan" : left <= 10_000 && !paused ? "text-rosetan animate-pulse" : left <= 60_000 ? "text-rosetan" : "text-cream";
  const size = videoSlot
    ? "text-[clamp(3.5rem,9vw,9rem)]"
    : inside ? "text-[clamp(4rem,14vw,11rem)]" : "text-[clamp(5rem,18vw,15rem)]";
  if (timer.noticeOnly) return (
    <div
      className={`${inside ? "absolute" : "fixed"} inset-0 z-[46] flex flex-col items-center justify-center overflow-auto bg-ink/95 px-6 py-6 text-center text-cream backdrop-blur-sm`}
      role="dialog" aria-modal="false" aria-label={`${timer.label ?? "공지"}: ${timer.notice ?? ""}`}
      data-testid="big-notice"
    >
      <span className="rounded-full bg-mocha px-5 py-1.5 text-lg font-bold text-white sm:text-2xl">📢 {timer.label ?? "공지"}</span>
      <p className={`mt-6 max-w-[min(90vw,60rem)] break-keep font-black leading-tight ${inside ? "text-[clamp(2rem,6vw,4.5rem)]" : "text-[clamp(2.5rem,7vw,6rem)]"}`}>
        {timer.notice}
      </p>
      <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
        {isTeacher && <BigBtn onClick={() => onSet(null)} strong>공지 내리기</BigBtn>}
        <BigBtn onClick={onSmall}>작게 보기</BigBtn>
      </div>
    </div>
  );
  return (
    <div
      className={`${inside ? "absolute" : "fixed"} inset-0 z-[46] flex flex-col items-center justify-center gap-8 overflow-auto bg-ink/95 px-6 py-6 text-center text-cream backdrop-blur-sm lg:flex-row lg:gap-12`}
      role="dialog" aria-modal="false" aria-label={`${timer.label ?? "타이머"} 남은 시간`}
      data-testid="big-timer"
    >
      <div className="flex flex-col items-center">
        <span className="rounded-full bg-mocha px-5 py-1.5 text-lg font-bold text-white sm:text-2xl">
          {timer.label ?? "타이머"}
        </span>
        <p className={`mt-4 font-black leading-none tabular-nums ${digits} ${size}`}>
          {done ? "시간 종료" : formatLeft(left)}
        </p>
        {timer.notice && (
          <p className="mt-5 max-w-[min(86vw,44rem)] break-keep rounded-2xl bg-white/10 px-5 py-3 text-xl font-bold text-cream sm:text-3xl">
            📢 {timer.notice}
          </p>
        )}
        <p className="mt-4 text-lg font-semibold text-cream/80 sm:text-2xl">
          {done ? "수업을 다시 시작해요"
            : paused ? "잠깐 멈췄어요"
            : timer.endsAt !== null ? `${formatClock(timer.endsAt)}에 수업을 다시 시작해요` : ""}
        </p>
        {!done && (
          <div className="mt-6 h-2 w-[min(80vw,36rem)] overflow-hidden rounded-full bg-white/10 lg:w-[min(36vw,28rem)]">
            <div className="h-full rounded-full bg-mocha transition-[width] duration-300" style={{ width: `${ratio * 100}%` }} />
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          {isTeacher && !done && (paused ? (
            <BigBtn onClick={() => onSet(resumeTimer(timer, clock()))}>재개</BigBtn>
          ) : (
            <BigBtn onClick={() => onSet(pauseTimer(timer, clock()))}>일시정지</BigBtn>
          ))}
          {isTeacher && <BigBtn onClick={() => onSet(addToTimer(timer, 60_000, clock()))}>+1분</BigBtn>}
          {isTeacher && <BigBtn onClick={() => onSet(null)} strong>{done ? "닫고 수업 시작" : "종료"}</BigBtn>}
          <BigBtn onClick={onSmall}>작게 보기</BigBtn>
        </div>
      </div>
      {videoSlot && (
        <PlayerSlot
          ref={videoSlot}
          className={inside ? "w-[min(80vw,30rem)] lg:w-[min(44vw,40rem)]" : "w-[min(86vw,40rem)] lg:w-[min(46vw,52rem)]"}
        />
      )}
    </div>
  );
}

/** 유튜브 플레이어가 겹쳐 놓일 빈 자리(영상 16:9 + 아래 막대) */
function PlayerSlot({ ref, className }: { ref: (el: HTMLDivElement | null) => void; className: string }) {
  return (
    <div ref={ref} className={`shrink-0 ${className}`} aria-hidden>
      <div className="aspect-video" />
      <div className="h-7" />
    </div>
  );
}

function BigBtn({ children, onClick, strong }: { children: React.ReactNode; onClick: () => void; strong?: boolean }) {
  return (
    <button type="button" onClick={onClick}
      className={`rounded-full px-5 py-2.5 text-sm font-bold ${strong ? "bg-cream text-ink hover:bg-white" : "border border-white/25 text-cream hover:bg-white/10"}`}>
      {children}
    </button>
  );
}

function TimerPanel({ timer, done, paused, onSet, onBig, onClose }: {
  timer: Timer | null; done: boolean; paused: boolean;
  onSet: (next: Timer | null) => void; onBig?: () => void; onClose: () => void;
}) {
  const [label, setLabel] = useState<string>(timer?.label ?? "");
  const [notice, setNotice] = useState<string>(timer?.notice ?? "");
  const [mode, setMode] = useState<"minutes" | "until">("minutes");
  const [minutes, setMinutes] = useState("");
  const [until, setUntil] = useState("");
  const [musicUrl, setMusicUrl] = useState(() => readMusicUrl());
  const [useMusic, setUseMusic] = useState(() => !!readMusicUrl());
  const [big, setBig] = useState(() => timer?.label !== "실습 시간");
  const [error, setError] = useState("");
  const music = musicUrl.trim() ? parseYoutube(musicUrl) : null;

  const extra = (): { label: string; music: TimerMusic | null; big: boolean; notice: string } => {
    if (!useMusic) return { label, music: null, big, notice };
    if (!music) throw new Error("유튜브 플레이리스트나 영상 주소를 넣어 주세요.");
    saveMusicUrl(musicUrl.trim());
    return { label, music, big, notice };
  };
  const run = (make: () => Timer) => {
    try {
      setError("");
      onSet(make());
    } catch (e) {
      setError(e instanceof Error ? e.message : "타이머를 켜지 못했어요.");
    }
  };
  const startMinutes = (min: number) => run(() => {
    if (!(min > 0 && min <= 180)) throw new Error("1분에서 180분 사이로 적어 주세요.");
    return startTimer(min * 60_000, clock(), extra());
  });

  return (
    <div className="w-72 rounded-2xl border border-line-strong bg-paper p-3 text-left text-ink shadow-xl">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-bold text-mute">{timer ? "타이머 조작" : "남은 시간 타이머"}</p>
        <button type="button" onClick={onClose} className="text-xs text-mute hover:text-ink" aria-label="닫기">닫기 ✕</button>
      </div>

      {timer?.noticeOnly && (
        <div className="mb-3 grid gap-1.5">
          <p className="rounded-lg bg-mocha-tint px-2 py-1.5 text-xs text-mocha-deep">📢 지금 띄운 공지: {timer.notice}</p>
          <Btn onClick={() => onSet(null)} danger>공지 내리기</Btn>
          {onBig && (
            <button type="button" onClick={onBig}
              className="rounded-lg border border-mocha bg-mocha-tint px-2 py-1.5 text-xs font-bold text-mocha-deep hover:bg-mocha hover:text-white">
              내 화면에 크게 다시 열기
            </button>
          )}
        </div>
      )}
      {timer && !timer.noticeOnly && (
        <div className="mb-3 grid grid-cols-3 gap-1.5">
          {done ? (
            <span className="rounded-lg bg-cream px-2 py-2 text-center text-xs text-mute">끝남</span>
          ) : paused ? (
            <Btn onClick={() => onSet(resumeTimer(timer, clock()))}>재개</Btn>
          ) : (
            <Btn onClick={() => onSet(pauseTimer(timer, clock()))}>일시정지</Btn>
          )}
          <Btn onClick={() => onSet(addToTimer(timer, 60_000, clock()))}>+1분</Btn>
          <Btn onClick={() => onSet(null)} danger>종료</Btn>
          {onBig && (
            <button type="button" onClick={onBig}
              className="col-span-3 rounded-lg border border-mocha bg-mocha-tint px-2 py-1.5 text-xs font-bold text-mocha-deep hover:bg-mocha hover:text-white">
              내 화면에 팝업 다시 열기
            </button>
          )}
          {timer.music && !done && (
            <button type="button" onClick={() => onSet({ ...timer, music: null })}
              className="col-span-3 rounded-lg border border-line-strong px-2 py-1.5 text-xs text-mute hover:bg-cream">
              ♪ 음악만 끄기
            </button>
          )}
        </div>
      )}
      {timer && <p className="mb-1.5 border-t border-line pt-2 text-xs font-bold text-mute">새 타이머 · 공지로 바꾸기</p>}

      {/* 이름 */}
      <div className="mb-2 flex flex-wrap gap-1">
        {TIMER_LABELS.map(l => (
          <Chip key={l} on={label === l} onClick={() => { setLabel(label === l ? "" : l); if (label !== l) setBig(l !== "실습 시간"); }}>{l}</Chip>
        ))}
      </div>

      {/* 크게 띄우기 · 음악 */}
      <div className="mb-2 space-y-1 rounded-lg border border-line p-2">
        <label className="flex items-center gap-2 text-xs font-bold">
          <input type="checkbox" checked={big} onChange={e => setBig(e.target.checked)} />
          모두의 화면 앞에 크게 띄우기 <span className="font-normal text-mute">(실습 땐 끄기)</span>
        </label>
        <label className="flex items-center gap-2 text-xs font-bold">
          <input type="checkbox" checked={useMusic} onChange={e => setUseMusic(e.target.checked)} />
          ♪ 타이머 켜면 음악 틀기
        </label>
        {useMusic && (
          <>
            <input
              type="url" value={musicUrl} onChange={e => setMusicUrl(e.target.value)}
              placeholder="유튜브 플레이리스트 · 영상 주소"
              aria-label="유튜브 음악 주소"
              className="mt-1.5 w-full rounded-lg border border-line-strong px-2 py-1.5 text-xs"
            />
            <p className={`mt-1 text-[11px] ${musicUrl.trim() && !music ? "text-rosetan-deep" : "text-mute"}`}>
              {!musicUrl.trim() ? "주소를 넣으면 다음에도 기억해요. 음반사 뮤직비디오는 막힐 수 있어요."
                : !music ? "유튜브 주소가 아니에요."
                : music.list ? "플레이리스트 ✓ · 강사 화면에서만 나와요" : "영상 ✓ · 강사 화면에서만 나와요"}
            </p>
          </>
        )}
      </div>

      {/* 공지 (TIMER-06) */}
      <div className="mb-2 rounded-lg border border-line p-2">
        <label className="text-xs font-bold" htmlFor="timer-notice">📢 공지 <span className="font-normal text-mute">(선택 · 타이머와 같이 떠요)</span></label>
        <textarea
          id="timer-notice" value={notice} onChange={e => setNotice(e.target.value)} maxLength={NOTICE_MAX} rows={2}
          placeholder="예: 내려오실 때 노트북 가지고 오세요"
          className="mt-1 w-full resize-none rounded-lg border border-line-strong px-2 py-1.5 text-xs"
        />
        <div className="mt-1 flex items-center justify-between gap-2">
          <span className="text-[11px] text-mute">{notice.trim().length}/{NOTICE_MAX}</span>
          <button type="button"
            onClick={() => run(() => startNotice(clock(), { label: label || "공지", big, notice }))}
            className="rounded-lg bg-mocha px-2.5 py-1 text-xs font-bold text-white hover:bg-mocha-deep disabled:opacity-40"
            disabled={!notice.trim()}>
            시간 없이 공지만 띄우기
          </button>
        </div>
      </div>

      {/* 정하는 방법 */}
      <div className="mb-2 grid grid-cols-2 rounded-lg bg-cream p-0.5 text-xs font-bold">
        {([["minutes", "몇 분 동안"], ["until", "몇 시까지"]] as const).map(([m, text]) => (
          <button key={m} type="button" onClick={() => { setMode(m); setError(""); }}
            className={`rounded-md py-1.5 ${mode === m ? "bg-paper text-ink shadow-sm" : "text-mute"}`}>
            {text}
          </button>
        ))}
      </div>

      {mode === "minutes" ? (
        <>
          <div className="grid grid-cols-3 gap-1.5">
            {TIMER_PRESETS_MIN.map(m => (
              <Btn key={m} onClick={() => startMinutes(m)}>{m === 60 ? "1시간" : `${m}분`}</Btn>
            ))}
          </div>
          <form className="mt-2 flex gap-1.5" onSubmit={e => { e.preventDefault(); startMinutes(Number(minutes)); }}>
            <input
              type="number" min={1} max={180} step={1} inputMode="numeric"
              value={minutes} onChange={e => setMinutes(e.target.value)}
              placeholder="직접 (분)" aria-label="몇 분 동안 직접 입력"
              className="min-w-0 flex-1 rounded-lg border border-line-strong px-2 py-1.5 text-sm"
            />
            <StartBtn />
          </form>
        </>
      ) : (
        <form className="flex gap-1.5" onSubmit={e => { e.preventDefault(); run(() => startUntil(until, clock(), extra())); }}>
          <input
            type="time" value={until} onChange={e => setUntil(e.target.value)} required
            aria-label="끝나는 시각"
            className="min-w-0 flex-1 rounded-lg border border-line-strong px-2 py-1.5 text-sm"
          />
          <StartBtn />
        </form>
      )}

      {error && <p className="mt-2 text-xs font-bold text-rosetan-deep" role="alert">{error}</p>}
    </div>
  );
}

/** 강사 화면의 유튜브 플레이어. 하나만 두고, 자리(anchor) 위에 겹쳐 크기·위치만 바꾼다.
 *  옮길 때 다시 만들면 노래가 처음부터 나오므로 화면 구조 안에서 움직이지 않는다 */
function MusicPlayer({ music, anchor, onStop }: { music: TimerMusic; anchor: HTMLElement | null; onStop: () => void }) {
  const rect = useAnchorRect(anchor);
  return (
    <div
      className="fixed z-[48] flex flex-col overflow-hidden rounded-xl border border-white/15 bg-ink shadow-2xl"
      style={rect
        ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
        : { left: -9999, top: 0, width: 256, height: 172, visibility: "hidden" }}
    >
      <iframe
        src={musicEmbedUrl(music)}
        title="타이머 음악"
        allow="autoplay; encrypted-media; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        className="min-h-0 w-full flex-1"
      />
      <div className="flex h-7 shrink-0 items-center justify-between px-2 text-[11px] text-white/70">
        <span>안 나오면 ▶ · 막히면 다른 영상으로</span>
        <button type="button" onClick={onStop} className="font-bold text-white hover:underline">음악 끄기</button>
      </div>
    </div>
  );
}

/** 자리 요소의 화면 위치를 따라간다(크기 바뀜 · 창 크기 · 레이아웃 이동) */
function useAnchorRect(el: HTMLElement | null) {
  const [rect, setRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  useEffect(() => {
    if (!el) return;
    const read = () => {
      const b = el.getBoundingClientRect();
      setRect(p => (p && p.left === b.left && p.top === b.top && p.width === b.width && p.height === b.height
        ? p : { left: b.left, top: b.top, width: b.width, height: b.height }));
    };
    const first = requestAnimationFrame(read);
    const id = window.setInterval(read, 300);
    const ro = new ResizeObserver(read);
    ro.observe(el);
    window.addEventListener("resize", read);
    return () => {
      cancelAnimationFrame(first);
      window.clearInterval(id);
      ro.disconnect();
      window.removeEventListener("resize", read);
    };
  }, [el]);
  return el ? rect : null;
}

function Btn({ children, onClick, danger }: { children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border px-2 py-1.5 text-sm font-bold ${danger
        ? "border-rosetan bg-rosetan-tint text-rosetan-deep hover:bg-rosetan hover:text-white"
        : "border-line-strong bg-cream hover:bg-mocha-tint"}`}
    >
      {children}
    </button>
  );
}

function Chip({ children, on, onClick }: { children: React.ReactNode; on: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className={`rounded-full border px-2.5 py-1 text-xs font-bold ${on ? "border-mocha bg-mocha text-white" : "border-line-strong text-mute hover:bg-cream"}`}>
      {children}
    </button>
  );
}

function StartBtn() {
  return (
    <button type="submit" className="rounded-lg bg-mocha px-3 py-1.5 text-sm font-bold text-white hover:bg-mocha-deep">
      시작
    </button>
  );
}

function readMusicUrl() {
  try { return typeof window === "undefined" ? "" : localStorage.getItem(MUSIC_KEY) ?? ""; } catch { return ""; }
}
function saveMusicUrl(url: string) {
  try { localStorage.setItem(MUSIC_KEY, url); } catch { /* 저장 못 해도 이번엔 튼다 */ }
}

/** 버튼을 누른 그 순간의 시각 */
function clock() {
  return Date.now();
}

// 발표 화면 안 타이머가 떠 있는지. 떠 있으면 본 화면 타이머는 음악을 틀지 않는다
let insideCount = 0;
const insideListeners = new Set<() => void>();
function usePresenting(inside?: boolean) {
  useEffect(() => {
    if (!inside) return;
    insideCount++;
    insideListeners.forEach(f => f());
    return () => { insideCount--; insideListeners.forEach(f => f()); };
  }, [inside]);
  return useSyncExternalStore(
    f => { insideListeners.add(f); return () => { insideListeners.delete(f); }; },
    () => insideCount > 0,
    () => false,
  );
}

/** 돌아가는 동안만 0.25초마다 지금 시각을 새로 읽는다 */
function useNow(running: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    if (!running) return () => window.clearTimeout(first);
    const id = window.setInterval(tick, 250);
    return () => { window.clearTimeout(first); window.clearInterval(id); };
  }, [running]);
  return now;
}

/** 0이 되는 순간 한 번만 «띵-띵» */
function useEndBeep(timer: Timer | null, done: boolean) {
  const rang = useRef<number | null>(null);
  const key = timer?.endsAt ?? null;
  useEffect(() => {
    if (!done || key === null || rang.current === key) return;
    rang.current = key;
    // 이미 한참 전에 끝난 타이머(새로고침 등)는 울리지 않는다
    if (Date.now() - key > 3000) return;
    try {
      const Ctx = window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      [0, 0.35].forEach(at => {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.0001, ctx.currentTime + at);
        gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + at + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + 0.3);
        osc.connect(gain).connect(ctx.destination);
        osc.start(ctx.currentTime + at);
        osc.stop(ctx.currentTime + at + 0.32);
      });
      window.setTimeout(() => ctx.close(), 1000);
    } catch { /* 소리를 못 내도 화면 표시는 그대로 */ }
  }, [done, key]);
}
