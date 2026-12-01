"use client";

// 마을 안에서 내 모습 바꾸기 (GAME-40). 아래에서 올라오는 창에서 닉네임·캐릭터·의상을 고른다.

import { useEffect, useRef, useState } from "react";
import { COLLECTIONS, XMAS } from "@/lib/characters/model";
import { tellProfileChanged } from "@/lib/characters/mine";
import { checkNickname, NICKNAME_MAX } from "@/lib/profile/nickname";
import type { ClosetItem } from "@/lib/space/store";
import styles from "./SpaceRoom.module.css";

export interface Mine { name: string; char: number; costume: string }

async function post(path: string, body: unknown): Promise<Record<string, unknown>> {
  const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof data?.message === "string" ? data.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return data ?? {};
}

export default function LookDialog({ mine, onSaved, onClose }: { mine: Mine; onSaved: (ticket: string) => Promise<void>; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const now = useRef<HTMLButtonElement>(null);
  const [items, setItems] = useState<ClosetItem[] | null>(null);
  const [name, setName] = useState(mine.name);
  const [char, setChar] = useState(mine.char);
  const [on, setOn] = useState<Record<number, boolean>>({});
  const [col, setCol] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  useEffect(() => {
    let alive = true;
    post("/api/space/closet", {})
      .then((d) => {
        if (!alive) return;
        const list = d.items as ClosetItem[];
        setItems(list);
        setCol(list.find((c) => c.id === mine.char)?.col ?? list[0]?.col ?? "");
      })
      .catch((e: Error) => { if (alive) setMessage(e.message); });
    return () => { alive = false; };
  }, [mine.char]);
  useEffect(() => { now.current?.scrollIntoView({ block: "nearest" }); }, [items, col]);

  const cols = COLLECTIONS.map((c) => c.name).filter((n) => items?.some((c) => c.col === n));
  const picked = items?.find((c) => c.id === char);
  const wears = (c: ClosetItem) => !!c.xmas && (on[c.id] ?? c.wearing);
  const costume = picked && wears(picked) ? XMAS : "";
  const changed = name.trim() !== mine.name || char !== mine.char || (!!picked && costume !== mine.costume);

  async function save() {
    if (!picked || busy) return;
    const checked = name.trim() === mine.name ? null : checkNickname(name);
    if (checked && !checked.ok) { setMessage(checked.message); return; }
    setBusy(true);
    setMessage("");
    try {
      // 이미 쓰던 값은 다시 저장하지 않는다
      if (checked?.ok) await post("/api/profile/nickname", { nickname: checked.value });
      if (char !== mine.char) await post("/api/characters/avatar", { id: char });
      if (picked.xmas && wears(picked) !== picked.wearing) await post("/api/characters/wear", { id: char, on: wears(picked) });
      const { ticket } = await post("/api/space/join", {});
      tellProfileChanged();
      await onSaved(ticket as string);
      ref.current?.close();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "바꾸지 못했어요.");
      setBusy(false);
    }
  }

  return (
    <dialog ref={ref} className={styles.look} aria-label="내 모습 바꾸기" onClose={onClose} onPointerDown={(e) => { e.stopPropagation(); if (e.target === ref.current) ref.current?.close(); }}>
      <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <div className={styles.lookTop}>
          <h2>내 모습 바꾸기</h2>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()}>✕</button>
        </div>
        <div className={styles.lookBody}>
          <div className={styles.lookMe}>
            <div className={styles.lookStage}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {picked && <img src={wears(picked) ? picked.xmas : picked.image} alt={`${picked.name} 모습`} draggable={false} />}
            </div>
            <b>{picked?.name ?? " "}</b>
            {picked?.xmas && (
              <div className={styles.lookWear} role="group" aria-label="입을 옷">
                <button type="button" aria-pressed={!wears(picked)} onClick={() => setOn((o) => ({ ...o, [picked.id]: false }))}>기본 옷</button>
                <button type="button" aria-pressed={wears(picked)} onClick={() => setOn((o) => ({ ...o, [picked.id]: true }))}>🎄 크리스마스</button>
              </div>
            )}
          </div>
          <div className={styles.lookPick}>
            <label>닉네임
              <input value={name} maxLength={NICKNAME_MAX} autoComplete="nickname" disabled={busy} onChange={(e) => setName(e.target.value)} />
              <small>갤러리와 댓글에도 이 이름으로 보여요.</small>
            </label>
            {cols.length > 1 && (
              <div className={styles.lookCols} role="group" aria-label="컬렉션">
                {cols.map((n) => <button key={n} type="button" aria-pressed={n === col} onClick={() => setCol(n)}>{n}</button>)}
              </div>
            )}
            <div className={styles.lookGrid} role="group" aria-label="내 캐릭터">
              {!items && !message && <p>내 캐릭터를 불러오는 중이에요…</p>}
              {items?.filter((c) => c.col === col).map((c) => (
                <button key={c.id} ref={c.id === char ? now : undefined} type="button" aria-pressed={c.id === char} disabled={busy} onClick={() => setChar(c.id)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={wears(c) ? c.xmas : c.image} alt="" loading="lazy" draggable={false} />
                  <span>{c.name}</span>
                  {c.id === mine.char && <i>지금</i>}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className={styles.lookEnd}>
          <p role="status" aria-live="polite">{message}</p>
          <button type="submit" disabled={busy || !picked || !changed}>{busy ? "바꾸는 중…" : "이 모습으로 바꾸기"}</button>
        </div>
      </form>
    </dialog>
  );
}
