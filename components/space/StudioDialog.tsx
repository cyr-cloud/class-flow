"use client";

// 크리에이터 스튜디오 방 창(GAME-215). 로비 PD 데스크 · 촬영 세트장 · 편집실 · AI 갤러리를 E로 열면 뜬다.
// PD 데스크는 「오늘 촬영」(2026-12-18): 하루 세 문제를 이 창에서 바로 푼다. 맞힌 문제마다 발자국 2(동물 퀴즈와 같은 양).
// 문제는 가상 신인 캐릭터의 면접 답 · 자소서 · 포트폴리오를 봐 주는 것(직무 공통). 정답은 DB에만 있다.
// 편집실은 EditRoom(GAME-231), 촬영 세트장은 PhotoSet(GAME-232). AI 갤러리는 AiGallery(GAME-233).

import { DressShop } from "./DecoEditor";
import { useEffect, useRef, useState } from "react";
import type { CreatorStand } from "@/lib/space/creator";
import { footprintsChanged } from "@/lib/footprints/changed";
import EditRoom from "./EditRoom";
import AiGallery from "./AiGallery";
import MyChannel from "./MyChannel";
import RecordBooth from "./RecordBooth";
import InterviewBooth from "./InterviewBooth";
import ManagerDesk from "./ManagerDesk";
import PhotoSet, { type PhotoExtras, type PhotoLook } from "./PhotoSet";

interface MissionItem { slot: number; id: string; kind: string; question: string; options: string[]; choice?: number; correct?: boolean; answer?: number; why?: string; tip?: string; gained?: number }
interface Mission { day: string; reward: number; right: number; items: MissionItem[] }

const ROOMS: Record<CreatorStand, { title: string; lead: string; lines: string[] }> = {
  pd: { title: "🎬 PD 데스크 · 오늘 촬영", lead: "신인들의 면접 답 · 자소서를 PD 눈으로 봐 주세요. 하루 세 컷이에요.", lines: [] },
  set: { title: "📸 촬영 세트장", lead: "세트와 자세를 골라 내 캐릭터 화보를 찍어요.", lines: [] },
  edit: { title: "✂️ 편집실", lead: "신인 캐릭터의 자소서 · 포트폴리오를 직접 손으로 고쳐요. 책상마다 하루 세 원고예요.", lines: [] },
  aigallery: { title: "🖼️ AI 갤러리 · 이달의 주제전", lead: "매달 새 프롬프트로 AI 그림을 만들어 걸고, 한 달 내내 투표해요. 1~3등은 다음 달 1일에 발표해요.", lines: [] },
  booth: { title: "🎙️ 녹음 부스 · 1초 듣고 맞히기", lead: "캐릭터 목소리를 1초만 듣고 누구인지 맞혀요. 하루 다섯 문제예요.", lines: [] },
  interview: { title: "🎤 인터뷰 부스 · 내가 면접관", lead: "지원자의 답을 듣고 가장 좋은 꼬리 질문을 골라 면접을 이어 가요. 하루 두 명이에요.", lines: [] },
  dress: { title: "💄 분장실 · 얼굴 꾸미기", lead: "스티커 · 점 · 수염 · 볼터치 · 안경 · 모자 · 동물 귀를 발자국으로 사요. 눌러서 미리 걸쳐 볼 수 있어요.", lines: [] },
  manager: { title: "📇 매니저 데스크 · 공고 맞춤 카드", lead: "내가 맡은 신인의 경험 카드 넷 중, 이 공고에 가장 먼저 내세울 카드를 골라요. 하루 세 장이에요.", lines: [] },
  channel: { title: "📺 내 채널", lead: "스튜디오에서 무엇을 하든 구독자가 늘어요. 1천 · 1만 · 10만에 버튼 칭호를 받아요.", lines: [] },
};

export default function StudioDialog({ kind, onClose, look = null, extras = {}, onShot, onSaved }: { kind: CreatorStand; onClose: () => void; look?: PhotoLook | null; extras?: PhotoExtras; onShot?: (photo: Blob) => void; /** 분장실에서 꾸미기를 저장하면 새 입장권으로 마을에 바로 보이게 한다 */ onSaved?: (ticket: string) => Promise<void> }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const room = ROOMS[kind];
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} aria-labelledby="studio-title"
      className="m-auto w-[min(var(--space-dialog-w),calc(100vw-24px))] rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 flex items-start justify-between bg-mocha-tint px-6 pb-4 pt-6">
        <div>
          <p className="text-xs font-bold text-mocha-deep">크리에이터 스튜디오</p>
          <h2 id="studio-title" className="mt-1 text-2xl font-bold">{room.title}</h2>
          <p className="mt-1 text-sm text-ink-soft">{room.lead}</p>
          {/* GAME-246: 크리에이터(49~64) 캐릭터를 들고 풀면 2배(DB studio_creator_bonus) */}
          {(["pd", "edit", "booth", "interview", "manager"] as CreatorStand[]).includes(kind) && <p className="mt-1 text-xs font-bold text-mocha-deep">🎬 크리에이터 캐릭터를 대표로 두고 풀면 발자국 2배</p>}
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
      </div>
      {kind === "pd" ? <TodayShoot /> : kind === "edit" ? <EditRoom /> : kind === "aigallery" ? <AiGallery /> : kind === "channel" ? <MyChannel /> : kind === "booth" ? <RecordBooth /> : kind === "interview" ? <InterviewBooth /> : kind === "manager" ? <ManagerDesk /> : kind === "dress" ? <DressShop stand={look?.stand} onSaved={onSaved} /> : kind === "set" && onShot ? <PhotoSet look={look} extras={extras} onShot={(b) => { ref.current?.close(); onShot(b); }} /> : (
        <div className="space-y-2 px-6 py-5 text-sm">
          {room.lines.map((l) => <p key={l} className="text-ink-soft">· {l}</p>)}
          <p className="pt-2 text-xs text-mute">아직 준비 중이에요. 곧 여기서 바로 할 수 있어요.</p>
        </div>
      )}
    </dialog>
  );
}

/** 맞혔을 때 한 마디: 문제 종류(캐스팅 · 문장 · 자르기 · 순서 · 꼬리 · 첨삭 · 제목)에 맞게(2026-12-18 사용자 「바꿔줘」: 첨삭을 맞혀도 「좋은 캐스팅」이라 어색했다) */
const RIGHT_WORD: Record<string, string> = {
  캐스팅: "좋은 캐스팅이에요!",
  문장: "좋은 문장이에요!",
  자르기: "깔끔하게 잘랐어요!",
  순서: "흐름이 딱 맞아요!",
  꼬리: "좋은 질문이에요!",
  첨삭: "좋은 첨삭이에요!",
  제목: "눈에 쏙 들어오는 제목이에요!",
};

async function studio(body: Record<string, unknown>) {
  const r = await fetch("/api/space/studio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(j?.message ?? "잠시 뒤 다시 해 주세요.");
  return j;
}

/** 오늘 촬영: 세 컷을 차례로. 푼 컷은 고른 것 · 정답 · 해설 · 한 줄 요령을 보여 준다 */
function TodayShoot() {
  const [mission, setMission] = useState<Mission | null>(null);
  const [error, setError] = useState("");
  const [pick, setPick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [at, setAt] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    studio({ do: "today" }).then((j) => { if (live) setMission(j.mission); }).catch((e: Error) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, []);

  if (error) return <p className="px-6 py-6 text-sm text-ink-soft">{error}</p>;
  if (!mission) return <p className="px-6 py-6 text-sm text-mute">오늘 촬영 대본을 가져오는 중…</p>;
  const items = mission.items;
  if (!items.length) return <p className="px-6 py-6 text-sm text-ink-soft">오늘은 준비된 대본이 없어요. 내일 다시 와 주세요.</p>;
  const firstOpen = items.findIndex((i) => i.choice === undefined);
  const idx = at ?? (firstOpen === -1 ? items.length - 1 : firstOpen);
  const item = items[idx];
  const done = item.choice !== undefined;
  const allDone = firstOpen === -1;

  async function submit() {
    if (!pick || busy) return;
    setBusy(true); setError("");
    try {
      const j = await studio({ do: "answer", slot: item.slot, choice: pick });
      setMission((m) => m && { ...m, right: j.result.right, items: m.items.map((i) => (i.slot === item.slot ? { ...i, ...j.result } : i)) });
      setAt(idx); setPick(0);
      if (j.result.gained) footprintsChanged();
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }

  return (
    <div className="px-6 py-5">
      <div className="flex items-center gap-2" role="tablist" aria-label="오늘 촬영 컷">
        {items.map((i, n) => (
          <button key={i.slot} type="button" role="tab" aria-selected={n === idx} onClick={() => { setAt(n); setPick(0); }}
            className={`rounded-full border px-3 py-1 text-xs font-bold ${n === idx ? "border-mocha-deep bg-mocha text-paper" : "border-line-strong bg-paper text-ink-soft"}`}>
            {n + 1}컷 {i.choice === undefined ? "" : i.correct ? "⭕" : "❌"}
          </button>
        ))}
        <span className="ml-auto text-xs text-mute">맞힌 컷마다 🐾 {mission.reward} · 오늘 {mission.right} / {items.length}</span>
      </div>

      <p className="mt-4 text-xs font-bold text-mocha-deep">{item.kind}</p>
      <p className="mt-1 whitespace-pre-line text-[15px] font-bold leading-relaxed">{item.question}</p>
      <ol className="mt-3 space-y-2">
        {item.options.map((o, n) => {
          const no = n + 1;
          const isAnswer = done && item.answer === no;
          const isWrongPick = done && item.choice === no && !item.correct;
          return (
            <li key={no}>
              <button type="button" disabled={done || busy} onClick={() => setPick(no)} aria-pressed={pick === no}
                className={`w-full rounded-2xl border px-4 py-3 text-left text-sm leading-relaxed ${isAnswer ? "border-tendril bg-tendril/15" : isWrongPick ? "border-rosetan bg-rosetan/15" : pick === no ? "border-mocha-deep bg-mocha-tint" : "border-line bg-paper hover:bg-cream"}`}>
                <b className="mr-2 text-mocha-deep">{"①②③④"[n]}</b>{o}
              </button>
            </li>
          );
        })}
      </ol>

      {done ? (
        <div className="mt-4 rounded-2xl bg-cream px-4 py-3 text-sm">
          <p className="font-bold">{item.correct ? `⭕ ${RIGHT_WORD[item.kind] ?? "좋은 판단이에요!"}${item.gained ? ` 🐾 +${item.gained}` : " (이 대본 발자국은 이미 받았어요)"}` : "❌ 아쉬워요. 초록색이 PD의 선택이에요."}</p>
          {item.why && <p className="mt-1 text-ink-soft">{item.why}</p>}
          {item.tip && <p className="mt-2 font-bold text-mocha-deep">📒 PD 수첩: {item.tip}</p>}
        </div>
      ) : (
        <button type="button" disabled={!pick || busy} onClick={submit}
          className="mt-4 w-full rounded-full bg-ink py-3 text-sm font-bold text-paper disabled:opacity-40">{busy ? "채점하는 중…" : "이걸로 컷!"}</button>
      )}
      {error && <p className="mt-2 text-xs text-rosetan">{error}</p>}
      {done && !allDone && <button type="button" onClick={() => { setAt(null); setPick(0); }} className="mt-3 w-full rounded-full border border-line-strong py-2.5 text-sm font-bold">다음 컷 →</button>}
      {allDone && <p className="mt-3 text-center text-xs text-mute">오늘 촬영 끝! 내일 새 대본이 와요.</p>}
    </div>
  );
}
