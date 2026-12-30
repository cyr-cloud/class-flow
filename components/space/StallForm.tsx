"use client";

// 입점 신청서와 내 신청 목록(GAME-309, 2026-12-30 사용자 「입점 신청 만들어」). 안내 창(StallApplyDialog) 안에 들어간다
import { useEffect, useRef, useState } from "react";
import { stallImage } from "@/lib/space/stallImage";
import { STALL_KIND, STALL_PRICE, STALL_STATE, stallDay, stallSend, stallWeekend, type StallBoard, type StallKind } from "@/lib/space/stallModel";
import { askStall } from "./stallClient";

const box = "mt-1 w-full rounded-xl border border-line-strong bg-paper px-3 py-2.5 text-base text-ink outline-none focus:border-mocha";

function Picker({ label, logo, blob, onPick, onBad }: { label: string; logo?: boolean; blob: Blob | null; onPick: (b: Blob | null) => void; onBad: (t: string) => void }) {
  const [url, setUrl] = useState<string | null>(null), last = useRef<string | null>(null);
  useEffect(() => () => { if (last.current) URL.revokeObjectURL(last.current); }, []);
  const show = (b: Blob | null) => { if (last.current) URL.revokeObjectURL(last.current); last.current = b ? URL.createObjectURL(b) : null; setUrl(last.current); onPick(b); };
  return (
    <label className={`grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-line-strong bg-cream text-center text-sm font-bold text-mocha-deep focus-within:border-mocha ${logo ? "h-24 w-24 shrink-0" : "min-h-44 w-full p-3"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url && blob ? <img src={url} alt={`고른 ${label}`} className={logo ? "h-20 w-20 rounded-full object-cover" : "max-h-56 max-w-full object-contain"} /> : <span className="px-2">＋ {label}</span>}
      <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { show(await stallImage(f, logo)); onBad(""); } catch (x) { onBad((x as Error).message); } }} />
    </label>
  );
}

export default function StallForm({ board, onBoard }: { board: StallBoard; onBoard: (b: StallBoard | null) => void }) {
  const [kind, setKind] = useState<StallKind>("costume");
  const [character, setCharacter] = useState(0);
  const [title, setTitle] = useState(""), [about, setAbout] = useState("");
  const [brand, setBrand] = useState(board.brand?.name ?? ""), [brandAbout, setBrandAbout] = useState(board.brand?.about ?? "");
  const [art, setArt] = useState<Blob | null>(null), [logo, setLogo] = useState<Blob | null>(null);
  const [agree, setAgree] = useState(false), [busy, setBusy] = useState(false), [bad, setBad] = useState("");
  const week = board.applyWeek, now = week ? board.applied.find((i) => i.week === week && ["wait", "ok", "done"].includes(i.status)) : null, fixed = !!board.brand?.ok;
  const need = !art ? "그림을 골라 주세요." : kind === "costume" && !character ? "어느 캐릭터의 옷인지 골라 주세요." : !title.trim() ? "물건 이름을 써 주세요." : !fixed && brand.trim().length < 2 ? "브랜드 이름을 2자 이상 써 주세요." : !agree ? "약속에 동의해 주세요." : "";
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); if (need) { setBad(need); return; }
    setBusy(true); setBad("");
    const f = new FormData();
    for (const [k, v] of Object.entries({ kind, character: String(character), title: title.trim(), about: about.trim(), brand: brand.trim(), brandAbout: brandAbout.trim(), agree: "yes" })) f.set(k, v);
    f.set("file", art!, "art.webp"); if (logo && !fixed) f.set("logo", logo, "logo.webp");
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
      {week && now && <p className="rounded-xl bg-cream px-4 py-3 text-sm font-bold">이번 주 신청을 냈어요! {stallWeekend(week)} 야시장에 나갈 물건이에요.</p>}
      {week && !now && <form onSubmit={send} className="grid gap-4">
        <div><h3 className="text-lg font-bold">신청서</h3><p className="text-sm text-ink-soft">{stallWeekend(week)} 야시장에서 팔아요. 한 주에 하나만 낼 수 있어요.</p></div>
        <div role="radiogroup" aria-label="물건 종류" className="grid grid-cols-2 gap-2">
          {(["costume", "ride"] as const).map((k) => <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={`rounded-xl border-2 py-2.5 font-bold ${kind === k ? "border-mocha bg-mocha-tint text-mocha-deep" : "border-line bg-paper"}`}>{STALL_KIND[k]}<small className="block font-normal">발자국 {STALL_PRICE[k]}개</small></button>)}
        </div>
        {kind === "costume" && <label className="text-sm font-bold">누구의 옷인가요?
          <select value={character} onChange={(e) => setCharacter(Number(e.target.value))} className={box}><option value={0}>내가 가진 캐릭터 고르기</option>{board.characters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
        <Picker label="그림 올리기" blob={art} onPick={setArt} onBad={setBad} />
        <label className="text-sm font-bold">물건 이름<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={20} placeholder="별빛 우비" className={box} /></label>
        <label className="text-sm font-bold">설명 <span className="font-normal text-mute">안 써도 돼요</span><textarea value={about} onChange={(e) => setAbout(e.target.value)} maxLength={100} rows={2} placeholder="뒤쪽 모습이나 꼭 살렸으면 하는 점을 적어 주세요." className={box} /></label>
        <fieldset className="rounded-2xl border border-line p-3">
          <legend className="px-1 text-sm font-bold">내 브랜드</legend>
          {fixed ? <p className="font-bold">{board.brand!.name}<small className="block font-normal text-ink-soft">확인이 끝난 브랜드예요. 이 이름으로 팔아요.</small></p>
            : <div className="flex flex-wrap items-start gap-3"><Picker label="로고" logo blob={logo} onPick={setLogo} onBad={setBad} />
              <div className="min-w-48 flex-1"><label className="text-sm font-bold">이름<input value={brand} onChange={(e) => setBrand(e.target.value)} maxLength={12} placeholder="2~12자" className={box} /></label>
                <label className="mt-2 block text-sm font-bold">소개 <span className="font-normal text-mute">안 써도 돼요</span><input value={brandAbout} onChange={(e) => setBrandAbout(e.target.value)} maxLength={60} className={box} /></label></div>
              <p className="w-full text-xs text-ink-soft">실명, 전화번호, 이미 있는 상표는 쓰지 마세요. 승인된 뒤에는 이름을 바꿀 수 없어요.</p></div>}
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
            {i.image ? <img src={i.image} alt="" className="h-16 w-16 shrink-0 object-contain" /> : <span aria-hidden="true" className="grid h-16 w-16 shrink-0 place-items-center text-3xl">🎨</span>}
            <div className="min-w-0 flex-1"><b className="block truncate text-base">{i.title}</b><span className="font-bold text-mocha-deep">{STALL_STATE[i.status]}</span>
              {i.reason && <p className="text-ink-soft">{i.reason}</p>}
              {(i.status === "ok" || i.status === "done") && <p className="text-ink-soft">{i.count}명이 예약했고 발자국 {i.earned ?? 0}개를 벌었어요.{i.status === "ok" && ` ${stallSend(i.week)}에 받아요.`}</p>}</div>
            {i.status === "wait" && <button type="button" disabled={busy} onClick={() => void withdraw(i.id)} className="shrink-0 rounded-full border border-line-strong px-3 py-1.5 font-bold">거두기</button>}
          </li>))}</ul></section>}
    </div>
  );
}
