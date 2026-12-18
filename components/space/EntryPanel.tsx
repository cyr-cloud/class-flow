"use client";

import { useEffect, useRef, useState } from "react";
import { ENTRY_HINT, ENTRY_LABEL, ENTRY_MODES, INVITE_MAX, readHouseEntry, type EntryMode, type Guest, type HouseEntry } from "@/lib/space/houseEntry";
import styles from "./Entry.module.css";

// 집 출입 설정(GAME-222): 내 집 안에서만 연다. 누구나(기본) · 나만 · 초대받은 사람만(닉네임으로 초대 + 내 팀원).
// 바꾸면 사이트가 준 출입 표를 마을 서버에 보내(onPolicy) 안에 있는 사람 가운데 못 있을 사람을 문 앞으로 내보낸다
async function post(body: unknown): Promise<Record<string, unknown>> {
  const r = await fetch("/api/space/houseentry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(typeof d?.message === "string" ? d.message : "집 출입을 바꾸지 못했어요.");
  return d;
}

export default function EntryPanel({ house, onPolicy, onClose }: { house: string; onPolicy: (policy: string) => Promise<number>; onClose: () => void }) {
  const [entry, setEntry] = useState<HouseEntry | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Guest[]>([]);
  const asked = useRef(0);

  useEffect(() => {
    let alive = true;
    post({ house }).then((d) => { if (alive) setEntry(readHouseEntry(d.entry)); }).catch((e: Error) => { if (alive) setMessage(e.message); });
    return () => { alive = false; };
  }, [house]);

  useEffect(() => {
    const word = q.trim();
    if (!word) return;
    const n = ++asked.current;
    const t = window.setTimeout(() => {
      post({ find: word }).then((d) => { if (n === asked.current) setFound(Array.isArray(d.people) ? (d.people as Guest[]) : []); }).catch(() => {});
    }, 250);
    return () => window.clearTimeout(t);
  }, [q]);

  async function act(body: Record<string, unknown>, done?: (e: HouseEntry) => string) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const d = await post({ house, ...body });
      const e = readHouseEntry(d.entry);
      if (!e) throw Error("집 출입을 바꾸지 못했어요.");
      setEntry(e);
      const out = typeof d.policy === "string" ? await onPolicy(d.policy).catch(() => 0) : 0;
      setMessage([done?.(e) ?? "", out > 0 ? `${out}명이 집 문 앞으로 나갔어요.` : ""].filter(Boolean).join(" "));
    } catch (e) { setMessage((e as Error).message); }
    finally { setBusy(false); }
  }

  const invited = new Set(entry?.invites.map((g) => g.id) ?? []);
  return (
    <div className={styles.panel} role="dialog" aria-label="집 출입" onPointerDown={(e) => e.stopPropagation()}>
      <div className={styles.head}>
        <strong>🚪 집 출입</strong>
        <button type="button" aria-label="닫기" onClick={onClose}>✕</button>
      </div>
      {!entry ? <p className={styles.note}>{message || "불러오는 중…"}</p> : (
        <>
          <div className={styles.modes} role="radiogroup" aria-label="누가 들어올 수 있나요">
            {ENTRY_MODES.map((m: EntryMode) => (
              <button key={m} type="button" role="radio" aria-checked={entry.mode === m} data-on={entry.mode === m || undefined} disabled={busy}
                onClick={() => { if (entry.mode !== m) void act({ do: "mode", mode: m }, () => `이제 ${ENTRY_LABEL[m]} 들어올 수 있어요.`); }}>
                <b>{ENTRY_LABEL[m]}</b><span>{ENTRY_HINT[m]}</span>
              </button>
            ))}
          </div>
          {entry.mode === "invited" && (
            <div className={styles.invite}>
              <p className={styles.note}>내 팀원은 초대하지 않아도 들어올 수 있어요. 초대는 {INVITE_MAX}명까지예요.</p>
              <input value={q} maxLength={20} placeholder="초대할 사람 닉네임" aria-label="초대할 사람 닉네임" onChange={(e) => { setQ(e.target.value); if (!e.target.value.trim()) setFound([]); }} />
              {q.trim() && (
                <ul className={styles.list} aria-label="찾은 사람">
                  {found.length === 0 && <li className={styles.empty}>찾는 사람이 없어요.</li>}
                  {found.map((g) => (
                    <li key={g.id}><span>{g.name}</span>
                      {invited.has(g.id) ? <em>초대함</em> : <button type="button" disabled={busy || invited.size >= INVITE_MAX} onClick={() => void act({ do: "invite", user: g.id }, () => `${g.name}님을 초대했어요.`)}>초대</button>}
                    </li>
                  ))}
                </ul>
              )}
              <b className={styles.sub}>초대한 사람 {entry.invites.length}명</b>
              <ul className={styles.list} aria-label="초대한 사람">
                {entry.invites.length === 0 && <li className={styles.empty}>아직 초대한 사람이 없어요.</li>}
                {entry.invites.map((g) => (
                  <li key={g.id}><span>{g.name}</span><button type="button" disabled={busy} onClick={() => void act({ do: "uninvite", user: g.id }, () => `${g.name}님 초대를 뺐어요.`)}>빼기</button></li>
                ))}
              </ul>
            </div>
          )}
          {message && <p className={styles.note} role="status">{message}</p>}
        </>
      )}
    </div>
  );
}
