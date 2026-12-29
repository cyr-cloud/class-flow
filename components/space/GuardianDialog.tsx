"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import { GUARDIANS, GUARDIAN_AWAKE, GUARDIAN_FILES, guardianFor, type GuardianId } from "@/lib/space/guardians";
import { SPIRIT_NAMES, spiritEffect, type Spirit, type SpiritStar } from "@/lib/space/spiritBlessing";
import { footprintsChanged } from "@/lib/footprints/changed";

// 오방신수 모시기(GAME-188). 다리 건너 오른쪽 오두막(오방신수의 집) 앞에서 E로 연다(2026-12-15). 값·조건은 DB(buy_guardian)가 정하고, 여기서는 보여 주기만 한다
interface Owned { id: GuardianId; following: boolean; mins: number; awake: number }
interface Shop { balance: number; element: Spirit | null; shop: boolean; admin: boolean; own: number; other: number; owned: Owned[] }

async function guardianApi(body: Record<string, unknown>): Promise<Shop> {
  const r = await fetch("/api/space/guardian", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.guardians) throw Error(d.message ?? "신수를 불러오지 못했어요.");
  return d.guardians as Shop;
}

const stars = (n: number) => "★".repeat(n) + "☆".repeat(3 - n);

export default function GuardianDialog({ onClose, onFollow }: { onClose: () => void; onFollow: (message: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [shop, setShop] = useState<Shop | null>(null);
  const [failed, setFailed] = useState(false);
  const [pick, setPick] = useState<GuardianId | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    let on = true;
    guardianApi({}).then((s) => { if (!on) return; setShop(s); setPick((p) => p ?? guardianFor(s.element)?.id ?? GUARDIANS[0].id); }).catch(() => { if (on) setFailed(true); });
    return () => { on = false; };
  }, []);

  const g = GUARDIANS.find((x) => x.id === pick) ?? GUARDIANS[0];
  const mine = guardianFor(shop?.element);
  const owned = shop?.owned.find((o) => o.id === g.id);
  const hasMine = !!mine && !!shop?.owned.some((o) => o.id === mine.id);
  const cost = shop?.admin ? 0 : mine?.id === g.id ? shop?.own ?? 3000 : shop?.other ?? 5000;
  // 살 수 없는 까닭(없으면 살 수 있다). DB도 같은 순서로 막는다
  const blocked = !shop ? "" : !shop.shop ? "판타지 모험대를 연 사람만 모실 수 있어요."
    : shop.admin ? "" : !mine ? "정령 공방에서 먼저 정령을 받아야 신수를 모실 수 있어요."
    : mine.id !== g.id && !hasMine ? `먼저 내 정령의 신수(${mine.name})를 모셔야 해요.`
    : shop.balance < cost ? `발자국이 ${(cost - shop.balance).toLocaleString("ko-KR")}개 모자라요.` : "";

  async function act(body: Record<string, unknown>, done: string, follow?: string) {
    if (busy) return;
    setBusy(true); setMessage("");
    try {
      setShop(await guardianApi(body));
      if (body.do === "buy") footprintsChanged();
      setMessage(done);
      if (follow) onFollow(follow);
    } catch (e) { setMessage(e instanceof Error ? e.message : "처리하지 못했어요."); }
    setBusy(false);
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="guardian-title"
      onKeyDown={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}
      className="m-auto w-[min(460px,calc(100%-2rem))] rounded-3xl border-0 bg-paper p-6 text-ink shadow-xl backdrop:bg-ink/55">
      <header className="mb-3 flex items-center justify-between gap-3">
        <h2 id="guardian-title" className="text-xl font-bold">오방신수 모시기</h2>
        <button type="button" onClick={() => dialog.current?.close()} aria-label="닫기" className="grid h-9 w-9 place-items-center rounded-full hover:bg-gardenia">✕</button>
      </header>
      {!shop ? <p role="status" className="text-sm text-ink-soft">{failed ? "신수 정보를 불러오지 못했어요." : "신수를 부르는 중이에요…"}</p> : <>
        <p className="mb-3 text-sm text-ink-soft">보유 발자국 {shop.balance.toLocaleString("ko-KR")}개{shop.element && ` · 내 정령 ${SPIRIT_NAMES[shop.element]}`}</p>
        <div className="grid justify-items-center gap-1 rounded-2xl bg-cream p-3">
          <img src={GUARDIAN_FILES[`pet-stand-${g.id}`]} alt={`${g.name} 모습`} width={180} height={180} draggable={false} style={owned && owned.awake >= 2 ? { filter: `drop-shadow(0 0 ${owned.awake >= 3 ? 10 : 6}px ${g.color})` } : undefined} />
          <p className="text-lg font-bold">{g.name} <span className="text-sm font-normal text-ink-soft">· {SPIRIT_NAMES[g.element]} 속성</span></p>
          <p className="text-sm text-ink-soft">{g.about}</p>
          {owned && <p className="text-sm font-bold text-mocha-deep" aria-label={`각성 ${owned.awake}단계`}>{stars(owned.awake)} <span className="font-normal text-ink-soft">함께 집중 {owned.mins.toLocaleString("ko-KR")}분{owned.awake < 3 && ` · 다음 각성까지 ${(GUARDIAN_AWAKE[owned.awake] - owned.mins).toLocaleString("ko-KR")}분`}</span></p>}
        </div>
        {/* 각성 ★별 가호(GAME-303). 내 정령과 같은 속성일 때만 세진다 */}
        <section className="mt-3 rounded-2xl border border-line p-3 text-sm" aria-label={`${SPIRIT_NAMES[g.element]}의 가호 강화`}>
          <p className="font-bold">각성하면 {SPIRIT_NAMES[g.element]}의 가호가 세져요</p>
          <ul className="mt-1 grid gap-1">
            {([1, 2, 3] as SpiritStar[]).map((n) => { const now = mine?.id === g.id && owned?.awake === n; return (
              <li key={n} aria-current={now || undefined} className={`grid grid-cols-[3.2em_1fr] rounded-lg px-1.5 py-0.5 ${now ? "bg-mocha-tint font-bold" : "text-ink-soft"}`}><span>{stars(n)}</span><span>{spiritEffect(g.element, n)}</span></li>); })}
          </ul>
          {mine?.id !== g.id && <p className="mt-1 text-xs text-ink-soft">{SPIRIT_NAMES[g.element]} 정령의 가호를 가진 사람에게만 적용돼요.</p>}
        </section>
        <div className="mt-3 grid gap-2">
          {owned ? (
            <button type="button" disabled={busy} className="rounded-xl bg-mocha px-4 py-2.5 font-bold text-paper disabled:opacity-50"
              onClick={() => void act({ do: "follow", id: owned.following ? null : g.id }, owned.following ? `${g.name}이(가) 쉬러 갔어요.` : `${g.name}이(가) 함께해요!`, owned.following ? `🐾 ${g.name}이(가) 쉬러 갔어요` : `✨ ${g.name}이(가) 나를 따라와요! Z로 타요`)}>
              {owned.following ? "쉬게 두기" : "데리고 다니기"}
            </button>
          ) : (
            <button type="button" disabled={busy || !!blocked} title={blocked || undefined} className="rounded-xl bg-mocha px-4 py-2.5 font-bold text-paper disabled:opacity-50"
              onClick={() => void act({ do: "buy", id: g.id }, `${g.name}을(를) 모셨어요!`, `✨ ${g.name}을(를) 모셨어요! Z로 타요`)}>
              {busy ? "처리 중…" : `${g.name} 모시기 · 발자국 ${cost.toLocaleString("ko-KR")}개`}
            </button>
          )}
          {!owned && blocked && <p className="text-sm text-mocha-deep">{blocked}</p>}
          {message && <p role="status" className="text-sm">{message}</p>}
        </div>
        <div className="mt-4 grid grid-cols-5 gap-1.5" aria-label="신수 목록">
          {GUARDIANS.map((x) => {
            const o = shop.owned.find((y) => y.id === x.id);
            return (
              <button key={x.id} type="button" aria-pressed={x.id === g.id} onClick={() => { setPick(x.id); setMessage(""); }}
                className="grid justify-items-center rounded-xl border border-line p-1 text-xs aria-pressed:border-mocha aria-pressed:bg-mocha-tint">
                <img src={GUARDIAN_FILES[`pet-stand-${x.id}`]} alt="" width={56} height={56} draggable={false} />
                <span className="font-bold">{x.name}</span>
                <small className="text-ink-soft">{o ? (o.following ? "함께" : stars(o.awake)) : mine?.id === x.id ? "내 신수" : SPIRIT_NAMES[x.element]}</small>
              </button>
            );
          })}
        </div>
        <details className="mt-4 border-t border-line pt-3 text-xs leading-6 text-ink-soft">
          <summary className="cursor-pointer font-bold">신수 안내</summary>
          <p>내 정령 속성의 신수는 발자국 {shop.own.toLocaleString("ko-KR")}개예요. 다른 속성 신수는 내 신수를 모신 뒤 {shop.other.toLocaleString("ko-KR")}개예요.</p>
          <p>신수를 타면 바위·건물을 반투명하게 지나가요. 날지는 않아요.</p>
          <p>데리고 다니며 집중하면 각성해요. {GUARDIAN_AWAKE[1]}분이면 ★2(속성 빛), {GUARDIAN_AWAKE[2]}분이면 ★3(진한 빛 + 속성 문장 번쩍). 내 정령과 같은 속성이면 1.5배 빨라요.</p>
        </details>
      </>}
    </dialog>
  );
}
