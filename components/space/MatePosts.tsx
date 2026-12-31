"use client";

// 마을 게시판 「룸메 구해요」(GAME-358, 2026-12-31 사용자 「룸메 구하는 글도 어딘가에 올릴수있게 하면 좋을거같은데, 마을 게시판이 좋으려나」)
// 집주인은 룸메를, 집이 없는 사람은 집을 구한다. 규칙은 DB house_mate_board_act가 지킨다.
import { useEffect, useState } from "react";
import { HOUSES, houseTitle, mateRent, readMateBoard, type MateBoard, type MatePost } from "@/lib/space/houses";

const DAY = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" });
export async function mateBoard(body: Record<string, unknown> = {}): Promise<MateBoard> {
  const r = await fetch("/api/space/mateboard", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null), d = await r?.json().catch(() => null), b = readMateBoard(d?.board);
  if (!r?.ok || !b) throw Error(d?.message ?? "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return b;
}
const small = "rounded-full border border-line-strong bg-paper px-3 py-1.5 text-sm font-bold disabled:opacity-50";

export default function MatePosts() {
  const [b, setB] = useState<MateBoard | null>(null), [text, setText] = useState(""), [busy, setBusy] = useState(false), [say, setSay] = useState(""), [ask, setAsk] = useState("");
  useEffect(() => { let on = true; mateBoard().then((x) => { if (on) setB(x); }, (e: Error) => { if (on) setSay(e.message); }); return () => { on = false; }; }, []);
  const act = async (body: Record<string, unknown>, done: string) => { if (busy) return; setBusy(true); setSay(""); try { setB(await mateBoard(body)); setSay(done); setText(""); setAsk(""); } catch (e) { setSay((e as Error).message); } finally { setBusy(false); } };
  const invite = async (p: MatePost) => { if (busy || !b?.home) return; setBusy(true); setSay(""); try { const r = await fetch("/api/space/housemate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "ask", house: b.home, user: p.id }) }), d = await r.json().catch(() => null); if (!r.ok) throw Error(d?.message ?? "잠시 뒤에 다시 눌러 주세요."); setSay(`${p.name} 님에게 함께 살자고 물어봤어요. 3일 안에 답이 와요.`); setAsk(""); } catch (e) { setSay((e as Error).message); } finally { setBusy(false); } };
  const mine = b?.posts.find((p) => p.mine), tag = (p: { house: string | null }) => p.house ? "룸메 구해요" : "집 구해요";
  return (
    <section role="tabpanel" aria-label="룸메 구해요" className="px-6 py-5 text-sm">
      <p className="text-xs text-mute">한 집에 한 명까지 함께 살고, 월세를 반씩 내요. 글은 7일 동안 보이고 룸메이트가 생기면 저절로 내려가요.</p>
      {b && !b.mate && !mine && (
        <form className="mt-3 rounded-2xl bg-cream px-4 py-3" onSubmit={(e) => { e.preventDefault(); void act({ do: "post", text }, "글을 올렸어요."); }}>
          <label htmlFor="mate-post" className="font-bold">{b.home ? "🏠 내 집에서 함께 살 룸메 구하기" : "🧳 들어가 살 집 구하기"}</label>
          <div className="mt-2 flex gap-2"><input id="mate-post" value={text} maxLength={60} onChange={(e) => setText(e.target.value)} autoComplete="off" placeholder={b.home ? "예: 매일 출석하는 룸메 구해요!" : "예: 집중하기 매일 해요. 같이 살아요!"} className="min-w-0 flex-1 rounded-xl border border-line-strong bg-paper px-3 py-2" /><button type="submit" disabled={busy || text.trim().length < 2} className="shrink-0 rounded-xl bg-mocha px-4 py-2 font-bold text-paper disabled:opacity-50">올리기</button></div>
          <p className="mt-1 text-xs text-mute">이름, 연락처, 사는 곳 같은 개인정보는 쓰지 마세요.</p>
        </form>
      )}
      {b?.mate && <p className="mt-3 rounded-2xl bg-cream px-4 py-3">이미 룸메이트와 함께 살고 있어요.</p>}
      {say && <p role="status" className="mt-3 text-center text-mocha-deep">{say}</p>}
      {b && b.wishes.length > 0 && <div className="mt-3 rounded-2xl border-2 border-mocha px-4 py-3"><p className="font-bold">🤝 함께 살고 싶다는 사람</p><MateWishes list={b.wishes} busy={busy} onTake={(id, house, name) => void act({ do: "take", user: id, house }, `이제 ${name} 님과 함께 살아요!`)} /></div>}
      {!b && !say && <p className="py-8 text-center text-mute">불러오는 중…</p>}
      {b && b.posts.length === 0 && <p className="py-8 text-center text-mute">아직 올라온 글이 없어요. 첫 글을 올려 보세요!</p>}
      <ul className="mt-3 space-y-2">
        {b?.posts.map((p) => { const h = HOUSES.find((x) => x.id === p.house), half = h ? mateRent(h) : 0; return (
          <li key={p.id} className="rounded-2xl border border-line px-4 py-3">
            <p className="flex flex-wrap items-center gap-x-2 text-xs"><b className={`rounded-full px-2 py-0.5 ${p.house ? "bg-mocha-tint text-mocha-deep" : "bg-gardenia text-ink-soft"}`}>{tag(p)}</b><b className="text-sm">{p.name}</b><span className="ml-auto text-mute">{DAY.format(new Date(p.at))}</span></p>
            <p className="mt-1.5 break-words leading-relaxed">{p.body}</p>
            {h && <p className="mt-0.5 text-xs text-mute">{houseTitle(h)}, {p.grade}등급. 한 주에 👣 {half.toLocaleString("ko-KR")}씩</p>}
            {p.hidden && <p className="mt-1 text-xs text-[#a3301a]">신고가 쌓여 다른 사람에게는 보이지 않아요.</p>}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {p.mine ? !p.hidden && <button type="button" disabled={busy} onClick={() => void act({ do: "remove" }, "글을 내렸어요.")} className={small}>글 내리기</button> : <>
                {p.house && !b.home && !b.mate && (p.wished ? <button type="button" disabled={busy} onClick={() => void act({ do: "unwish", house: p.house }, "마음을 거두었어요.")} className={small}>답을 기다려요 (거두기)</button>
                  : ask === p.id ? <><span className="w-full leading-relaxed">{p.name} 님이 고르면 바로 함께 살고, 월세 날마다 👣 {half.toLocaleString("ko-KR")}이 빠져요. 집주인이 못 내면 내가 전부 내고 집을 이어받아요.</span><button type="button" disabled={busy} onClick={() => void act({ do: "wish", house: p.house }, "집주인에게 알렸어요. 집주인이 고르면 알림이 와요.")} className="rounded-full bg-mocha px-4 py-1.5 font-bold text-paper disabled:opacity-50">좋아요, 알리기</button><button type="button" onClick={() => setAsk("")} className={small}>취소</button></>
                  : <button type="button" onClick={() => setAsk(p.id)} className="rounded-full bg-mocha px-4 py-1.5 font-bold text-paper">함께 살고 싶어요</button>)}
                {!p.house && b.home && !b.mate && <button type="button" disabled={busy} onClick={() => void invite(p)} className="rounded-full bg-mocha px-4 py-1.5 font-bold text-paper disabled:opacity-50">우리 집에 초대하기</button>}
                {b.admin ? <button type="button" disabled={busy} onClick={() => void act({ do: "remove", user: p.id }, "글을 지웠어요.")} className="ml-auto text-xs text-mute underline">지우기</button> : <button type="button" disabled={busy || p.reported} onClick={() => void act({ do: "report", user: p.id }, "신고했어요.")} className="ml-auto text-xs text-mute underline disabled:no-underline">{p.reported ? "신고함" : "신고"}</button>}
              </>}
            </div>
          </li>); })}
      </ul>
    </section>
  );
}
/** 함께 살고 싶다고 한 사람 가운데 고르기. 집 창에서도 쓴다 */
export function MateWishes({ list, busy, onTake }: { list: MateBoard["wishes"]; busy: boolean; onTake: (id: string, house: string, name: string) => void }) {
  return <ul className="mt-2 space-y-1">{list.map((w) => <li key={`${w.house}${w.id}`} className="flex items-center gap-2 rounded-xl bg-paper px-3 py-1.5"><span className="mr-auto min-w-0 truncate">{w.name}</span><button type="button" disabled={busy} onClick={() => onTake(w.id, w.house, w.name)} className={small}>함께 살기</button></li>)}</ul>;
}
