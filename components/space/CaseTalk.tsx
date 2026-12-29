"use client";

// 사건 대화 · 심문 화면(방탈출 GAME-270). 물어보기 → 증언 넘기기 → 캐묻기 · 증거 내밀기.
// 무엇이 거짓말인지는 이 화면이 모른다. onAct 가 돌려주는 말풍선만 차례로 보여 준다(정답은 서버).
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Beat, Evidence, Mood, TalkAct, TalkReply, TalkView } from "@/lib/space/caseTalk";
import css from "./CaseTalk.module.css";
import { caseSound, sayLetter, SoundButton, useTension } from "./caseSound";

export default function CaseTalk({ view, evidence, intro, panel, paused = false, coach = false, onAct, onIdle, onLeave }: {
  view: TalkView; evidence: Evidence[]; /** 처음 만났을 때의 말 */ intro?: Beat[];
  /** 처음 해 보는 심문. 할 일을 하나씩 알려 준다 */ coach?: boolean;
  /** 몽타주 · 기록 조회처럼 말 대신 손으로 하는 판. 말이 끝나면 나타난다 */ panel?: ReactNode; paused?: boolean;
  onAct: (act: TalkAct) => TalkReply | Promise<TalkReply>; /** 말풍선이 모두 끝났을 때. 다음 장면을 불러오면 Promise 를 돌려준다. true 면 마지막 말을 그대로 둔다(넘어가거나, 실패해서 다시 누를 때) */ onIdle?: () => void | Promise<boolean>; onLeave: () => void;
}) {
  const [queue, setQueue] = useState<Beat[]>(intro ?? []), [at, setAt] = useState(0), [n, setN] = useState(0), [bag, setBag] = useState(false), [pick, setPick] = useState<string | null>(null), [proof, setProof] = useState<Evidence | null>(null);
  const [mood, setMood] = useState<{ who: string; mood: Mood }>({ who: view.who, mood: "calm" });
  const [asked, setAsked] = useState(false), [moved, setMoved] = useState(false), step = !coach ? 0 : !asked ? 1 : !moved ? 2 : 3;
  const [leaving, setLeaving] = useState(false);
  const busy = useRef(false), now = queue[0], line = view.lines?.list[Math.min(at, view.lines.list.length - 1)];
  const text = now?.text ?? line?.text ?? "", typed = n >= text.length;
  const face = now && now.who !== "나" && view.faces[now.who] ? { who: now.who, mood: now.mood ?? "calm" } : now?.hit ? { who: view.who, mood: "shock" as Mood } : now ? mood : { who: view.who, mood: "calm" as Mood };

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { const t = setTimeout(() => setN(9999), 0); return () => clearTimeout(t); }
    const t = window.setInterval(() => setN((k) => (k < text.length ? k + 1 : k)), 26);
    return () => window.clearInterval(t);
  }, [text]);
  // 소리: 글자마다 그 사람의 말소리, 거짓말을 짚으면 쾅. 심문하는 동안은 두근두근
  const who = now?.who ?? view.who, feel = now?.mood, struck = !!now?.hit;
  useEffect(() => { if (n > 0 && n <= text.length) sayLetter(who, text, n, feel); }, [n, text, who, feel]);
  useEffect(() => { if (struck) caseSound.hit(); }, [struck, text]);
  useTension(!!view.lines && !paused);
  // 표정이 바뀔 때 그림이 늦게 나오지 않게 미리 받아 둔다
  const art = [...new Set([...Object.values(view.faces[view.who] ?? {}), ...queue.flatMap((b) => [b.img, view.faces[b.who]?.[b.mood ?? "calm"]])])].filter(Boolean).join("|");
  useEffect(() => { for (const src of art.split("|")) if (src) { const i = new Image(); i.src = src; i.decode?.().catch(() => {}); } }, [art]);
  const next = useCallback(() => {
    if (!now || leaving) return;
    if (!typed) { setN(text.length); return; }
    if (now.who !== "나") setMood({ who: now.who, mood: now.mood ?? "calm" });
    const clear = () => { setN(0); setQueue((q) => q.slice(1)); setProof(null); };
    if (queue.length > 1) { setN(0); setQueue((q) => q.slice(1)); return; }
    // 다음 장면을 불러오는 동안 심문 문장이 잠깐 보이지 않게 마지막 말을 그대로 둔다(2026-12-30 사용자 「코디가 또 무슨 말을 하는 화면이 잠깐 나왔다가 사라짐」)
    const wait = onIdle?.();
    if (!wait) { clear(); return; }
    setLeaving(true); void wait.then((stay) => { setLeaving(false); if (!stay) clear(); });
  }, [now, typed, text, queue.length, onIdle, leaving]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (paused || (e.target as HTMLElement)?.closest?.("input,textarea,button,dialog")) return;
      if (e.code === "Escape" && bag) return setBag(false);
      if (!bag && (e.code === "Enter" || e.code === "Space" || (e.code === "KeyE" && !e.repeat))) { e.preventDefault(); next(); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [next, bag, paused]);

  const act = async (a: TalkAct) => {
    if (busy.current) return;
    busy.current = true;
    try { const r = await onAct(a); setBag(false); setN(0); if (a.do === "press") setAsked(true); if (a.do === "show") setProof(evidence.find((e) => e.id === a.evidence) ?? null); setQueue(r.beats); if (!r.beats.length) { /* 응답이 없으면 조용히 */ } else if (a.do === "press") caseSound.press(); else if (a.do === "show" && view.lines && r.beats[0].who !== "나") caseSound.wrong(); if (!r.beats.length) onIdle?.(); }
    finally { busy.current = false; }
  };
  const move = (d: number) => { caseSound.page(); setMoved(true); setN(0); setAt((k) => (k + d + view.lines!.list.length) % view.lines!.list.length); };
  const chosen = evidence.find((e) => e.id === pick) ?? evidence[0];
  /* eslint-disable @next/next/no-img-element */
  return (
    <div className={css.stage} data-hit={now?.hit || undefined}>
      <div className={css.back} style={{ backgroundImage: `url("${view.bg}")` }} />
      {view.crowd && <div className={css.crowd} aria-hidden>{view.crowd.map((src) => <img key={src} src={src} alt="" />)}</div>}
      <header className={css.top}>
        <div><small>{view.role}</small><b>{view.lines && !now ? view.lines.title : view.who}</b></div>
        {view.lamps && <p aria-label={`등불 ${view.lamps.left}개 남음`}>{Array.from({ length: view.lamps.max }, (_, i) => <span key={i} data-off={i >= view.lamps!.left || undefined}>🏮</span>)}</p>}
        <SoundButton className={css.sound} />
      </header>
      <img key={`${face.who}-${face.mood}-${now?.hit ? 1 : 0}`} className={css.person} data-mood={face.mood} src={view.faces[face.who][face.mood] ?? view.faces[face.who].calm} alt={face.who} />
      {now?.img && <img key={now.img} className={css.memory} src={now.img} alt="" />}
      {now?.shout && <strong key={now.text} className={css.shout} data-hit={now.hit || undefined}>{now.shout}</strong>}
      {now?.hit && proof && <figure className={css.proof}>{proof.img ? <img src={proof.img} alt="" /> : <span>{proof.icon}</span>}<figcaption>{proof.name}</figcaption></figure>}
      {now || line ? (
        <section className={css.box} data-said={!now || undefined}>
          <b className={css.name}>{now?.who ?? view.who}</b>
          <p aria-live="polite" aria-label={text}>{text.slice(0, n)}</p>
          {!now && <p className={css.guide} data-step={step || undefined}>{["한 문장씩 따로 캐묻거나 증거를 내밀어요. 이상한 문장이 나올 때까지 넘겨 보세요.", "① 먼저 「🗣️ 캐묻기」를 눌러 더 물어보세요. 아무리 물어도 점수는 깎이지 않아요.", "② 증언은 여러 문장이에요. 「뒤 문장 ▶」을 눌러 다른 문장도 들어 보세요.", "③ 모은 증거와 안 맞는 문장을 찾으면, 그 문장에서 「📒 증거 내밀기」를 누르세요."][step]}</p>}
          <div className={css.row}>
            {now ? <><button type="button" onClick={onLeave}>나가기</button><button type="button" className={css.go} aria-busy={leaving} onClick={next}>{typed ? "다음 ▶" : "바로 보기"}</button></> : <>
              <button type="button" onClick={() => move(-1)}>◀ 앞 문장</button><span>문장 {at + 1} / {view.lines!.list.length}</span><button type="button" data-tip={step === 2 || undefined} onClick={() => move(1)}>뒤 문장 ▶</button>
              <button type="button" className={css.press} data-tip={step === 1 || undefined} onClick={() => act({ do: "press", line: line!.id })}>🗣️ 캐묻기</button><button type="button" className={css.show} disabled={step === 1} data-tip={step === 3 || undefined} onClick={() => setBag(true)}>📒 증거 내밀기</button>
              <button type="button" onClick={onLeave}>나가기</button></>}
          </div>
        </section>
      ) : panel ? <div className={css.panel}>{panel}</div> : (
        <section className={css.box}>
          <b className={css.name}>{view.who}에게</b>
          <ul className={css.asks}>{view.asks.map((a) => <li key={a.id}><button type="button" data-done={a.done || undefined} onClick={() => act({ do: "ask", id: a.id })}>{a.done ? "✓" : "💬"} {a.label}</button></li>)}</ul>
          <div className={css.row}><button type="button" className={css.show} onClick={() => setBag(true)}>📒 증거 보여 주기</button><button type="button" onClick={onLeave}>그만 이야기하기</button></div>
        </section>
      )}
      {bag && <div className={css.bag} role="dialog" aria-label="증거 수첩"><div>
        <h2>증거 수첩 <button type="button" aria-label="닫기" onClick={() => setBag(false)}>✕</button></h2>
        {line && <p className={css.quote}><small>{at + 1}번째 문장에 내밀 증거를 골라요</small>「{line.text}」</p>}
        <ul>{evidence.map((e) => <li key={e.id}><button type="button" aria-pressed={chosen?.id === e.id} onClick={() => setPick(e.id)}><span>{e.icon}</span>{e.name}</button></li>)}</ul>
        {chosen && <section>{chosen.img && <img src={chosen.img} alt="" />}<p><b>{chosen.name}</b><br />{chosen.desc}</p></section>}
        {chosen && <button type="button" className={css.show} onClick={() => act({ do: "show", evidence: chosen.id, line: line?.id })}>{line ? "이 증거 내밀기!" : "이 증거 보여 주기"}</button>}
      </div></div>}
    </div>
  );
}
