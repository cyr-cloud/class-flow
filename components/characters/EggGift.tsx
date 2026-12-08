"use client";
import { track } from "@/lib/analytics";

// 캐릭터 알 (GAME-29). 알을 누르면 화면 앞에 뜨면서 열리고, 나온 캐릭터를 보여 준다.

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { tellProfileChanged } from "@/lib/characters/mine";
import { cardMeta } from "@/lib/characters/model";
import type { EggFiles, EggResult } from "@/lib/characters/store";
import Letter, { NOTICES_CHANGED } from "@/components/notices/Letter";
import styles from "./EggGift.module.css";

/** 열리는 그림에서 껍질이 터지는 때와 끝(ms) */
const BURST = 2750;
const END = 4150;

interface Props {
  files: EggFiles;
  kind: "signup" | "test";
  title: string;
  note: string;
  /** 다 본 뒤 갈 곳. 없으면 닫고 화면을 새로 읽는다 */
  href?: string;
  onSeen?: (result: EggResult) => void;
}

export default function EggGift({ files, kind, title, note, href, onSeen }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <section className={styles.gift} aria-label={title}>
      <button type="button" className={styles.eggButton} onClick={() => setOpen(true)} aria-label={`${title} 알 열기`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={files.egg} alt="" draggable={false} />
      </button>
      <div>
        <b>{title}</b>
        <p>알을 눌러 캐릭터를 뽑아 보세요.</p>
        <small>{note}</small>
      </div>
      {open && <Hatch files={files} kind={kind} href={href} onSeen={onSeen} onClose={() => setOpen(false)} />}
    </section>
  );
}

type Step = "waiting" | "hatching" | "burst" | "done";

function Hatch({ files, kind, href, onSeen, onClose }: Pick<Props, "files" | "kind" | "href" | "onSeen"> & { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const started = useRef(false);
  const router = useRouter();
  const [step, setStep] = useState<Step>("waiting");
  const [clip, setClip] = useState<string | null>(null);
  const [result, setResult] = useState<EggResult | null>(null);
  const [error, setError] = useState("");
  const [letter, setLetter] = useState(false);

  async function start() {
    setError("");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // 움직이는 그림은 다 받은 뒤 틀어야 처음부터 보인다. 못 받아도 알은 열린다.
    const movie = still ? Promise.resolve(null) : fetch(files.hatch).then((r) => (r.ok ? r.blob() : null)).catch(() => null);
    try {
      const [r, blob] = await Promise.all([fetch(`/api/characters/${kind}`, { method: "POST" }), movie]);
      const data = await r.json();
      if (!r.ok) { setError(data.message); return; }
      new Image().src = data.image; // 터지는 순간 바로 보이게 미리 받는다
      setResult(data);
      if (kind === "signup") track("egg_open", { kind: "first" }); // STAT-01
      window.dispatchEvent(new Event(NOTICES_CHANGED));
      if (blob) { setClip(URL.createObjectURL(blob)); setStep("hatching"); }
      else setStep("done");
    } catch {
      setError("연결하지 못했어요. 알은 그대로 있으니 다시 시도해 주세요.");
    }
  }

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
    if (started.current) return;
    started.current = true;
    void start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (step !== "hatching" && step !== "burst") return;
    const next = setTimeout(() => setStep(step === "hatching" ? "burst" : "done"), step === "hatching" ? BURST : END - BURST);
    return () => clearTimeout(next);
  }, [step]);

  const shown = (step === "burst" || step === "done") && result;
  const finish = () => ref.current?.close();
  // 어떻게 닫아도(Esc 포함) 이미 받은 캐릭터는 화면에 반영한다
  const closed = () => {
    if (clip) URL.revokeObjectURL(clip);
    onClose();
    if (!result) return;
    onSeen?.(result);
    tellProfileChanged(); // 첫 캐릭터가 헤더 프로필에도 바로 보이게
    if (href) router.push(href);
    else router.refresh();
  };

  return (
    <dialog ref={ref} className={styles.hatch} data-step={step} aria-label="캐릭터 알 열기" onClose={closed}>
      {letter && result?.letter ? <Letter kind={result.letter} onDone={finish} onLater={finish} /> : <>
      <div className={styles.scene}>
        {step === "waiting" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.shaking} data-still={error ? "true" : undefined} src={files.egg} alt="" />
        )}
        {clip && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.clip} src={clip} alt="" />
        )}
        {shown && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.hero} src={shown.image} alt={shown.character.name} />
        )}
      </div>
      <div className={styles.words} aria-live="polite">
        {error ? (
          <>
            <p role="alert">{error}</p>
            <div className={styles.row}>
              <button type="button" className={styles.main} onClick={() => void start()}>다시 시도</button>
              <button type="button" className={styles.plain} onClick={finish}>닫기</button>
            </div>
          </>
        ) : shown ? (
          <>
            <span>{shown.character.col} · {shown.character.g}</span>
            <h2>{shown.character.name}</h2>
            <p>{cardMeta({ ...shown.character, age: "" })}</p>
            <p>“{shown.character.say}”</p>
            {shown.opened && <strong className={styles.opened}>{shown.opened} 컬렉션이 열렸습니다!</strong>}
            <div className={styles.row}>
              <button type="button" className={styles.main} autoFocus onClick={shown.letter ? () => setLetter(true) : finish}>{shown.letter ? "함께 시작하기" : shown.opened ? `${shown.opened} 보러 가기` : "내 캐릭터 보러 가기"}</button>
            </div>
          </>
        ) : (
          <>
            <p>{step === "waiting" ? "알이 움직이고 있어요…" : "누가 나올까요?"}</p>
            {step === "hatching" && <button type="button" className={styles.plain} onClick={() => setStep("done")}>건너뛰기</button>}
          </>
        )}
      </div>
      </>}
    </dialog>
  );
}
