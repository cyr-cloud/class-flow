"use client";

import { useEffect, useRef, useState } from "react";
import { DECO_GROUPS, DECO_ITEMS, DECO_LIMIT, DECO_MAX, decodeDeco, decoImage, decoItem, encodeDeco, placeNew, type DecoGroup, type DecoPlaced } from "@/lib/space/decoList";
import { eyesFor } from "@/lib/space/decoEyes";
import { decoStyle, useStandEyes } from "./DecoLayer";
import { joinPayload } from "@/lib/space/petTest";
import styles from "./DecoEditor.module.css";

/** counts: 같은 꾸미기를 몇 개 가졌는지(2026-12-22 「같은 스티커를 또사는것도 가능하게해」) */
export interface DecoState { balance: number; owned: string[]; counts: Record<string, number>; wearing: string; shop: boolean }

async function decoApi(body: object): Promise<DecoState> {
  const r = await fetch("/api/space/deco", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d?.deco) throw Error(typeof d?.message === "string" ? d.message : "꾸미기를 불러오지 못했어요.");
  const s = d.deco as DecoState;
  return { ...s, counts: s.counts ?? Object.fromEntries(s.owned.map((id) => [id, 1])) };
}
export const loadDeco = () => decoApi({});
export const buyDecoItem = (id: string) => decoApi({ do: "buy", id });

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
        const unit = (eyes.d * w * z) / 100;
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
export default function DecoEditor({ stand, name, onSaved, shop = false }: { stand: string; name: string; onSaved?: (ticket: string) => Promise<void>; shop?: boolean }) {
  const [state, setState] = useState<DecoState | null>(null);
  const [list, setList] = useState<DecoPlaced[]>([]);
  /** 분장실에서 사기 전에 미리 붙여 본 꾸미기(맨 뒤에 하나) */
  const [trial, setTrial] = useState<DecoPlaced | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [group, setGroup] = useState<DecoGroup>("sticker");
  const [zoom, setZoom] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let alive = true;
    loadDeco().then((d) => { if (!alive) return; setState(d); setList(decodeDeco(d.wearing)); }).catch((e: Error) => { if (alive) setMessage(e.message); });
    return () => { alive = false; };
  }, []);
  if (!state) return <p className={`${styles.note} ${shop ? "px-6 py-5" : ""}`}>{message || (shop ? "분장실을 여는 중…" : "꾸미기를 불러오는 중…")}</p>;
  const shown = trial ? [...list, trial] : list;
  const changed = encodeDeco(list) !== state.wearing;
  const count = (id: string) => state.counts[id] ?? 0;
  const used = (id: string) => list.filter((d) => d.id === id).length;
  const items = DECO_ITEMS.filter((d) => d.group === group && (shop || count(d.id) > 0));
  const picked = sel !== null ? shown[sel] : null;
  const pickedTrial = !!trial && sel === list.length;
  const set = (i: number, d: DecoPlaced) => { if (trial && i === list.length) setTrial(d); else setList((l) => l.map((x, k) => (k === i ? d : x))); };
  const full = list.length >= DECO_MAX;
  function pick(id: string) {
    const d = decoItem(id);
    if (!d) return;
    setMessage("");
    if (count(id) > used(id) && !full) { setTrial(null); setList((l) => [...l, placeNew(d)]); setSel(list.length); return; }
    if (!shop) return;
    if (full) { setMessage(`꾸미기는 ${DECO_MAX}개까지 붙일 수 있어요. 하나를 떼고 붙여 주세요.`); return; }
    // 미리 붙여 보기: 같은 꾸미기를 다시 누르면 그 자리 그대로 둔다
    setTrial((t) => (t?.id === id ? t : placeNew(d)));
    setSel(list.length);
  }
  async function buy(id: string) {
    setBusy(true); setMessage("");
    try {
      const next = await buyDecoItem(id);
      setState(next);
      if (trial?.id === id && list.length < DECO_MAX) {
        setList((l) => [...l, trial]); setTrial(null); setSel(list.length);
        setMessage(`${decoItem(id)?.name}을(를) 사서 붙였어요. 「꾸미기 저장」을 누르면 마을에서 모두에게 보여요.`);
      } else setMessage(`${decoItem(id)?.name}을(를) 샀어요. 눌러서 얼굴에 붙여 보세요.`);
    } catch (e) { setMessage(e instanceof Error ? e.message : "사지 못했어요."); }
    finally { setBusy(false); }
  }
  async function save() {
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/space/deco", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "wear", deco: encodeDeco(list) }) });
      const d = await r.json().catch(() => null);
      if (!r.ok || !d?.deco) throw Error(typeof d?.message === "string" ? d.message : "꾸미기를 저장하지 못했어요.");
      setState((s) => ({ ...(d.deco as DecoState), counts: (d.deco as DecoState).counts ?? s?.counts ?? {} }));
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
  const trialItem = trial ? decoItem(trial.id) : null;
  return (
    <div className={`${styles.editor} ${shop ? "px-6 py-5" : ""}`}>
      {shop && <p className={styles.note}>내 발자국 👣 {state.balance}개 · 꾸미기를 눌러 얼굴에 미리 붙여 보고, 자리 · 크기 · 기울기를 맞춘 뒤 사면 그 자리에 붙어요.</p>}
      <DecoStage stand={stand} list={shown} selected={sel} onSelect={setSel} onMove={set} zoom={zoom} alt={`${name} 꾸민 모습`} />
      <div className={styles.actions}>
        <button type="button" aria-pressed={zoom} onClick={() => setZoom((v) => !v)}>{zoom ? "🧍 전체 보기" : "🔍 얼굴 크게"}</button>
      </div>
      <p className={styles.note}>끌어서 옮기고, 누르면 생기는 네모의 귀퉁이 점을 끌어 크기를, 귀퉁이 점 조금 바깥을 끌어 기울기를 바꿔요. 앞모습(서기 · 앞으로 걷기 · 앉기)에서만 보이고, 옆 · 뒷모습과 춤출 때는 숨겨져요.</p>
      {picked && sel !== null && (
        <div className={styles.tools} role="group" aria-label={`${decoItem(picked.id)?.name} 고치기`}>
          <label>크기<input type="range" min={DECO_LIMIT.sMin} max={DECO_LIMIT.sMax} value={picked.s} onChange={(e) => set(sel, { ...picked, s: Number(e.target.value) })} /></label>
          <label>기울기<input type="range" min={-DECO_LIMIT.r} max={DECO_LIMIT.r} value={picked.r} onChange={(e) => set(sel, { ...picked, r: Number(e.target.value) })} /></label>
          {pickedTrial && trialItem
            ? <>
                {state.shop && <button type="button" className={styles.save} disabled={busy || state.balance < trialItem.price} onClick={() => void buy(trialItem.id)}>{busy ? "…" : `👣 ${trialItem.price} 사서 붙이기`}</button>}
                <button type="button" onClick={() => { setTrial(null); setSel(null); }}>빼기</button>
              </>
            : <button type="button" onClick={() => { setList((l) => l.filter((_, k) => k !== sel)); setSel(null); }}>떼기</button>}
        </div>
      )}
      <div className={styles.groups} role="group" aria-label="꾸미기 종류">
        {DECO_GROUPS.map((g) => <button key={g.id} type="button" aria-pressed={group === g.id} onClick={() => setGroup(g.id)}>{g.name}</button>)}
      </div>
      {items.length ? (
        <div className={styles.grid}>
          {items.map((d) => {
            const have = count(d.id), on = used(d.id);
            return (
              <div key={d.id} className={styles.cell} data-peek={trial?.id === d.id || undefined}>
                <button type="button" className={styles.peek} title={have > on ? `${d.name} 붙이기` : `${d.name} 미리 붙여 보기`} disabled={!shop && (have <= on || full)} onClick={() => pick(d.id)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={decoImage(d.id)} alt="" draggable={false} /><span>{d.name}</span>
                </button>
                {have > 0 && <span className={styles.have}>{on} / {have}개 붙임</span>}
                {shop && (state.shop
                  ? <button type="button" className={styles.buy} disabled={busy || state.balance < d.price || have >= 8} onClick={() => void buy(d.id)}>{have ? `👣 ${d.price} · 하나 더` : `👣 ${d.price}`}</button>
                  : <span className={styles.have}>👣 {d.price}</span>)}
              </div>
            );
          })}
        </div>
      ) : <p className={styles.note}>이 종류는 아직 가진 게 없어요. 크리에이터 스튜디오 💄 분장실에서 발자국으로 살 수 있어요.</p>}
      <p className={styles.note}>{list.length} / {DECO_MAX}개 붙임{trial ? " · 미리 붙여 본 1개는 사야 남아요" : ""}</p>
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
