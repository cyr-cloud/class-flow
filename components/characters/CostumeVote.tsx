"use client";

// 다음 달 신상 의상 인기투표(GAME-110, 2026-12-07 사용자 「매달 15일까지 투표받고 그담달 1일에 의상 판매」).
// 내가 가진 캐릭터에만 한 달 3표(서로 다른 캐릭터), 마감 전에는 빼고 다시 줄 수 있다. 1~3위 의상을 다음 달 1일에 발자국으로 판다.
// 순위는 모두에게 보이지만, 아직 안 연 컬렉션 캐릭터는 이름을 숨긴다(names에 없는 id).

import { useCallback, useEffect, useState } from "react";

export interface VoteName { name: string; job: string; image?: string }
interface Board { month: string; closes: string; open: boolean; votes: number; winners: number; mine: number[]; owned: number[]; people: number; top: { id: number; n: number }[]; names?: Record<number, VoteName> }

/** 그 달 투표(=다음 달 판매)에서 이미 새 의상이 정해진 캐릭터. 투표하지 않고 「확정」으로 보인다(DB cast_costume_vote도 막는다)
 *  2026-12 투표(1월 판매): 오피스 기본 8명 + 97 유코·101 테리(2026-12-07 「유코랑 테리까지 포함해서 10명」)는 1월 붉은 양 의상 확정(GAME-108, 2026-12-07 사용자 「이미 붉은양 의상 확정된 애들은 확정이라고」) */
export const DECIDED: Record<string, { ids: number[]; label: string; note: string }> = {
  '2026-12-01': { ids: [1, 2, 3, 4, 5, 6, 7, 8, 97, 101], label: '🐑 붉은 양 확정', note: '🐑 오피스 기본 8명(소담, 하이, 이든, 코디, 루미, 데이, 보미, 준)과 유코, 테리는 1월 붉은 양 의상이 이미 확정이라 「확정」으로 보여요. 그 밖의 캐릭터에 투표해 주세요.' },
};
/** 끝난 투표의 결과 안내(GAME-205). 2026-12: 2~8위가 1표 동률이라 1~3위만이 아니라 7명을 만든다(2026-12-16 사용자 「전부다 만들어도될거같아」 · 「태오는 안 만드는걸로」) */
export const RESULT: Record<string, string> = {
  '2026-12-01': '🎉 투표 결과: 1~3위만이 아니라 7명(별이, 이현, 토리, 현, 대시, 유안, 루네)의 붉은 양 의상을 만들어요. 1월 1일부터 발자국 상점에서 만나요. 투표해 준 분께는 투표한 캐릭터의 의상을 유코 강사가 쪽지로 선물해요.',
};
const md = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8, 10))}일`;
const nextMonth = (d: string) => (Number(d.slice(5, 7)) % 12) + 1;

/** names: 캐릭터 화면처럼 이미 목록이 있으면 넘긴다. 없으면(마을 팝업) API가 붙여 준 이름을 쓴다. bare: 바깥 테두리·여백 없이(팝업 안) */
export default function CostumeVote({ names: given, bare }: { names?: Record<number, VoteName>; bare?: boolean }) {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(0);
  /** 투표판 읽기·표 주기(상태는 apply가 바꾼다) */
  const call = useCallback(async (body: object): Promise<{ board?: Board; error?: string }> => {
    const r = await fetch("/api/characters/vote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    return r?.ok && d?.board ? { board: d.board as Board } : { error: typeof d?.message === "string" ? d.message : "투표판을 불러오지 못했어요." };
  }, []);
  const apply = useCallback((x: { board?: Board; error?: string }) => { setError(x.error ?? ""); if (x.board) setBoard(x.board); }, []);
  useEffect(() => { call({}).then(apply); }, [call, apply]);

  async function vote(id: number, on: boolean) {
    setBusy(id);
    try { apply(await call({ id, on })); } finally { setBusy(0); }
  }

  if (!board) return error ? <p role="alert" className="mt-8 text-sm text-mocha-deep">{error}</p> : null;
  const names = { ...board.names, ...given };
  const decided = DECIDED[board.month];
  const left = board.votes - board.mine.length;
  const max = Math.max(1, ...board.top.map((t) => t.n));
  const sell = nextMonth(board.month);
  return (
    <section aria-labelledby="vote-title" className={bare ? "" : "mt-10 rounded-3xl border border-line bg-cream px-5 py-6 sm:px-7"}>
      <p className="eyebrow text-mocha-deep">다음 달 신상 의상</p>
      <h2 id="vote-title" className="mt-1 text-2xl font-bold">🗳️ {sell}월 의상 인기투표</h2>
      <p className="mt-2 text-sm text-ink-soft">
        {board.open ? `${md(board.month)} ~ ${md(board.closes)}까지 투표해요.` : `이번 달 투표는 ${md(board.closes)}에 끝났어요.`}{" "}
        1~{board.winners}위 캐릭터의 새 의상을 {sell}월 1일에 발자국으로 팔아요(그 캐릭터를 가진 사람만 살 수 있어요).
      </p>
      {!board.open && RESULT[board.month] ? <p className="mt-1 text-sm font-bold text-[#a33]">{RESULT[board.month]}</p> : decided && <p className="mt-1 text-sm font-bold text-[#a33]">{decided.note}</p>}
      <p className="mt-1 text-sm text-ink-soft">내가 가진 캐릭터에만 한 달에 {board.votes}표까지, 서로 다른 캐릭터에 줄 수 있어요. 마감 전에는 빼고 다시 골라도 돼요.</p>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h3 className="text-base font-bold">지금 순위 <span className="text-xs font-normal text-mute">{board.people}명 참여</span></h3>
          {board.top.length === 0 ? <p className="mt-2 text-sm text-mute">아직 표가 없어요. 첫 표를 줘 보세요!</p> : (
            <ol className="mt-2 space-y-2">
              {board.top.slice(0, 10).map((t, i) => {
                const who = names[t.id];
                return (
                  <li key={t.id} className="flex items-center gap-2 text-sm">
                    <span className={`w-7 shrink-0 text-right font-bold ${i < board.winners ? "text-mocha-deep" : "text-mute"}`}>{i < board.winners ? ["🥇", "🥈", "🥉"][i] : `${i + 1}`}</span>
                    <span className="w-28 shrink-0 truncate">{who ? who.name : "비밀 캐릭터"}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-gardenia"><span className="block h-full rounded-full bg-mocha" style={{ width: `${Math.round((t.n / max) * 100)}%` }} /></span>
                    <span className="w-10 shrink-0 text-right text-xs text-mute">{t.n}표</span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
        <div>
          <h3 className="text-base font-bold">내 캐릭터에 투표하기 <span className="text-xs font-normal text-mute">남은 표 {left} / {board.votes}</span></h3>
          {error && <p role="alert" className="mt-2 rounded-xl bg-[#f6dede] px-3 py-2 text-sm font-bold text-[#a33]">{error}</p>}
          {board.owned.length === 0 ? <p className="mt-2 text-sm text-mute">알을 열어 캐릭터를 모으면 투표할 수 있어요.</p> : (
            <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {board.owned.map((id) => {
                const who = names[id], mine = board.mine.includes(id);
                return (
                  <li key={id} className={`flex flex-col items-center rounded-2xl border px-2 py-2 text-center ${mine ? "border-mocha bg-mocha-tint" : "border-line bg-paper"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {who?.image ? <img src={who.image} alt="" className="h-16 w-16 object-contain" /> : <span className="grid h-16 w-16 place-items-center text-2xl">🥚</span>}
                    <span className="mt-1 w-full truncate text-xs font-bold">{who?.name ?? `${id}번`}</span>
                    {decided?.ids.includes(id) ? <span className="mt-1 rounded-full bg-[#f6dede] px-2 py-1 text-[11px] font-bold text-[#a33]">{decided.label}</span> :
                    <button type="button" disabled={!board.open || !!busy || (!mine && left <= 0)} onClick={() => vote(id, !mine)} aria-pressed={mine}
                      className={`mt-1 rounded-full px-3 py-1 text-xs font-bold disabled:opacity-40 ${mine ? "border border-mocha text-mocha-deep" : "bg-mocha text-paper"}`}>
                      {busy === id ? "…" : mine ? "표 빼기" : "투표"}
                    </button>}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
