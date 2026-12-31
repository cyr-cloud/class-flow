"use client";

// 집 룸메이트(GAME-287, 2026-12-31 사용자 「룸메이트는 한명까지만 가능하게 하자, 너무 많으면 꾸준히 공부할 의미가 사라지니까」)
// 집주인이 부탁하고 상대가 수락하면 함께 산다. 월세는 반씩. 규칙은 DB house_mate_act, house_settle이 지킨다.
import { useEffect, useRef, useState } from "react";
import type { Guest } from "@/lib/space/houseEntry";
import { mateBoard, MateWishes } from "./MatePosts";
import { parseBoard, type HouseBoard, type HouseInfo, type MateBoard, type MateDo } from "@/lib/space/houses";

const n = (v: number) => v.toLocaleString("ko-KR");
const small = "rounded-full border border-line-strong bg-paper px-3 py-1.5 text-sm font-bold disabled:opacity-50";
async function post(path: string, body: Record<string, unknown>) {
  const r = await fetch(`/api/space/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }), d = await r.json().catch(() => null);
  if (!r.ok || !d) throw Error(d?.message ?? "잠시 뒤에 다시 눌러 주세요.");
  return d;
}

export default function MateBox({ info, asked, rent, onBoard }: { info: HouseInfo; /** 이 집에서 나에게 온 부탁이 있는지 */ asked: boolean; rent: number; onBoard: (b: HouseBoard) => void }) {
  const [q, setQ] = useState(""), [found, setFound] = useState<Guest[]>([]), [busy, setBusy] = useState(false), [say, setSay] = useState(""), [sure, setSure] = useState(false), turn = useRef(0), half = rent / 2;
  useEffect(() => {
    const word = q.trim(), t = ++turn.current; if (!word) return;
    const w = setTimeout(() => { post("houseentry", { find: word }).then((d) => { if (t === turn.current) setFound(Array.isArray(d.people) ? d.people : []); }, () => {}); }, 250);
    return () => clearTimeout(w);
  }, [q]);
  // 게시판 글을 보고 함께 살고 싶다고 한 사람
  const [wish, setWish] = useState<MateBoard["wishes"]>([]), seek = info.mine && !info.mate;
  useEffect(() => { if (!seek) return; let on = true; mateBoard().then((b) => { if (on) setWish(b.wishes.filter((w) => w.house === info.id)); }, () => {}); return () => { on = false; }; }, [seek, info.id]);
  const take = async (id: string, house: string) => { if (busy) return; setBusy(true); setSay(""); try { await mateBoard({ do: "take", user: id, house }); const b = parseBoard((await post("house", {})).board); if (b) onBoard(b); } catch (e) { setSay((e as Error).message); } finally { setBusy(false); } };
  const act = async (what: MateDo, done: string, user?: string) => {
    if (busy) return; setBusy(true); setSay("");
    try { const b = parseBoard((await post("housemate", { do: what, house: info.id, user })).board); if (!b) throw Error("다시 불러와 주세요."); onBoard(b); setSay(done); setQ(""); setFound([]); setSure(false); } catch (e) { setSay((e as Error).message); } finally { setBusy(false); }
  };
  const shell = (body: React.ReactNode) => <div className="rounded-2xl bg-cream px-4 py-3">{body}{say && <p role="status" className="mt-2 text-center text-mocha-deep">{say}</p>}</div>;

  if (asked) return shell(<>
    <p className="text-base font-bold">🤝 {info.owner} 님이 함께 살자고 했어요</p>
    <ul className="mt-1.5 list-disc space-y-1 pl-5 leading-relaxed">
      <li>다음 월세 날부터 월세를 <b>👣 {n(half)}씩</b> 반반 내요. 저절로 빠져요.</li>
      <li>언제든 들어갈 수 있고, 문패에 이름이 함께 보여요.</li>
      <li>내 발자국이 모자라면 룸메이트에서 빠져요. 집주인이 못 내면 내가 전부 내고 집을 이어받아요.</li>
    </ul>
    <div className="mt-3 flex gap-2"><button type="button" disabled={busy} onClick={() => void act("yes", "이제 함께 살아요!")} className="flex-1 rounded-2xl bg-mocha px-4 py-3 text-base font-bold text-paper disabled:opacity-50">함께 살기</button><button type="button" disabled={busy} onClick={() => void act("no", "정중히 거절했어요.")} className="rounded-2xl border border-line-strong bg-paper px-4 py-3 text-base font-bold disabled:opacity-50">괜찮아요</button></div>
  </>);

  if (info.mateMe) return shell(<>
    <p className="font-bold">🤝 {info.owner} 님과 함께 살아요</p>
    <p className="mt-1 leading-relaxed">{info.mateEnds ? <b className="text-[#a3301a]">집주인의 요청으로 다음 월세 날에 나가요. 그날 월세는 내지 않아요.</b> : <>월세 날마다 내 발자국에서 <b>👣 {n(half)}</b>이 빠져요.</>}</p>
    {sure ? <div className="mt-2 flex items-center gap-2"><span className="mr-auto">지금 바로 나갈까요?</span><button type="button" disabled={busy} onClick={() => void act("out", "집에서 나왔어요.")} className="rounded-full bg-[#a3301a] px-4 py-1.5 font-bold text-paper disabled:opacity-50">나가기</button><button type="button" onClick={() => setSure(false)} className={small}>취소</button></div>
      : <button type="button" onClick={() => setSure(true)} className="mt-1 text-xs text-mute underline">룸메이트 그만하기</button>}
  </>);
  if (!info.mine) return null;

  if (info.mate) return shell(<>
    <p className="font-bold">🤝 룸메이트: {info.mate}</p>
    <p className="mt-1 leading-relaxed">{info.mateEnds ? `${info.mate} 님은 다음 월세 날에 나가요. 그날부터 월세를 혼자 내요.` : `월세 날에 👣 ${n(half)}씩 반반 나가요. 한 사람이 모자라면 남은 사람이 전부 내고 집을 지켜요.`}</p>
    {info.mateEnds ? <button type="button" disabled={busy} onClick={() => void act("stay", "계속 함께 살기로 했어요.")} className={`${small} mt-2`}>계속 함께 살기</button>
      : sure ? <div className="mt-2 flex flex-wrap items-center gap-2"><span className="mr-auto">이미 낸 주는 살고, 다음 월세 날에 나가요.</span><button type="button" disabled={busy} onClick={() => void act("out", "다음 월세 날에 나가요.")} className="rounded-full bg-[#a3301a] px-4 py-1.5 font-bold text-paper disabled:opacity-50">내보내기</button><button type="button" onClick={() => setSure(false)} className={small}>취소</button></div>
      : <button type="button" onClick={() => setSure(true)} className="mt-1 text-xs text-mute underline">룸메이트 내보내기</button>}
  </>);

  return shell(<>
    <p className="font-bold">🤝 룸메이트 <span className="font-normal text-mute">한 명과 월세를 👣 {n(half)}씩 나눠 내요</span></p>
    {info.asked ? <div className="mt-2 flex items-center gap-2"><span className="mr-auto">{info.asked} 님의 답을 기다려요(3일)</span><button type="button" disabled={busy} onClick={() => void act("cancel", "부탁을 거두었어요.")} className={small}>거두기</button></div> : <>
      <input value={q} maxLength={20} placeholder="함께 살 사람 닉네임" aria-label="함께 살 사람 닉네임" autoComplete="off" onChange={(e) => { setQ(e.target.value); if (!e.target.value.trim()) setFound([]); }} className="mt-2 w-full rounded-xl border border-line-strong bg-paper px-3 py-2 text-sm" />
      {q.trim() && <ul className="mt-2 space-y-1">{found.length === 0 && <li className="text-mute">찾는 사람이 없어요.</li>}{found.map((g) => <li key={g.id} className="flex items-center gap-2 rounded-xl bg-paper px-3 py-1.5"><span className="mr-auto min-w-0 truncate">{g.name}</span><button type="button" disabled={busy} onClick={() => void act("ask", `${g.name} 님에게 물어봤어요.`, g.id)} className={small}>함께 살자고 하기</button></li>)}</ul>}
      <p className="mt-1.5 text-xs text-mute">마을 게시판의 「룸메 구해요」에 글을 올려 구할 수도 있어요.</p>
    </>}
    {wish.length > 0 && <><p className="mt-3 font-bold">함께 살고 싶다는 사람</p><MateWishes list={wish} busy={busy} onTake={(id, house) => void take(id, house)} /></>}
  </>);
}
