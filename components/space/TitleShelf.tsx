"use client";
// 「내 모습」 창의 칭호 칸(GAME-213, 2026-12-17 사용자 「내 모습에서 모은 칭호도 다 볼수있게」「바로 갈아낄수있게」).
// 얻은 칭호는 리본과 어떻게 모았는지 한 줄, 못 얻은 칭호는 「????」와 조건 · 진행도(GAME-219, 2026-12-18 사용자 「안 모은 칭호는 ????로 가리고 모은 칭호는 어떻게 모았는지 보여줘야할거같음」「못 모은 칭호도 조건은 보여주는게 좋지않아?」).
// 못 얻은 칭호의 이름은 API가 아예 내려주지 않는다(lib/space/titles.ts shelfOf). 누르면 바로 바뀌어 마을의 모두에게 보인다(새 입장권).
// 관리자에게는 맨 윗단계에 닿은 학생 수를 알려 준다(「최대치에 도달하는 학생들이 생기면 그 윗단계의 칭호도 만들도록 훅 걸어놔줘」).
import { useMemo, useEffect, useState } from "react";
import type { ShelfTitle } from "@/lib/space/titles";
import styles from "./SpaceRoom.module.css";

interface Mine { list: ShelfTitle[]; worn: string }

async function post(path: string, body: unknown): Promise<Record<string, unknown>> {
  const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof data?.message === "string" ? data.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return data ?? {};
}

export default function TitleShelf({ onSaved }: { onSaved: (ticket: string) => Promise<void> }) {
  const [mine, setMine] = useState<Mine | null>(null);
  const [tops, setTops] = useState<{ label: string; n: number }[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let alive = true;
    post("/api/space/titles", {})
      .then((d) => { if (!alive) return; setMine(d.titles as Mine); setTops(Array.isArray(d.tops) ? (d.tops as { label: string; n: number }[]) : []); })
      .catch((e) => { if (alive) setMessage(e instanceof Error ? e.message : "칭호를 불러오지 못했어요."); });
    return () => { alive = false; };
  }, []);

  const list = useMemo(() => mine?.list ?? [], [mine]);
  const groups = useMemo(() => [...new Set(list.map((t) => t.group))], [list]);
  const got = list.filter((t) => t.got).length;

  async function wear(id: string) {
    if (busy || !mine || id === mine.worn) return;
    setBusy(true);
    setMessage("");
    try {
      const { ticket } = await post("/api/space/title", { title: id });
      await onSaved(String(ticket));
      setMine({ ...mine, worn: id });
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "칭호를 바꾸지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  if (!mine) return <div className={styles.titleShelf}><p role="status">{message || "칭호를 불러오는 중이에요…"}</p></div>;
  return (
    <div className={styles.titleShelf}>
      <div className={styles.titleHead}>
        <b>모은 칭호 {got} / {list.length}</b>
        <button type="button" aria-pressed={mine.worn === ""} disabled={busy} onClick={() => void wear("")}>칭호 안 달기</button>
      </div>
      {tops.length > 0 && (
        <p className={styles.titleAlert} role="note">
          🔔 맨 윗단계에 닿은 학생이 있어요. 윗단계 칭호를 만들 때예요: {tops.map((t) => `${t.label} ${t.n}명`).join(" · ")}
        </p>
      )}
      {message && <p role="alert">{message}</p>}
      {groups.map((g) => (
        <section key={g} aria-label={`${g} 칭호`}>
          <h3>{g}</h3>
          <div className={styles.titleList}>
            {list.map((t, i) => t.group !== g ? null : t.got ? (
              <button key={t.id} type="button" className={styles.titleItem} data-got="true" aria-pressed={mine.worn === t.id} disabled={busy}
                title={t.note} onClick={() => void wear(t.id)}>
                <span className={styles.titleRibbon} data-grade={t.grade}>{t.icon} {t.label}</span>
                <small className={styles.titleHow}>{t.how}</small>
                <small>{mine.worn === t.id ? "달고 있어요" : t.note ?? "누르면 달아요"}</small>
              </button>
            ) : (
              <div key={`locked-${i}`} className={styles.titleItem} data-got="false" aria-label="아직 모으지 않은 칭호">
                <span className={styles.titleRibbon}>????</span>
                <small className={styles.titleHow}>{t.how}</small>
                <small>아직 모으지 않았어요</small>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
