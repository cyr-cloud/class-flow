"use client";
// 「내 모습」 창의 칭호 칸(GAME-213, 2026-12-17 사용자 「내 모습에서 모은 칭호도 다 볼수있게」「바로 갈아낄수있게」).
// 얻은 칭호는 리본 그대로, 못 얻은 칭호는 흐리게 조건과 진행도. 누르면 바로 바뀌어 마을의 모두에게 보인다(새 입장권).
// 관리자에게는 맨 윗단계에 닿은 학생 수를 알려 준다(「최대치에 도달하는 학생들이 생기면 그 윗단계의 칭호도 만들도록 훅 걸어놔줘」).
import { useEffect, useMemo, useState } from "react";
import { LEVEL_STEPS } from "@/lib/footprints/level";
import { NOT_READY, hasTitle, shownTitles, titleValue, topTitle, type Title, type TitleMetric, type TitleStats } from "@/lib/space/titles";

/** 지금 최고 레벨로 닿을 수 있는 칭호만 보인다(최고 레벨을 올리면 윗단계가 저절로 열린다) */
const TITLE_LIST = shownTitles(LEVEL_STEPS.length + 1);
import styles from "./SpaceRoom.module.css";

interface Mine { stats: TitleStats; chosen: string | null; worn: string }

async function post(path: string, body: unknown): Promise<Record<string, unknown>> {
  const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof data?.message === "string" ? data.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return data ?? {};
}

export default function TitleShelf({ onSaved }: { onSaved: (ticket: string) => Promise<void> }) {
  const [mine, setMine] = useState<Mine | null>(null);
  const [tops, setTops] = useState<Partial<Record<TitleMetric, number>>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let alive = true;
    post("/api/space/titles", {})
      .then((d) => { if (!alive) return; setMine(d.titles as Mine); setTops((d.tops as Partial<Record<TitleMetric, number>>) ?? {}); })
      .catch((e) => { if (alive) setMessage(e instanceof Error ? e.message : "칭호를 불러오지 못했어요."); });
    return () => { alive = false; };
  }, []);

  const groups = useMemo(() => [...new Set(TITLE_LIST.map((t) => t.group))], []);
  const got = mine ? TITLE_LIST.filter((t) => hasTitle(t, mine.stats)) : [];
  const reached = (Object.entries(tops) as [TitleMetric, number][]).filter(([, n]) => n > 0);

  async function wear(id: string) {
    if (busy || !mine || id === mine.worn) return;
    setBusy(true);
    setMessage("");
    try {
      const { ticket } = await post("/api/space/title", { title: id });
      await onSaved(String(ticket));
      setMine({ ...mine, chosen: id, worn: id });
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "칭호를 바꾸지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  const progress = (t: Title, stats: TitleStats) =>
    NOT_READY.has(t.metric) ? "준비 중" : t.metric === "admin" ? t.cond : t.metric === "lv" ? `Lv.${Math.min(titleValue(t, stats), t.need)} / Lv.${t.need}` : `${t.cond} ${Math.min(titleValue(t, stats), t.need).toLocaleString()} / ${t.need.toLocaleString()}${t.unit}`;

  if (!mine) return <div className={styles.titleShelf}><p role="status">{message || "칭호를 불러오는 중이에요…"}</p></div>;
  return (
    <div className={styles.titleShelf}>
      <div className={styles.titleHead}>
        <b>모은 칭호 {got.length} / {TITLE_LIST.length}</b>
        <button type="button" aria-pressed={mine.worn === ""} disabled={busy} onClick={() => void wear("")}>칭호 안 달기</button>
      </div>
      {reached.length > 0 && (
        <p className={styles.titleAlert} role="note">
          🔔 맨 윗단계에 닿은 학생이 있어요. 윗단계 칭호를 만들 때예요: {reached.map(([m, n]) => `${topTitle(m)?.label ?? m} ${n}명`).join(" · ")}
        </p>
      )}
      {message && <p role="alert">{message}</p>}
      {groups.map((g) => (
        <section key={g} aria-label={`${g} 칭호`}>
          <h3>{g}</h3>
          <div className={styles.titleList}>
            {TITLE_LIST.filter((t) => t.group === g && (t.metric !== "admin" || hasTitle(t, mine.stats))).map((t) => {
              const mineNow = hasTitle(t, mine.stats);
              return (
                <button key={t.id} type="button" className={styles.titleItem} data-got={mineNow} aria-pressed={mine.worn === t.id} disabled={busy || !mineNow}
                  title={t.note} onClick={() => void wear(t.id)}>
                  <span className={styles.titleRibbon} data-grade={t.grade}>{t.icon} {t.label}</span>
                  <small>{mineNow ? (mine.worn === t.id ? "달고 있어요" : t.note ?? "얻었어요 · 누르면 달아요") : progress(t, mine.stats)}</small>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
