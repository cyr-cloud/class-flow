"use client";

// 추리판(방탈출 GAME-270, 2026-12-24 질문지 「추리판에 증거 잇기」). 질문마다 답을 고르고, 그 답을 받치는 증거를 줄로 잇는다.
// 맞는지는 onCheck(서버)만 안다. 틀리면 어느 쪽이 약한지만 알려 준다.
import { useEffect, useRef, useState } from "react";
import type { Evidence } from "@/lib/space/caseTalk";
import { useDraft } from "./caseDraft";
import css from "./CaseBoard.module.css";

export interface CaseClaim { id: string; question: string; options: string[]; need: number; /** 이미 맞힌 답 */ solved?: { option: string; evidence: string[] } }
export default function CaseBoard({ claims, evidence, onCheck, onJudge, children }: {
  /** 있으면 다 채운 뒤 한꺼번에 채점한다(최고 난이도) */ onJudge?: (all: Record<string, { option: number; evidence: string[] }>) => Promise<string>;
  claims: CaseClaim[]; evidence: Evidence[]; onCheck: (claim: string, option: number, evidence: string[]) => { ok: boolean; text: string } | Promise<{ ok: boolean; text: string }>; children?: React.ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null), [on, setOn] = useState(claims.find((c) => !c.solved)?.id ?? ""), [opt, setOpt] = useDraft<Record<string, number>>("opt", {}), [link, setLink] = useDraft<Record<string, string[]>>("link", {}), [msg, setMsg] = useState<Record<string, string>>({}), [read, setRead] = useState<string | null>(null), [lines, setLines] = useState<{ k: string; d: string; ok: boolean }[]>([]);
  const cur = claims.find((c) => c.id === on && !c.solved) ?? claims.find((c) => !c.solved), of = (c: CaseClaim) => c.solved?.evidence ?? link[c.id] ?? [];
  const key = JSON.stringify([link, claims.map((c) => c.solved)]);
  useEffect(() => {
    const el = root.current!;
    const draw = () => {
      const R = el.getBoundingClientRect(), at = (id: string) => el.querySelector(`[data-pin="${id}"]`)?.getBoundingClientRect();
      setLines(claims.flatMap((c) => of(c).flatMap((e) => { const a = at(e), b = at(`q-${c.id}`); if (!a || !b) return []; const x = a.x + a.width / 2 - R.x, y = a.y + a.height / 2 - R.y, X = b.x + b.width / 2 - R.x, Y = b.y + b.height / 2 - R.y; return [{ k: c.id + e, ok: !!c.solved, d: `M${x} ${y} Q${(x + X) / 2} ${(y + Y) / 2 + 36} ${X} ${Y}` }]; })));
    };
    draw();
    const ro = new ResizeObserver(draw); ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const tap = (e: Evidence) => {
    setRead(e.id); if (!cur) return;
    setMsg((m) => ({ ...m, [cur.id]: "" }));
    setLink((l) => { const v = l[cur.id] ?? []; return { ...l, [cur.id]: v.includes(e.id) ? v.filter((x) => x !== e.id) : [...v, e.id].slice(-cur.need) }; });
  };
  const check = async (c: CaseClaim) => { const r = await onCheck(c.id, opt[c.id], link[c.id] ?? []); setMsg((m) => ({ ...m, [c.id]: r.text })); };
  const [verdict, setVerdict] = useState(""), ready = claims.every((c) => c.solved || (opt[c.id] !== undefined && of(c).length === c.need));
  const judge = async () => { setVerdict(""); setVerdict(await onJudge!(Object.fromEntries(claims.map((c) => [c.id, { option: opt[c.id], evidence: link[c.id] ?? [] }])))); };
  const card = evidence.find((e) => e.id === read);
  return (
    <div ref={root} className={css.board}>
      <svg className={css.strings} aria-hidden>{lines.map((l) => <path key={l.k} d={l.d} data-ok={l.ok || undefined} />)}</svg>
      <section className={css.cards} aria-label="증거">
        <ul>{evidence.map((e) => <li key={e.id}><button type="button" data-on={cur ? of(cur).includes(e.id) || undefined : undefined} aria-pressed={!!cur && of(cur).includes(e.id)} onClick={() => tap(e)}><i data-pin={e.id} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {e.img ? <img src={e.img} alt="" /> : <span>{e.icon}</span>}<b>{e.name}</b></button></li>)}</ul>
        <p className={css.note} aria-live="polite">{card ? <><b>{card.name}</b> {card.desc}</> : "증거를 누르면 내용이 보이고, 고른 질문에 줄로 이어져요."}</p>
      </section>
      <section className={css.claims}>{claims.map((c) => (
        <div key={c.id} className={css.claim} data-on={cur?.id === c.id || undefined} data-ok={!!c.solved || undefined} onClick={() => !c.solved && setOn(c.id)}>
          <i data-pin={`q-${c.id}`} /><h3>{c.solved ? "✅ " : ""}{c.question}</h3>
          {c.solved ? <p className={css.answer}>{c.solved.option}</p> : <>
            <div className={css.opts}>{c.options.map((o, i) => <button key={o} type="button" aria-pressed={opt[c.id] === i} onClick={() => { setOpt((v) => ({ ...v, [c.id]: i })); setMsg((m) => ({ ...m, [c.id]: "" })); }}>{o}</button>)}</div>
            <div className={css.go}><span>이은 증거 {of(c).length} / {c.need}</span>{!onJudge && <button type="button" disabled={opt[c.id] === undefined || of(c).length < c.need} onClick={() => check(c)}>이게 답이에요</button>}</div></>}
          {msg[c.id] && <p role="status" className={css.msg}>{msg[c.id]}</p>}
        </div>))}{onJudge && claims.some((c) => !c.solved) && <div className={css.claim}><p>추리를 모두 채우면 한꺼번에 확인해요. 틀리면 몇 개가 틀렸는지만 알 수 있어요.</p>{verdict && <p role="status" className={css.msg}>{verdict}</p>}<div className={css.go}><span>채운 추리 {claims.filter((c) => opt[c.id] !== undefined && of(c).length === c.need).length} / {claims.length}</span><button type="button" disabled={!ready} onClick={judge}>한꺼번에 확인하기</button></div></div>}{children}</section>
    </div>
  );
}
