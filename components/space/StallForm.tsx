"use client";

// 입점 신청서와 내 신청 목록(GAME-309, 2026-12-30 사용자 「입점 신청 만들어」). 안내 창(StallApplyDialog) 안에 들어간다
import { useEffect, useRef, useState } from "react";
import { stallImage } from "@/lib/space/stallImage";
import { STALL_KIND, STALL_KINDS, STALL_LIST, STALL_PRICE, STALL_STATE, stallDay, stallFull, stallSend, stallUnsold, stallWeekend, type StallBoard, type StallKind } from "@/lib/space/stallModel";
import { askStall } from "./stallClient";

const box = "mt-1 w-full rounded-xl border border-line-strong bg-paper px-3 py-2.5 text-base text-ink outline-none focus:border-mocha";

function Picker({ label, logo, saved, blob, onPick, onBad }: { label: string; logo?: boolean; /** 지난번에 저장한 그림 */ saved?: string | null; blob: Blob | null; onPick: (b: Blob | null) => void; onBad: (t: string) => void }) {
  const [url, setUrl] = useState<string | null>(null), last = useRef<string | null>(null);
  useEffect(() => () => { if (last.current) URL.revokeObjectURL(last.current); }, []);
  const show = (b: Blob | null) => { if (last.current) URL.revokeObjectURL(last.current); last.current = b ? URL.createObjectURL(b) : null; setUrl(last.current); onPick(b); };
  const shown = blob ? url : saved;
  return (
    <label className={`grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-line-strong bg-cream text-center text-sm font-bold text-mocha-deep focus-within:border-mocha ${logo ? "h-24 w-24 shrink-0" : "min-h-36 w-full p-2"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {shown ? <img src={shown} alt={blob ? `고른 ${label}` : `저장된 ${label}`} className={logo ? "h-20 w-20 rounded-full object-cover" : "max-h-40 max-w-full object-contain"} /> : <span className="px-2">＋ {label}</span>}
      <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { show(await stallImage(f, logo)); onBad(""); } catch (x) { onBad((x as Error).message); } }} />
    </label>
  );
}

interface Piece { kind: StallKind; art: Blob | null; title: string; character: number }
const NAME: Record<StallKind, string> = { costume: "별빛 우비", ride: "별똥별 보드", deco: "딸기 머리핀" };

export default function StallForm({ board, onBoard }: { board: StallBoard; onBoard: (b: StallBoard | null) => void }) {
  const [pieces, setPieces] = useState<Piece[]>(() => [0, 1, 2].map(() => ({ kind: "costume", art: null, title: "", character: 0 })));
  const put = (n: number, v: Partial<Piece>) => setPieces((l) => l.map((p, i) => (i === n ? { ...p, ...v } : p)));
  const [title, setTitle] = useState(""), [about, setAbout] = useState("");
  const [brand, setBrand] = useState(board.brand?.name ?? ""), [brandAbout, setBrandAbout] = useState(board.brand?.about ?? "");
  const [logo, setLogo] = useState<Blob | null>(null);
  const [agree, setAgree] = useState(false), [busy, setBusy] = useState(false), [bad, setBad] = useState("");
  const [today] = useState(() => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10));
  const week = board.applyWeek, now = week ? board.applied.find((i) => i.week === week && ["wait", "ok", "done"].includes(i.status)) : null, fixed = !!board.brand?.ok;
  const lack = pieces.findIndex((p) => !p.art || !p.title.trim() || (p.kind === "costume" && !p.character)), short = pieces[lack];
  const need = short ? `${lack + 1}번: ${!short.art ? "그림을 골라 주세요." : short.kind === "costume" && !short.character ? "캐릭터를 골라 주세요." : "이름을 써 주세요."}` : !title.trim() ? "세트 이름을 써 주세요." : !fixed && brand.trim().length < 2 ? "브랜드 이름을 2자 이상 써 주세요." : !agree ? "약속에 동의해 주세요." : "";
  const others = pieces.some((p) => p.kind === "costume" && p.character > 0 && !board.characters.find((c) => c.id === p.character)?.mine);
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); if (need) { setBad(need); return; }
    setBusy(true); setBad("");
    const f = new FormData();
    for (const [k, v] of Object.entries({ title: title.trim(), about: about.trim(), brand: brand.trim(), brandAbout: brandAbout.trim(), agree: "yes" })) f.set(k, v);
    pieces.forEach((p, i) => { f.set(`kind${i + 1}`, p.kind); f.set(`file${i + 1}`, p.art!, `art${i + 1}.webp`); f.set(`title${i + 1}`, p.title.trim()); f.set(`character${i + 1}`, String(p.character)); });
    if (logo && !fixed) f.set("logo", logo, "logo.webp");
    try { onBoard((await askStall(f)).board); } catch (x) { setBad((x as Error).message); }
    setBusy(false);
  };
  const withdraw = async (id: number) => {
    if (!confirm("이 신청을 거둘까요? 이번 주 목요일까지는 다시 신청할 수 있어요.")) return;
    setBusy(true); setBad(""); try { onBoard((await askStall({ do: "withdraw", id })).board); } catch (x) { setBad((x as Error).message); } setBusy(false);
  };
  return (
    <div className="mx-6 mb-6 mt-4 rounded-2xl bg-white p-4 text-ink sm:p-5">
      {bad && <p role="alert" className="mb-3 rounded-xl bg-mocha-tint px-4 py-2.5 text-sm font-bold text-mocha-deep">{bad}</p>}
      {!week && <p className="rounded-xl bg-cream px-4 py-3 text-sm font-bold">신청은 월요일부터 목요일까지 받아요. 다음 신청은 {stallDay(board.friday, 3)} 월요일에 열려요.</p>}
      {week && now && <p className="rounded-xl bg-cream px-4 py-3 text-sm font-bold">이번 주 신청을 냈어요! {stallWeekend(week)} 야시장에 나갈 세트예요.</p>}
      {week && !now && !stallFull(board) && <form onSubmit={send} className="grid gap-4">
        <div><h3 className="text-lg font-bold">신청서</h3><p className="text-sm text-ink-soft">{stallWeekend(week)} 야시장에서 팔아요. 한 주에 한 세트만 낼 수 있어요.</p></div>
        <p className="text-sm leading-relaxed text-ink-soft">세 개를 마음대로 섞어요. 옷 두 벌에 꾸미기 하나, 옷 한 벌에 탈것 두 개도 돼요. 모두 상점 정가의 <b className="text-ink">반값</b>에 팔고, 팔릴 때마다 나는 값의 절반을 받아요.</p>
        <ul className="grid grid-cols-3 gap-2 text-center text-sm">{STALL_KINDS.map((k) => <li key={k} className="rounded-xl bg-cream px-2 py-2"><b className="block">{STALL_KIND[k]}</b><s className="text-mute">{STALL_LIST[k]}</s> <b>{STALL_PRICE[k]}개</b><small className="block text-ink-soft">내 몫 {Math.floor(STALL_PRICE[k] / 2)}개</small></li>)}</ul>
        <p className="rounded-xl bg-mocha-tint px-4 py-3 text-sm leading-relaxed text-mocha-deep"><b>하나라도 팔리면 세 개를 모두 만들어요.</b> 그때 나도 세 개를 공짜로 받아요. 하나도 안 팔리면 만들지 않고, 나도 받지 못해요.</p>
        <ol className="grid gap-3 sm:grid-cols-3">{pieces.map((p, n) => <li key={n} className="grid content-start gap-2 rounded-2xl border border-line p-3">
          <b className="text-sm">{n + 1}번</b>
          <div role="radiogroup" aria-label={`${n + 1}번 종류`} className="grid grid-cols-3 gap-1">{STALL_KINDS.map((k) => <button key={k} type="button" role="radio" aria-checked={p.kind === k} onClick={() => put(n, { kind: k, character: k === "costume" ? p.character : 0 })} className={`rounded-lg border-2 py-2 text-sm font-bold ${p.kind === k ? "border-mocha bg-mocha-tint text-mocha-deep" : "border-line bg-paper"}`}>{STALL_KIND[k]}</button>)}</div>
          {p.kind === "costume" && <select aria-label={`${n + 1}번 캐릭터`} value={p.character} onChange={(e) => put(n, { character: Number(e.target.value) })} className={box}><option value={0}>누구의 옷?</option>
            {([["내 캐릭터", true], ["오피스와 중세 왕국", false]] as const).map(([label, mine]) => { const list = board.characters.filter((c) => c.mine === mine); return list.length > 0 && <optgroup key={label} label={label}>{list.map((c) => <option key={c.id} value={c.id} disabled={pieces.some((q, m) => m !== n && q.character === c.id)}>{c.name}</option>)}</optgroup>; })}</select>}
          <Picker label="그림 올리기" blob={p.art} onPick={(art) => put(n, { art })} onBad={setBad} />
          <input aria-label={`${n + 1}번 이름`} value={p.title} onChange={(e) => put(n, { title: e.target.value })} maxLength={20} placeholder={NAME[p.kind]} className={box} />
        </li>)}</ol>
        {others && <p className="text-sm text-ink-soft">내게 없는 캐릭터의 옷은 만들어져도 나는 입을 수 없어요. 그 캐릭터를 가진 친구가 사서 입어요.</p>}
        <label className="text-sm font-bold">세트 이름<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={20} placeholder="비 오는 밤 세트" className={box} /></label>
        <label className="text-sm font-bold">설명 <span className="font-normal text-mute">안 써도 돼요</span><textarea value={about} onChange={(e) => setAbout(e.target.value)} maxLength={100} rows={2} placeholder="뒤쪽 모습이나 꼭 살렸으면 하는 점을 적어 주세요." className={box} /></label>
        <fieldset className="rounded-2xl border border-line p-3">
          <legend className="px-1 text-sm font-bold">내 브랜드</legend>
          {fixed ? <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {board.brand!.logoImage && <img src={board.brand!.logoImage} alt="내 로고" className="h-14 w-14 shrink-0 rounded-full object-cover" />}
            <p className="min-w-0 font-bold">{board.brand!.name}{board.brand!.about && <span className="block text-sm font-normal">{board.brand!.about}</span>}<small className="block font-normal text-ink-soft">저장된 내 브랜드예요. 다음에도 이 이름으로 팔아요.</small></p></div>
            : <div className="flex flex-wrap items-start gap-3">{board.brand && <p className="w-full rounded-lg bg-cream px-3 py-2 text-sm">지난번에 쓴 브랜드를 불러왔어요. 그대로 내거나 고쳐도 돼요.</p>}<Picker label="로고" logo saved={board.brand?.logoImage} blob={logo} onPick={setLogo} onBad={setBad} />
              <div className="min-w-48 flex-1"><label className="text-sm font-bold">이름<input value={brand} onChange={(e) => setBrand(e.target.value)} maxLength={12} placeholder="2~12자" className={box} /></label>
                <label className="mt-2 block text-sm font-bold">소개 <span className="font-normal text-mute">안 써도 돼요</span><input value={brandAbout} onChange={(e) => setBrandAbout(e.target.value)} maxLength={60} className={box} /></label></div>
              <p className="w-full text-xs text-ink-soft">실명, 전화번호, 이미 있는 상표는 쓰지 마세요. 한 번 신청하면 저장돼서 다음에도 그대로 쓰고, 승인된 뒤에는 바꿀 수 없어요.</p></div>}
        </fieldset>
        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-cream p-3 text-sm">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-mocha" />
          <span><b>약속할게요.</b> 내가 그리거나 GPT로 만든 그림이고, 이미 있는 캐릭터나 상표, 실제 사람의 얼굴이 없어요. 클래스플로우가 이 그림을 바탕으로 물건을 새로 그려 야시장과 상점에서 계속 팔 수 있어요. 발자국은 돈으로 바꿀 수 없어요.</span></label>
        <button type="submit" disabled={busy} className="rounded-full bg-mocha py-3.5 text-lg font-bold text-paper disabled:opacity-50">{busy ? "보내는 중…" : "신청하기"}</button>
      </form>}
      {board.applied.length > 0 && <section className="mt-5"><h3 className="font-bold">내 신청</h3>
        <ul className="mt-2 grid gap-2">{board.applied.map((i) => (
          <li key={i.id} className="flex items-center gap-3 rounded-xl border border-line p-2.5 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {i.pieces[0]?.image ? <img src={i.pieces[0].image} alt="" className="h-16 w-16 shrink-0 object-contain" /> : <span aria-hidden="true" className="grid h-16 w-16 shrink-0 place-items-center text-3xl">🎨</span>}
            <div className="min-w-0 flex-1"><b className="block truncate text-base">{i.title}</b><span className="font-bold text-mocha-deep">{stallUnsold(i, today) ? "이번에는 팔리지 않았어요" : STALL_STATE[i.status]}</span>
              {i.reason && <p className="text-ink-soft">{i.reason}</p>}
              {(i.status === "ok" || i.status === "done") && <p className="text-ink-soft">{stallUnsold(i, today) ? "하나도 팔리지 않아서 만들지 않아요. 다음 주에 다시 도전해 보세요!" : i.count ? `${i.count}개 팔렸고 발자국 ${i.earned ?? 0}개를 벌었어요.${i.status === "ok" ? ` ${stallSend(i.week)}에 세 개를 받아요.` : ""}` : "아직 팔린 것이 없어요. 하나라도 팔려야 만들어요."}</p>}</div>
            {i.status === "wait" && <button type="button" disabled={busy} onClick={() => void withdraw(i.id)} className="shrink-0 rounded-full border border-line-strong px-3 py-1.5 font-bold">거두기</button>}
          </li>))}</ul></section>}
    </div>
  );
}
