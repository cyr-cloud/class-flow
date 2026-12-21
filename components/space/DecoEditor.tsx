"use client";

import { useEffect, useRef, useState } from "react";
import { DECO_GROUPS, DECO_ITEMS, DECO_LIMIT, DECO_MAX, decodeDeco, decoImage, decoItem, encodeDeco, placeNew, type DecoGroup, type DecoPlaced } from "@/lib/space/decoList";
import { decoStyle, useStandEyes } from "./DecoLayer";
import { joinPayload } from "@/lib/space/petTest";
import styles from "./DecoEditor.module.css";

export interface DecoState { balance: number; owned: string[]; wearing: string; shop: boolean }

async function decoApi(body: object): Promise<DecoState> {
  const r = await fetch("/api/space/deco", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d?.deco) throw Error(typeof d?.message === "string" ? d.message : "꾸미기를 불러오지 못했어요.");
  return d.deco as DecoState;
}
export const loadDeco = () => decoApi({});
export const buyDecoItem = (id: string) => decoApi({ do: "buy", id });

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** 꾸민 모습 미리보기(분장실 상점 · 내 모습 편집 공용). 그림 위 꾸미기를 끌어 옮길 수 있다 */
export function DecoStage({ stand, list, selected, onSelect, onMove, alt }: { stand: string; list: readonly DecoPlaced[]; selected?: number | null; onSelect?: (i: number | null) => void; onMove?: (i: number, d: DecoPlaced) => void; alt: string }) {
  const eyes = useStandEyes(stand);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ i: number; x: number; y: number; start: DecoPlaced } | null>(null);
  // 크기 손잡이(2026-12-22 사용자 「클릭하면 네모박스 생기면서 드래그해서 줄일수있게」): 가운데에서 손가락까지 거리의 비율만큼 키우고 줄인다
  const resize = useRef<{ i: number; cx: number; cy: number; dist: number; start: DecoPlaced } | null>(null);
  const [ratio, setRatio] = useState<Record<string, number>>({});
  const item = (d: DecoPlaced, i: number) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img key={`${d.id}${i}`} className={styles.item} data-blend={decoItem(d.id)?.layer === "blend" || undefined}
      src={decoImage(d.id)} alt={decoItem(d.id)?.name ?? ""} draggable={false} style={decoStyle(d, eyes, "stand")}
      onLoad={(e) => { const t = e.currentTarget; if (t.naturalWidth) setRatio((r) => (r[d.id] ? r : { ...r, [d.id]: t.naturalHeight / t.naturalWidth })); }}
      onPointerDown={onMove ? (e) => { e.preventDefault(); e.stopPropagation(); (e.target as HTMLElement).setPointerCapture(e.pointerId); drag.current = { i, x: e.clientX, y: e.clientY, start: d }; onSelect?.(i); } : undefined}
      onPointerMove={onMove ? (e) => {
        const g = drag.current, w = box.current?.clientWidth;
        if (!g || g.i !== i || !w) return;
        const unit = (eyes.d * w) / 100;
        onMove(i, { ...g.start, x: Math.round(clamp(g.start.x + (e.clientX - g.x) / unit, -DECO_LIMIT.x, DECO_LIMIT.x)), y: Math.round(clamp(g.start.y + (e.clientY - g.y) / unit, -DECO_LIMIT.y, DECO_LIMIT.y)) });
      } : undefined}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} />
  );
  const picked = selected != null ? list[selected] : undefined;
  return (
    <div ref={box} className={styles.stage} onPointerDown={() => onSelect?.(null)}>
      {list.map((d, i) => decoItem(d.id)?.layer === "back" ? item(d, i) : null)}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.char} src={stand} alt={alt} draggable={false} />
      {list.map((d, i) => decoItem(d.id)?.layer !== "back" ? item(d, i) : null)}
      {/* 고른 꾸미기의 네모 박스: 그림 뒤에 있는 귀도 맨 위에 그려 손잡이를 잡을 수 있게 한다 */}
      {picked && selected != null && onMove && (
        <span className={styles.frame} style={{ ...decoStyle(picked, eyes, "stand"), aspectRatio: `1 / ${ratio[picked.id] ?? 1}` }}>
          {(["nw", "ne", "sw", "se"] as const).map((c) => (
            <span key={c} className={styles.handle} data-c={c} role="slider" aria-label={`${decoItem(picked.id)?.name} 크기`} aria-valuenow={picked.s} aria-valuemin={DECO_LIMIT.sMin} aria-valuemax={DECO_LIMIT.sMax}
              onPointerDown={(e) => {
                e.preventDefault(); e.stopPropagation();
                (e.target as HTMLElement).setPointerCapture(e.pointerId);
                const f = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
                const cx = f.left + f.width / 2, cy = f.top + f.height / 2;
                resize.current = { i: selected, cx, cy, dist: Math.max(4, Math.hypot(e.clientX - cx, e.clientY - cy)), start: picked };
              }}
              onPointerMove={(e) => {
                const g = resize.current;
                if (!g) return;
                const k = Math.hypot(e.clientX - g.cx, e.clientY - g.cy) / g.dist;
                onMove(g.i, { ...g.start, s: Math.round(clamp(g.start.s * k, DECO_LIMIT.sMin, DECO_LIMIT.sMax)) });
              }}
              onPointerUp={() => { resize.current = null; }} onPointerCancel={() => { resize.current = null; }} />
          ))}
        </span>
      )}
    </div>
  );
}

/** 「내 모습 → 꾸미기」: 가진 꾸미기를 8개까지 골라 원하는 자리에 붙인다(사용자 「내 모습칸에서 언제든 바꿀수잇게」) */
export default function DecoEditor({ stand, name, onSaved }: { stand: string; name: string; onSaved: (ticket: string) => Promise<void> }) {
  const [state, setState] = useState<DecoState | null>(null);
  const [list, setList] = useState<DecoPlaced[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [group, setGroup] = useState<DecoGroup>("sticker");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let alive = true;
    loadDeco().then((d) => { if (!alive) return; setState(d); setList(decodeDeco(d.wearing)); }).catch((e: Error) => { if (alive) setMessage(e.message); });
    return () => { alive = false; };
  }, []);
  if (!state) return <p className={styles.note}>{message || "꾸미기를 불러오는 중…"}</p>;
  const changed = encodeDeco(list) !== state.wearing;
  const owned = DECO_ITEMS.filter((d) => state.owned.includes(d.id) && d.group === group);
  const picked = sel !== null ? list[sel] : null;
  const set = (i: number, d: DecoPlaced) => setList((l) => l.map((x, k) => (k === i ? d : x)));
  async function save() {
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/space/deco", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "wear", deco: encodeDeco(list) }) });
      const d = await r.json().catch(() => null);
      if (!r.ok || !d?.deco) throw Error(typeof d?.message === "string" ? d.message : "꾸미기를 저장하지 못했어요.");
      setState(d.deco as DecoState);
      // 새 입장권으로 다시 들어가 마을의 모두에게 바로 보이게 한다(칭호 · 날개와 같은 길)
      const j = await fetch("/api/space/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(joinPayload()) });
      const t = await j.json().catch(() => null);
      if (!j.ok || typeof t?.ticket !== "string") throw Error("저장했지만 마을에 바로 보이지 않았어요. 마을에 다시 들어오면 보여요.");
      await onSaved(t.ticket);
      setMessage("저장했어요. 마을에서 모두에게 보여요.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "꾸미기를 저장하지 못했어요."); }
    finally { setBusy(false); }
  }
  return (
    <div className={styles.editor}>
      <DecoStage stand={stand} list={list} selected={sel} onSelect={setSel} onMove={set} alt={`${name} 꾸민 모습`} />
      <p className={styles.note}>꾸미기를 끌어서 옮기고, 누르면 생기는 네모의 귀퉁이를 끌어 크기를 바꿔요. 앞모습(서기 · 앞으로 걷기 · 앉기)에서만 보이고, 옆 · 뒷모습과 춤출 때는 숨겨져요.</p>
      {picked && sel !== null && (
        <div className={styles.tools} role="group" aria-label={`${decoItem(picked.id)?.name} 고치기`}>
          <label>크기<input type="range" min={DECO_LIMIT.sMin} max={DECO_LIMIT.sMax} value={picked.s} onChange={(e) => set(sel, { ...picked, s: Number(e.target.value) })} /></label>
          <label>기울기<input type="range" min={-DECO_LIMIT.r} max={DECO_LIMIT.r} value={picked.r} onChange={(e) => set(sel, { ...picked, r: Number(e.target.value) })} /></label>
          <button type="button" onClick={() => { setList((l) => l.filter((_, k) => k !== sel)); setSel(null); }}>떼기</button>
        </div>
      )}
      <div className={styles.groups} role="group" aria-label="꾸미기 종류">
        {DECO_GROUPS.map((g) => <button key={g.id} type="button" aria-pressed={group === g.id} onClick={() => setGroup(g.id)}>{g.name}</button>)}
      </div>
      {owned.length ? (
        <div className={styles.grid}>
          {owned.map((d) => (
            <button key={d.id} type="button" disabled={list.length >= DECO_MAX} title={d.name} onClick={() => { setList((l) => [...l, placeNew(d)]); setSel(list.length); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={decoImage(d.id)} alt="" draggable={false} /><span>{d.name}</span>
            </button>
          ))}
        </div>
      ) : <p className={styles.note}>이 종류는 아직 가진 게 없어요. 크리에이터 스튜디오 💄 분장실에서 발자국으로 살 수 있어요.</p>}
      <p className={styles.note}>{list.length} / {DECO_MAX}개 붙임</p>
      <div className={styles.actions}>
        {list.length > 0 && <button type="button" disabled={busy} onClick={() => { setList([]); setSel(null); }}>모두 떼기</button>}
        <button type="button" className={styles.save} disabled={busy || !changed} onClick={() => void save()}>{busy ? "저장 중…" : "꾸미기 저장"}</button>
      </div>
      {message && <p role="status" className={styles.note}>{message}</p>}
    </div>
  );
}

/** 크리에이터 스튜디오 💄 분장실: 꾸미기를 발자국으로 산다(질문지 「모두 발자국」 — 얼굴 10 · 모자 · 귀 30). 붙이기는 「내 모습 → 꾸미기」 */
export function DressShop({ stand }: { stand?: string }) {
  const [state, setState] = useState<DecoState | null>(null);
  const [group, setGroup] = useState<DecoGroup>("sticker");
  const [peek, setPeek] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let alive = true;
    loadDeco().then((d) => { if (alive) setState(d); }).catch((e: Error) => { if (alive) setMessage(e.message); });
    return () => { alive = false; };
  }, []);
  if (!state) return <p className={`${styles.note} px-6 py-5`}>{message || "분장실을 여는 중…"}</p>;
  const items = DECO_ITEMS.filter((d) => d.group === group);
  const tryOn = peek ? decoItem(peek) : null;
  async function buy(id: string) {
    setBusy(id); setMessage("");
    try { setState(await buyDecoItem(id)); setMessage(`${decoItem(id)?.name}을(를) 샀어요! 「내 모습 → 꾸미기」에서 붙여 보세요.`); }
    catch (e) { setMessage(e instanceof Error ? e.message : "사지 못했어요."); }
    finally { setBusy(null); }
  }
  return (
    <div className={`${styles.editor} px-6 py-5`}>
      <p className={styles.note}>내 발자국 👣 {state.balance}개 · 산 꾸미기는 「내 모습 → 꾸미기」에서 원하는 자리에 붙여요. 앞모습(서기 · 앞으로 걷기 · 앉기)에서만 보여요.</p>
      {stand && <DecoStage stand={stand} list={tryOn ? [placeNew(tryOn)] : []} alt="미리 걸쳐 본 모습" />}
      <div className={styles.groups} role="group" aria-label="꾸미기 종류">
        {DECO_GROUPS.map((g) => <button key={g.id} type="button" aria-pressed={group === g.id} onClick={() => setGroup(g.id)}>{g.name}</button>)}
      </div>
      <div className={styles.grid}>
        {items.map((d) => {
          const have = state.owned.includes(d.id);
          return (
            <div key={d.id} className={styles.cell} data-peek={peek === d.id || undefined}>
              <button type="button" className={styles.peek} title={`${d.name} 미리 보기`} onClick={() => setPeek(d.id)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={decoImage(d.id)} alt="" draggable={false} /><span>{d.name}</span>
              </button>
              {have ? <span className={styles.have}>가짐</span> : state.shop
                ? <button type="button" className={styles.buy} disabled={!!busy || state.balance < d.price} onClick={() => void buy(d.id)}>{busy === d.id ? "…" : `👣 ${d.price}`}</button>
                : <span className={styles.have}>👣 {d.price}</span>}
            </div>
          );
        })}
      </div>
      {message && <p role="status" className={styles.note}>{message}</p>}
    </div>
  );
}
