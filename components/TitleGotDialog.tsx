"use client";

// 새 칭호를 얻었을 때 화면 가운데 창(GAME-220, 2026-12-18 사용자 「칭호 획득했을때도 사용자한테 한가운데 창 뜨게 하는거 맞지?」 → 「만들어 줘」).
// 상단 바(HeaderFootprints)가 칭호 목록을 읽어 이 브라우저에서 아직 알리지 않은 칭호가 있으면 띄운다. 레벨업 창과 같은 모양.
// 「바로 달기」를 누르면 그 칭호를 달고, 마을에 있으면 새 입장권으로 바로 바뀐다(tellProfileChanged → 마을이 다시 입장).

import { useEffect, useRef, useState } from "react";
import { tellProfileChanged } from "@/lib/characters/mine";
import type { ShelfTitle } from "@/lib/space/titles";
import styles from "./TitleRibbon.module.css";

export type GotTitle = Extract<ShelfTitle, { got: true }>;
const SHOW_MAX = 6;

export default function TitleGotDialog({ titles, onClose }: { titles: GotTitle[]; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [worn, setWorn] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { ref.current?.showModal(); }, []);
  const shown = titles.slice(0, SHOW_MAX), more = titles.length - shown.length;

  async function wear(id: string) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    const r = await fetch("/api/space/title", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: id }) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setBusy(false);
    if (!r?.ok) { setMessage(typeof d?.message === "string" ? d.message : "칭호를 달지 못했어요. 잠시 뒤 다시 해 주세요."); return; }
    setWorn(id);
    tellProfileChanged();
  }

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-labelledby="title-got-title"
      className="m-auto max-h-[94dvh] w-[min(440px,calc(100vw-24px))] overflow-y-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/60">
      <div className="relative bg-mocha-tint px-6 pb-6 pt-7 text-center">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {["🎉", "✨", "🎀", "⭐", "🎊", "✨"].map((e, i) => (
            <span key={i} className="absolute text-2xl motion-safe:animate-bounce" style={{ left: `${8 + i * 16}%`, top: `${i % 2 ? 14 : 4}%`, animationDelay: `${i * 0.15}s` }}>{e}</span>
          ))}
        </div>
        <p className="relative text-sm font-bold text-mocha-deep">새 칭호!</p>
        <h2 id="title-got-title" className="relative mt-1 text-3xl font-black">{titles.length > 1 ? `칭호 ${titles.length}개를 얻었어요` : "칭호를 얻었어요"}</h2>
      </div>

      <ul className="grid gap-2 px-6 pt-5">
        {shown.map((t) => (
          <li key={t.id} className="flex items-center gap-3 rounded-2xl bg-cream px-4 py-3">
            <div className="min-w-0 flex-1">
              <span className={styles.ribbon} data-grade={t.grade}>{t.icon} {t.label}</span>
              <p className="mt-1.5 text-sm font-semibold text-ink-soft">{t.how}</p>
              {t.note && <p className="mt-0.5 text-xs text-mute">{t.note}</p>}
            </div>
            <button type="button" disabled={busy || worn === t.id} onClick={() => void wear(t.id)}
              className="shrink-0 rounded-full bg-ink px-3.5 py-2 text-xs font-bold text-white hover:bg-mocha-deep disabled:bg-mocha-deep/70">
              {worn === t.id ? "달았어요" : "바로 달기"}
            </button>
          </li>
        ))}
      </ul>
      {more > 0 && <p className="px-6 pt-2 text-center text-sm text-mute">외 {more}개는 마을 「내 모습」의 칭호 탭에서 볼 수 있어요</p>}
      {message && <p role="alert" className="px-6 pt-3 text-center text-sm font-semibold text-red-700">{message}</p>}

      <div className="p-6">
        <button type="button" autoFocus onClick={() => ref.current?.close()} className="w-full rounded-full bg-gardenia px-5 py-3 text-sm font-bold text-ink">닫기</button>
      </div>
    </dialog>
  );
}
