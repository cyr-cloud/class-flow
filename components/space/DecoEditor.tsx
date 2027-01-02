"use client";

import { useEffect, useRef, useState } from "react";
import { NIGHT_DECOS, nightGoodsOpen } from "@/lib/space/vehicles";
import { DECO_GROUPS, DECO_ITEMS, DECO_LIMIT, DECO_MAX, decodeDeco, decoImage, decoItem, isStampDeco, encodeDeco, isFriendDeco, placeNew, registerFriendDecos, type DecoGroup, type DecoItem, type DecoPlaced } from "@/lib/space/decoList";
import { BODY_EYES, eyesFor } from "@/lib/space/decoEyes";
import { decoStyle, useStandEyes } from "./DecoLayer";
import { joinPayload } from "@/lib/space/petTest";
import StickerMaker from "./StickerMaker";
import styles from "./DecoEditor.module.css";

/** counts: 같은 꾸미기를 몇 개 가졌는지(2026-12-22 「같은 스티커를 또사는것도 가능하게해」) */
export interface DecoState { balance: number; owned: string[]; counts: Record<string, number>; wearing: string; shop: boolean; market: FriendDeco[] }
/** 친구 스티커(GAME-245). lib/space/decos.ts FriendDeco와 같은 모양 */
export interface FriendDeco { id: string; name: string; price: number; sales: number; status: "on" | "down"; mine: boolean; maker: string; reported: boolean; earned?: number; reports?: number }
const REPORT_REASONS = [["copy", "남의 그림을 따라 그림"], ["bad", "나쁜 말과 무서운 그림"], ["private", "얼굴 사진과 개인정보"], ["etc", "그 밖에"]] as const;

/** 서버가 준 꾸미기 상태를 화면 모양으로: 예전 DB면 counts · market이 없다 */
function asState(s: DecoState, prev?: DecoState | null): DecoState {
  const market = Array.isArray(s.market) ? s.market : prev?.market ?? [];
  registerFriendDecos(market);
  return { ...s, market, counts: s.counts ?? prev?.counts ?? Object.fromEntries(s.owned.map((id) => [id, 1])) };
}

async function decoApi(body: object): Promise<DecoState> {
  const r = await fetch("/api/space/deco", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d?.deco) throw Error(typeof d?.message === "string" ? d.message : "꾸미기를 불러오지 못했어요.");
  return asState(d.deco as DecoState);
}
export const loadDeco = () => decoApi({});
export const buyDecoItem = (id: string) => decoApi({ do: "buy", id });
const reportDeco = (id: string, reason: string) => decoApi({ do: "report", id, reason });
const downDeco = (id: string) => decoApi({ do: "down", id });

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** 얼굴 크게 보기 배율(2026-12-22 사용자 「얼굴 확대해서」) */
const ZOOM = 1.6;
/** 회전 커서: 포토샵처럼 귀퉁이 바깥에 올리면 둥근 화살표(사용자 「대각선 점 위쪽에 올리면 회전 가능하게 해줘, 포토샵 처럼」) */
const ROTATE_CURSOR = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M5 12a7 7 0 1 1 2.05 4.95" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/><path d="M5 12a7 7 0 1 1 2.05 4.95" fill="none" stroke="black" stroke-width="2" stroke-linecap="round"/><path d="M2 9l3 4 4-3" fill="none" stroke="black" stroke-width="2" stroke-linejoin="round"/></svg>')}") 12 12, crosshair`;

/** 꾸민 모습 미리보기(분장실 · 내 모습 편집 공용). 그림 위 꾸미기를 끌어 옮기고, 귀퉁이로 크기, 귀퉁이 바깥으로 기울기를 바꾼다 */
export function DecoStage({ stand, list, selected, onSelect, onMove, alt, zoom = false }: { stand: string; list: readonly DecoPlaced[]; selected?: number | null; onSelect?: (i: number | null) => void; onMove?: (i: number, d: DecoPlaced) => void; alt: string; zoom?: boolean }) {
  const eyes = useStandEyes(stand);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ i: number; x: number; y: number; start: DecoPlaced } | null>(null);
  // 크기 손잡이(2026-12-22 사용자 「클릭하면 네모박스 생기면서 드래그해서 줄일수있게」): 가운데에서 손가락까지 거리의 비율만큼 키우고 줄인다
  const resize = useRef<{ i: number; cx: number; cy: number; dist: number; start: DecoPlaced } | null>(null);
  // 회전: 가운데에서 본 손가락 각도가 바뀐 만큼 돌린다
  const turn = useRef<{ i: number; cx: number; cy: number; angle: number; start: DecoPlaced } | null>(null);
  const [ratio, setRatio] = useState<Record<string, number>>({});
  const z = zoom ? ZOOM : 1;
  // 얼굴(눈 조금 위)을 가운데로 옮긴 뒤 키운다. 모자 · 귀가 잘리지 않게 눈보다 조금 위를 가운데로
  const e = eyesFor(eyes, "stand"), ox = e.cx, oy = e.cy - 0.7 * e.d;
  const zoomStyle = { "--z": z, transformOrigin: `${ox * 100}% ${oy * 100}%`, transform: zoom ? `translate(${(0.5 - ox) * 100}%, ${(0.5 - oy) * 100}%) scale(${z})` : undefined } as React.CSSProperties;
  const item = (d: DecoPlaced, i: number) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img key={`${d.id}${i}`} className={styles.item} data-blend={decoItem(d.id)?.layer === "blend" || undefined}
      src={decoImage(d.id)} alt={decoItem(d.id)?.name ?? ""} draggable={false} style={decoStyle(d, eyes, "stand")}
      onLoad={(ev) => { const t = ev.currentTarget; if (t.naturalWidth) setRatio((r) => (r[d.id] ? r : { ...r, [d.id]: t.naturalHeight / t.naturalWidth })); }}
      onPointerDown={onMove ? (ev) => { ev.preventDefault(); ev.stopPropagation(); (ev.target as HTMLElement).setPointerCapture(ev.pointerId); drag.current = { i, x: ev.clientX, y: ev.clientY, start: d }; onSelect?.(i); } : undefined}
      onPointerMove={onMove ? (ev) => {
        const g = drag.current, w = box.current?.clientWidth;
        if (!g || g.i !== i || !w) return;
        const unit = ((decoItem(d.id)?.group === "tail" ? BODY_EYES : eyes).d * w * z) / 100;
        onMove(i, { ...g.start, x: Math.round(clamp(g.start.x + (ev.clientX - g.x) / unit, -DECO_LIMIT.x, DECO_LIMIT.x)), y: Math.round(clamp(g.start.y + (ev.clientY - g.y) / unit, -DECO_LIMIT.y, DECO_LIMIT.y)) });
      } : undefined}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} />
  );
  const picked = selected != null ? list[selected] : undefined;
  const centerOf = (el: HTMLElement) => { const f = (el.parentElement as HTMLElement).getBoundingClientRect(); return { cx: f.left + f.width / 2, cy: f.top + f.height / 2 }; };
  return (
    <div ref={box} className={styles.stage} onPointerDown={() => onSelect?.(null)}>
      <div className={styles.zoom} style={zoomStyle}>
        {list.map((d, i) => decoItem(d.id)?.layer === "back" ? item(d, i) : null)}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.char} src={stand} alt={alt} draggable={false} />
        {list.map((d, i) => decoItem(d.id)?.layer !== "back" ? item(d, i) : null)}
        {/* 고른 꾸미기의 네모 박스: 그림 뒤에 있는 귀도 맨 위에 그려 손잡이를 잡을 수 있게 한다 */}
        {picked && selected != null && onMove && (
          <span className={styles.frame} style={{ ...decoStyle(picked, eyes, "stand"), aspectRatio: `1 / ${ratio[picked.id] ?? 1}` }}>
            {(["nw", "ne", "sw", "se"] as const).map((c) => (
              <span key={c}>
                {/* 귀퉁이 바깥: 끌면 돌린다 */}
                <span className={styles.rotate} data-c={c} style={{ cursor: ROTATE_CURSOR }} role="slider" aria-label={`${decoItem(picked.id)?.name} 기울기`} aria-valuenow={picked.r} aria-valuemin={DECO_LIMIT.r * -1} aria-valuemax={DECO_LIMIT.r}
                  onPointerDown={(ev) => {
                    ev.preventDefault(); ev.stopPropagation();
                    (ev.target as HTMLElement).setPointerCapture(ev.pointerId);
                    const { cx, cy } = centerOf(ev.currentTarget);
                    turn.current = { i: selected, cx, cy, angle: Math.atan2(ev.clientY - cy, ev.clientX - cx), start: picked };
                  }}
                  onPointerMove={(ev) => {
                    const g = turn.current;
                    if (!g) return;
                    let r = g.start.r + ((Math.atan2(ev.clientY - g.cy, ev.clientX - g.cx) - g.angle) * 180) / Math.PI;
                    r = ((((r + 180) % 360) + 360) % 360) - 180;
                    onMove(g.i, { ...g.start, r: Math.round(clamp(r, -DECO_LIMIT.r, DECO_LIMIT.r)) });
                  }}
                  onPointerUp={() => { turn.current = null; }} onPointerCancel={() => { turn.current = null; }} />
                <span className={styles.handle} data-c={c} role="slider" aria-label={`${decoItem(picked.id)?.name} 크기`} aria-valuenow={picked.s} aria-valuemin={DECO_LIMIT.sMin} aria-valuemax={DECO_LIMIT.sMax}
                  onPointerDown={(ev) => {
                    ev.preventDefault(); ev.stopPropagation();
                    (ev.target as HTMLElement).setPointerCapture(ev.pointerId);
                    const { cx, cy } = centerOf(ev.currentTarget);
                    resize.current = { i: selected, cx, cy, dist: Math.max(4, Math.hypot(ev.clientX - cx, ev.clientY - cy)), start: picked };
                  }}
                  onPointerMove={(ev) => {
                    const g = resize.current;
                    if (!g) return;
                    const k = Math.hypot(ev.clientX - g.cx, ev.clientY - g.cy) / g.dist;
                    onMove(g.i, { ...g.start, s: Math.round(clamp(g.start.s * k, DECO_LIMIT.sMin, DECO_LIMIT.sMax)) });
                  }}
                  onPointerUp={() => { resize.current = null; }} onPointerCancel={() => { resize.current = null; }} />
              </span>
            ))}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * 얼굴 꾸미기 작업대.
 * - 「내 모습 → 꾸미기」(shop 없음): 가진 꾸미기를 8개까지 골라 붙인다(사용자 「내 모습칸에서 언제든 바꿀수잇게」)
 * - 분장실(shop): 모든 꾸미기를 미리 붙여 보며 자리 · 크기 · 기울기를 맞추고, 사면 그 자리에 그대로 붙는다
 *   (2026-12-22 사용자 「여기서 바로 드래그하고 크기 조정해서 붙일수있게 해주는게 좋을거같은데, 얼굴 확대해서」)
 * 같은 꾸미기는 가진 개수만큼 여러 번 붙인다(「같은 스티커를 또사는것도 가능하게해」)
 */
export default function DecoEditor({ stand, name, onSaved, onList, shop = false }: { /** 지금 붙여 둔 모습을 바깥 미리보기에도 알린다(저장 전 편집 포함) */ onList?: (deco: string) => void; stand: string; name: string; onSaved?: (ticket: string) => Promise<void>; shop?: boolean }) {
  const [state, setState] = useState<DecoState | null>(null);
  const [list, setList] = useState<DecoPlaced[]>([]);
  /** 분장실에서 사기 전에 미리 붙여 본 꾸미기들(맨 뒤에 차례로). 2026-12-23 사용자 「여러개 추가해본다음 한번에 결제하는것도 있음 좋겠다」 */
  const [trials, setTrials] = useState<DecoPlaced[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [group, setGroup] = useState<DecoGroup>("sticker");
  const [zoom, setZoom] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  /** 친구 스티커: 만들기 판 열기 · 신고 까닭 고르는 스티커 */
  const [making, setMaking] = useState(false);
  const [reporting, setReporting] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    loadDeco().then((d) => { if (!alive) return; setState(d); setList(decodeDeco(d.wearing)); }).catch((e: Error) => { if (alive) setMessage(e.message); });
    return () => { alive = false; };
  }, []);
  const loaded = !!state;
  useEffect(() => { if (loaded) onList?.(encodeDeco([...list, ...trials])); }, [loaded, list, trials, onList]);
  if (!state) return <p className={`${styles.note} ${shop ? "px-6 py-5" : ""}`}>{message || (shop ? "분장실을 여는 중…" : "꾸미기를 불러오는 중…")}</p>;
  const shown = [...list, ...trials];
  const changed = encodeDeco(list) !== state.wearing;
  const count = (id: string) => state.counts[id] ?? 0;
  const used = (id: string) => list.filter((d) => d.id === id).length;
  const friendOf = new Map(state.market.map((f) => [f.id, f]));
  // 친구 스티커: 분장실은 파는 것 + 내가 만든 것, 「내 모습」은 가진 것 중 내려가지 않은 것
  const items: DecoItem[] = group === "friend"
    ? (shop ? state.market.filter((f) => f.status === "on" || f.mine).map((f) => f.id) : Object.keys(state.counts).filter((id) => isFriendDeco(id) && friendOf.get(id)?.status !== "down"))
        .flatMap((id) => decoItem(id) ?? [])
    : DECO_ITEMS.filter((d) => d.group === group && (count(d.id) > 0 || (shop && !isStampDeco(d.id) && (nightGoodsOpen() || !NIGHT_DECOS.includes(d.id)))));
  const picked = sel !== null ? shown[sel] : null;
  const pickedTrial = sel !== null && sel >= list.length;
  const set = (i: number, d: DecoPlaced) => { if (i >= list.length) setTrials((t) => t.map((x, k) => (k === i - list.length ? d : x))); else setList((l) => l.map((x, k) => (k === i ? d : x))); };
  const full = list.length + trials.length >= DECO_MAX;
  const trialTotal = trials.reduce((sum, t) => sum + (decoItem(t.id)?.price ?? 0), 0);
  function pick(id: string) {
    const d = decoItem(id);
    if (!d || friendOf.get(id)?.status === "down") return;
    setMessage("");
    if (d.group === "tail") setZoom(false); // 얼굴 크게 보기에서는 꼬리가 안 보인다
    if (count(id) > used(id) && !full) { setList((l) => [...l, placeNew(d)]); setSel(list.length); return; }
    if (!shop || isStampDeco(id)) return;
    if (full) { setMessage(`꾸미기는 ${DECO_MAX}개까지 붙일 수 있어요. 하나를 떼거나 빼고 붙여 주세요.`); return; }
    if (friendOf.get(id)?.mine) return;
    if (count(id) + trials.filter((t) => t.id === id).length >= 8) { setMessage("같은 꾸미기는 8개까지 가질 수 있어요."); return; }
    // 미리 붙여 보기: 여러 개를 붙여 보고 한 번에 살 수 있다
    setTrials((t) => [...t, placeNew(d)]);
    setSel(list.length + trials.length);
  }
  async function buy(id: string) {
    setBusy(true); setMessage("");
    try {
      const next = await buyDecoItem(id);
      setState(next);
      const k = trials.findIndex((t) => t.id === id);
      if (k >= 0) {
        setList((l) => [...l, trials[k]]); setTrials((t) => t.filter((_, i) => i !== k)); setSel(null);
        setMessage(`${decoItem(id)?.name}을(를) 사서 붙였어요. 「꾸미기 저장」을 누르면 마을에서 모두에게 보여요.`);
      } else setMessage(`${decoItem(id)?.name}을(를) 샀어요. 눌러서 얼굴에 붙여 보세요.`);
    } catch (e) { setMessage(e instanceof Error ? e.message : "사지 못했어요."); }
    finally { setBusy(false); }
  }
  /** 미리 붙인 것을 차례로 모두 산다. 중간에 막히면 산 것까지만 붙이고 나머지는 미리 붙인 채로 둔다 */
  async function buyAll() {
    setBusy(true); setMessage(""); setSel(null);
    const bought: DecoPlaced[] = [];
    let fail = "";
    for (const t of trials) {
      try { setState(await buyDecoItem(t.id)); bought.push(t); }
      catch (e) { fail = e instanceof Error ? e.message : "사지 못했어요."; break; }
    }
    setList((l) => [...l, ...bought]);
    setTrials((t) => t.filter((x) => !bought.includes(x)));
    setMessage(fail ? `${bought.length}개를 사서 붙였어요. 나머지는 사지 못했어요: ${fail}` : `${bought.length}개를 사서 붙였어요. 「꾸미기 저장」을 누르면 마을에서 모두에게 보여요.`);
    setBusy(false);
  }
  async function friendAct(id: string, act: () => Promise<DecoState>, done: string) {
    setBusy(true); setMessage("");
    try {
      const next = await act();
      setState(next); setReporting(null);
      if (next.market.find((f) => f.id === id)?.status !== "on") { setList((l) => l.filter((d) => d.id !== id)); setTrials((t) => t.filter((d) => d.id !== id)); setSel(null); }
      setMessage(done);
    } catch (e) { setMessage(e instanceof Error ? e.message : "하지 못했어요."); }
    finally { setBusy(false); }
  }
  async function save() {
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/space/deco", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "wear", deco: encodeDeco(list) }) });
      const d = await r.json().catch(() => null);
      if (!r.ok || !d?.deco) throw Error(typeof d?.message === "string" ? d.message : "꾸미기를 저장하지 못했어요.");
      setState((s) => asState(d.deco as DecoState, s));
      // 새 입장권으로 다시 들어가 마을의 모두에게 바로 보이게 한다(칭호 · 날개와 같은 길)
      if (onSaved) {
        const j = await fetch("/api/space/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(joinPayload()) });
        const t = await j.json().catch(() => null);
        if (!j.ok || typeof t?.ticket !== "string") throw Error("저장했지만 마을에 바로 보이지 않았어요. 마을에 다시 들어오면 보여요.");
        await onSaved(t.ticket);
      }
      setMessage("저장했어요. 마을에서 모두에게 보여요.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "꾸미기를 저장하지 못했어요."); }
    finally { setBusy(false); }
  }
  const trialItem = pickedTrial && picked ? decoItem(picked.id) : null;
  /** 친구 스티커 칸의 아래쪽: 만든 사람 · 팔린 수, 사기 · 신고 · 내리기 */
  const friendCell = (f: FriendDeco, have: number) => (
    <>
      <span className={styles.small}>{f.mine ? `내가 만듦, ${f.sales}개 팔림, 받은 👣 ${f.earned ?? 0}` : `${f.maker}, ${f.sales}개 팔림`}</span>
      {f.status === "down" && <span className={styles.have}>내려감</span>}
      {shop && f.status === "on" && !f.mine && state.shop &&
        <button type="button" className={styles.buy} disabled={busy || state.balance < f.price || have >= 8} onClick={() => void buy(f.id)}>{have ? `👣 ${f.price}, 하나 더` : `👣 ${f.price}`}</button>}
      {shop && f.status === "on" && f.mine &&
        <button type="button" className={styles.danger} disabled={busy} onClick={() => { if (window.confirm(`「${f.name}」를 내릴까요? 상점에서 빠지고, 붙인 친구들 얼굴에서도 떼어져요.`)) void friendAct(f.id, () => downDeco(f.id), "스티커를 내렸어요."); }}>내리기</button>}
      {shop && f.status === "on" && !f.mine && f.reports !== undefined &&
        <button type="button" className={styles.danger} disabled={busy} onClick={() => { if (window.confirm(`관리자로 「${f.name}」를 내릴까요? 그림 파일도 지워요.`)) void friendAct(f.id, () => downDeco(f.id), "관리자로 내렸어요."); }}>신고 {f.reports}, 내리기</button>}
      {shop && f.status === "on" && !f.mine && (f.reported
        ? <span className={styles.small}>신고함</span>
        : reporting === f.id
          ? <span className={styles.reasons} role="group" aria-label={`${f.name} 신고 이유`}>
              {REPORT_REASONS.map(([k, label]) => <button key={k} type="button" disabled={busy} onClick={() => void friendAct(f.id, () => reportDeco(f.id, k), "신고했어요. 친구 3명이 신고하면 바로 내려가요.")}>{label}</button>)}
              <button type="button" onClick={() => setReporting(null)}>그만두기</button>
            </span>
          : <button type="button" className={styles.link} onClick={() => setReporting(f.id)}>신고</button>)}
    </>
  );
  return (
    <div className={`${styles.editor} ${shop ? "px-6 py-5" : ""}`}>
      {shop && <p className={styles.note}>내 발자국 👣 {state.balance}개, 꾸미기를 눌러 얼굴에 미리 붙여 보고, 자리, 크기, 기울기를 맞춘 뒤 사면 그 자리에 붙어요. 여러 개를 붙여 보고 아래에서 한 번에 살 수도 있어요.</p>}
      <DecoStage stand={stand} list={shown} selected={sel} onSelect={setSel} onMove={set} zoom={zoom} alt={`${name} 꾸민 모습`} />
      <div className={styles.actions}>
        <button type="button" aria-pressed={zoom} onClick={() => setZoom((v) => !v)}>{zoom ? "🧍 전체 보기" : "🔍 얼굴 크게"}</button>
      </div>
      <p className={styles.note}>끌어서 옮기고, 누르면 생기는 네모의 귀퉁이 점을 끌어 크기를, 귀퉁이 점 조금 바깥을 끌어 기울기를 바꿔요. 앞모습에서 보이고, 뒷모습에서는 귀, 모자, 꼬리만 보여요. 옆모습에서는 꼬리만 보이고, 춤출 때는 모두 숨겨져요. 귀와 모자는 캐릭터를 바꿔도 머리 높이에 맞춰 붙어요.</p>
      {picked && sel !== null && (
        <div className={styles.tools} role="group" aria-label={`${decoItem(picked.id)?.name} 고치기`}>
          <label>크기<input type="range" min={DECO_LIMIT.sMin} max={DECO_LIMIT.sMax} value={picked.s} onChange={(e) => set(sel, { ...picked, s: Number(e.target.value) })} /></label>
          <label>기울기<input type="range" min={-DECO_LIMIT.r} max={DECO_LIMIT.r} value={picked.r} onChange={(e) => set(sel, { ...picked, r: Number(e.target.value) })} /></label>
          {pickedTrial && trialItem
            ? <>
                {state.shop && <button type="button" className={styles.save} disabled={busy || state.balance < trialItem.price} onClick={() => void buy(trialItem.id)}>{busy ? "…" : `👣 ${trialItem.price} 사서 붙이기`}</button>}
                <button type="button" onClick={() => { setTrials((t) => t.filter((_, k) => k !== sel - list.length)); setSel(null); }}>빼기</button>
              </>
            : <button type="button" className={styles.danger} onClick={() => { setList((l) => l.filter((_, k) => k !== sel)); setSel(null); }}>🗑️ 떼기</button>}
        </div>
      )}
      {/* 2026-12-23 사용자 「내 스티커 그려서 팔기가 친구스티커에만 있네, 별도로 위에 빼야할거같은데」: 어느 탭에서나 보이게 탭 위에 둔다 */}
      {shop && state.shop && (making
        ? <StickerMaker onClose={() => setMaking(false)} onDone={({ id, deco }) => {
            if (deco) setState((s) => asState(deco as DecoState, s));
            setMaking(false); setGroup("friend");
            setMessage(`「${decoItem(id)?.name ?? "내 스티커"}」를 올렸어요. 이제 친구들이 살 수 있고, 나도 하나 가졌어요.`);
          }} />
        : <div className={styles.friendBar}>
            <button type="button" className={styles.buy} onClick={() => setMaking(true)}>✏️ 내 스티커 그려서 팔기</button>
            <span className={styles.small}>팔릴 때마다 값의 절반이 내 발자국으로</span>
          </div>)}
      <div className={styles.groups} role="group" aria-label="꾸미기 종류">
        {DECO_GROUPS.filter((g) => !shop || g.id !== "tail").map((g) => <button key={g.id} type="button" aria-pressed={group === g.id} onClick={() => setGroup(g.id)}>{g.name}</button>)}
      </div>
      {items.length ? (
        <div className={styles.grid}>
          {items.map((d) => {
            const have = count(d.id), on = used(d.id), f = friendOf.get(d.id);
            return (
              <div key={d.id} className={styles.cell} data-peek={trials.some((t) => t.id === d.id) || undefined}>
                <button type="button" className={styles.peek} title={have > on ? `${d.name} 붙이기` : `${d.name} 미리 붙여 보기`} disabled={!shop && (have <= on || full)} onClick={() => pick(d.id)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={decoImage(d.id)} alt="" draggable={false} onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} /><span>{d.name}</span>
                </button>
                {have > 0 && <span className={styles.have}>{on} / {have}개 붙임</span>}
                {f ? friendCell(f, have) : isStampDeco(d.id) ? (shop && <span className={styles.have}>골목 단골 도장</span>) : shop && (state.shop
                  ? <button type="button" className={styles.buy} disabled={busy || state.balance < d.price || have >= 8} onClick={() => void buy(d.id)}>{have ? `👣 ${d.price}, 하나 더` : `👣 ${d.price}`}</button>
                  : <span className={styles.have}>👣 {d.price}</span>)}
              </div>
            );
          })}
        </div>
      ) : <p className={styles.note}>{group === "friend"
          ? (shop ? "아직 친구가 올린 스티커가 없어요. 첫 스티커를 그려 올려 보세요!" : "아직 가진 친구 스티커가 없어요. 크리에이터 스튜디오 💄 분장실에서 살 수 있어요.")
          : group === "tail" ? "아직 가진 꼬리가 없어요. 골목 가게에서 단골 도장을 모으면 두 번째 도장판에서 받아요."
          : "이 종류는 아직 가진 게 없어요. 크리에이터 스튜디오 💄 분장실에서 발자국으로 살 수 있어요."}</p>}
      <p className={styles.note}>{list.length} / {DECO_MAX}개 붙임{trials.length ? `, 미리 붙여 본 ${trials.length}개는 사야 남아요` : ""}</p>
      {shop && state.shop && trials.length > 0 && (
        <div className={styles.cart} role="group" aria-label="미리 붙인 꾸미기 한 번에 사기">
          <span>{trials.map((t) => decoItem(t.id)?.name).join(", ")}</span>
          <button type="button" className={styles.save} disabled={busy || state.balance < trialTotal} onClick={() => void buyAll()}>{busy ? "사는 중…" : `👣 ${trialTotal}, ${trials.length}개 한 번에 사기`}</button>
          <button type="button" disabled={busy} onClick={() => { setTrials([]); setSel(null); }}>모두 빼기</button>
          {state.balance < trialTotal && <span className={styles.small}>발자국이 {trialTotal - state.balance}개 모자라요. 몇 개를 빼 주세요.</span>}
        </div>
      )}
      <div className={styles.actions}>
        {list.length > 0 && <button type="button" disabled={busy} onClick={() => { setList([]); setSel(null); }}>모두 떼기</button>}
        <button type="button" className={styles.save} disabled={busy || !changed} onClick={() => void save()}>{busy ? "저장 중…" : "꾸미기 저장"}</button>
      </div>
      {message && <p role="status" className={styles.note}>{message}</p>}
    </div>
  );
}

/** 크리에이터 스튜디오 💄 분장실: 꾸미기를 발자국으로 사고(질문지 「모두 발자국」 — 얼굴 10 · 모자 · 귀 30) 그 자리에서 바로 붙인다 */
export function DressShop({ stand, name = "내", onSaved }: { stand?: string; name?: string; onSaved?: (ticket: string) => Promise<void> }) {
  if (!stand) return <p className={`${styles.note} px-6 py-5`}>캐릭터 그림을 불러오는 중이에요. 잠시 뒤 다시 열어 주세요.</p>;
  return <DecoEditor stand={stand} name={name} onSaved={onSaved} shop />;
}
