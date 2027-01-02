'use client';
// 레크레이션 학생 화면 (CLS-148). 덱으로 하면 이 화면을 통째로, 오피스에서는 창으로 띄운다
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { KIND, TELE_WORDS, type PlayView } from '@/lib/play/model';
import Board from './Board';
import { playPost, usePlay } from './usePlay';
import styles from './Play.module.css';

const NUM = ['①', '②', '③', '④'];
interface Saved { me: string; name: string }
// 이 브라우저에만 두는 내 표(코드마다). 새로고침해도 같은 사람으로 이어진다
const listeners = new Set<() => void>(), cache = new Map<string, { raw: string | null; v: Saved | null }>();
const readSaved = (code: string): Saved | null => {
  let raw: string | null = null;
  try { raw = localStorage.getItem(`classflow:play:${code}`); } catch { /* 저장소를 못 쓰면 아래 기억만 쓴다 */ }
  const had = cache.get(code);
  if (had && (had.raw === raw || raw === null)) return had.v;
  let v: Saved | null = null;
  try { const x = raw ? JSON.parse(raw) : null; if (x && typeof x.me === 'string' && typeof x.name === 'string') v = x as Saved; } catch { v = null; }
  cache.set(code, { raw, v });
  return v;
};
function writeSaved(code: string, v: Saved) {
  const raw = JSON.stringify(v);
  cache.set(code, { raw, v });
  try { localStorage.setItem(`classflow:play:${code}`, raw); } catch { /* 이번 화면에서만 */ }
  listeners.forEach((f) => f());
}
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('');

type Act = (c: { do: string; team?: number; pid?: string }) => Promise<void>;
export default function Student({ code, name: known = '', team: near = null, compact = false }: { code: string; name?: string; /** 오피스에서 서 있는 팀 구역 */ team?: number | null; compact?: boolean }) {
  const saved = useSyncExternalStore(subscribe, () => readSaved(code), () => null);
  const { view, gone, ready, left, load } = usePlay(code, undefined, saved?.me);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const act: Act = async (c) => {
    if (busy || !saved) return;
    setBusy(true);
    setError((await playPost(code, { 'x-play-me': saved.me }, c)) ?? '');
    await load();
    setBusy(false);
  };
  if (gone) return <div className={styles.card}><p className={styles.lead}>{gone}</p></div>;
  if (!view || (saved && view.me === undefined && view.step.at !== 'done')) return <div className={styles.card}><p className={styles.soft}>불러오는 중이에요.</p></div>;
  const me = view.me ?? null, mine = me && me.team >= 0 ? me.team : null;
  if (view.step.at !== 'done' && !me) return <Join view={view} saved={saved} name={known} onDone={load} />;
  if (view.step.at !== 'done' && me && mine === null) return <Lonely key={near ?? -1} view={view} near={near} act={act} busy={busy} error={error} />;
  const step = view.step, kind = view.item ? KIND[view.item.kind] : null;
  return (
    <div className={styles.card} data-compact={compact || undefined}>
      <p className={styles.top}><span>{mine !== null ? `${view.teams[mine]} ${me?.name}` : view.course}</span>{step.at === 'lobby' && <button type="button" disabled={busy} onClick={() => { if (window.confirm('이 팀에서 나갈까요?')) void act({ do: 'leave' }); }}>팀 나가기</button>}{step.at === 'ask' && !ready && <b data-hurry={left <= 5 || undefined} role="timer">{left}초</b>}</p>
      {step.at === 'lobby' && mine !== null && me && <><h2 className={styles.big}>{view.teams[mine]}에 들어왔어요! 🎉</h2><p className={styles.label} style={{ textAlign: 'center' }}>우리 팀 {me.mates.length + 1}명</p><ul className={styles.sent}>{[me.name, ...me.mates].map((n, i) => <li key={i}>{n}</li>)}</ul><Invite me={me} act={act} busy={busy} /><p className={styles.soft}>다 모이면 강사가 시작해요. 이 화면을 닫지 말고 기다려 주세요.</p></>}
      {step.at === 'intro' && kind && view.item && <><p className={styles.kind}>{kind.icon} {kind.name}</p><h2 className={styles.big}>{view.item.title}</h2><ul className={styles.rules}>{kind.rules.map((r) => <li key={r}>{r}</li>)}{view.item.kind === 'telepathy' && me && me.mates.length + 1 < view.size && <li>🤖 우리 팀은 자리가 비어서 <b>AI 팀원</b>이 함께해요. 다른 팀이 적은 단어에서 5개를 뽑아 답해요</li>}</ul></>}
      {step.at === 'ask' && view.round && (ready > 0 ? <><p className={styles.soft}>{view.item?.title} {view.round.no} / {view.item?.rounds}</p>{view.round.x > 1 && <p className={styles.chance} data-x={view.round.x}>x{view.round.x} 찬스!</p>}<p className={styles.count} aria-live="assertive">{ready}</p></> : <Ask key={`${step.item}-${step.round}`} view={view} me={saved?.me ?? ''} round={`${step.item}-${step.round}`} left={left} onLost={() => void load()} />)}
      {step.at === 'result' && view.result && <Result view={view} mine={mine} />}
      {(step.at === 'intro' || step.at === 'result') && !!me?.free.length && <Invite me={me} act={act} busy={busy} />}
      {error && step.at !== 'done' && <p role="alert" className={styles.error}>{error}</p>}
      {step.at === 'guide' && view.guide && <Guide view={view} />}
      {step.at === 'done' && <><h2 className={styles.big}>🏆 오늘의 최종 순위</h2><Board view={view} mine={mine ?? undefined} final /><p className={styles.soft}>수고했어요! 적은 이름과 답은 지웠어요.</p></>}
    </div>
  );
}

function Join({ view, saved, name: known, onDone }: { view: PlayView; saved: Saved | null; name: string; onDone: () => Promise<void> }) {
  const [name, setName] = useState(saved?.name || known);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  async function go() {
    if (!name.trim()) { setError('이름을 적어 주세요.'); return; }
    setBusy(true); setError('');
    const me = saved?.me ?? newKey(), bad = await playPost(view.code, { 'x-play-me': me }, { do: 'join', name });
    if (bad) { setBusy(false); setError(bad); return; }
    writeSaved(view.code, { me, name: name.trim().slice(0, 12) });
    await onDone();
    setBusy(false);
  }
  return (
    <form className={styles.card} onSubmit={(e) => { e.preventDefault(); void go(); }}>
      <p className={styles.soft}>{view.course}</p>
      <h2 className={styles.big}>팀 게임 들어가기</h2>
      <label className={styles.label} htmlFor="play-name">이름</label>
      <input id="play-name" className={styles.input} value={name} maxLength={12} autoComplete="off" placeholder="예: 김새싹" onChange={(e) => setName(e.target.value)} />
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <button type="submit" className={styles.main} disabled={busy}>들어가기</button>
      <p className={styles.soft}>팀원이 알아볼 수 있게 이름을 적어요. 이름과 답은 게임을 끝내면 지워져요.</p>
    </form>
  );
}

/** 아직 팀이 없는 사람: 받은 초대에 답하거나, 팀장이면 팀을 만든다 */
function Lonely({ view, near, act, busy, error }: { view: PlayView; near: number | null; act: Act; busy: boolean; error: string }) {
  const me = view.me!, [team, setTeam] = useState<number | null>(near !== null && near < view.teams.length ? near : null), [open, setOpen] = useState(false);
  return (
    <div className={styles.card}>
      <p className={styles.top}><span>{me.name}</span></p>
      {me.invites.map((i) => (
        <div key={i.team} className={styles.invite} role="status">
          <p>💌 <b>{i.by}</b>님이 <b>{view.teams[i.team]}</b>에 초대했어요!</p>
          <span className={styles.pair}><button type="button" className={styles.main} disabled={busy} onClick={() => void act({ do: 'accept', team: i.team })}>참가하기</button><button type="button" className={styles.ghost} disabled={busy} onClick={() => void act({ do: 'decline', team: i.team })}>우리 팀 아니에요</button></span>
        </div>
      ))}
      {!me.invites.length && <><h2 className={styles.big}>초대를 기다리고 있어요</h2><p className={styles.lead}>팀장이 {me.name}님을 초대하면 여기에 떠요.</p></>}
      {!open ? <button type="button" className={styles.ghost} style={{ justifySelf: 'center' }} onClick={() => setOpen(true)}>👑 제가 팀장이에요, 팀 만들기</button> : (
        <div className={styles.box}>
          <p className={styles.label} id="play-team">몇 팀인가요?</p>
          <div className={styles.teams} role="radiogroup" aria-labelledby="play-team">{view.teams.map((t, i) => <button key={i} type="button" role="radio" aria-checked={team === i} disabled={me.made.includes(i)} data-on={(team === i && !me.made.includes(i)) || undefined} onClick={() => setTeam(i)}>{t}</button>)}</div>
          <button type="button" className={styles.main} disabled={busy || team === null || me.made.includes(team)} onClick={() => team !== null && void act({ do: 'make', team })}>팀 만들기</button>
          <p className={styles.soft}>흐린 팀은 벌써 만들어졌어요.</p>
        </div>
      )}
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </div>
  );
}

function Invite({ me, act, busy }: { me: NonNullable<PlayView['me']>; act: Act; busy: boolean }) {
  return (
    <div className={styles.box}>
      <p className={styles.label}>💌 팀원 초대하기</p>
      {me.free.length ? <div className={styles.people}>{me.free.map((p) => <button key={p.pid} type="button" data-on={p.invited || undefined} disabled={busy || p.invited} onClick={() => void act({ do: 'invite', pid: p.pid })}>{p.name}{p.invited ? ' 초대함' : ' +'}</button>)}</div> : <p className={styles.soft}>초대할 사람이 아직 없어요. 팀원이 들어오면 여기에 떠요.</p>}
    </div>
  );
}

function Ask({ view, me, round, left, onLost }: { view: PlayView; me: string; round: string; left: number; onLost: () => void }) {
  const store = `classflow:play:${view.code}:${round}`;
  const [sent, setSent] = useState<number | string[] | null>(() => { try { const v = sessionStorage.getItem(store); return v ? JSON.parse(v) : null; } catch { return null; } });
  const [words, setWords] = useState<string[]>(() => Array(TELE_WORDS).fill(''));
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const auto = useRef(false), q = view.round!, quiz = view.item?.kind === 'quiz';
  async function send(v: number | string[]) {
    if (busy || sent !== null) return;
    setBusy(true); setError('');
    const bad = await playPost(view.code, { 'x-play-me': me }, { do: 'answer', round, ...(typeof v === 'number' ? { choice: v } : { words: v }) });
    setBusy(false);
    if (bad) { setError(bad); if (bad.startsWith('먼저 팀')) onLost(); return; }
    setSent(v);
    try { sessionStorage.setItem(store, JSON.stringify(v)); } catch { /* 새로고침하면 다시 낼 수 있지만 처음 낸 답만 센다 */ }
  }
  // 시간이 다 되면 적어 둔 단어까지 그대로 낸다
  const filled = words.map((w) => w.trim()).filter(Boolean), last = useRef(send);
  useEffect(() => { last.current = send; });
  useEffect(() => { if (!quiz && left === 0 && !auto.current && sent === null && filled.length) { auto.current = true; void last.current(filled); } }, [quiz, left, sent, filled]);
  if (!q.q) return <p className={styles.soft}>문제를 불러오는 중이에요.</p>;
  return (
    <>
      {q.x > 1 && <p className={styles.chance} data-x={q.x}>x{q.x} 찬스!</p>}
      <p className={styles.soft}>{quiz ? `${q.no}번 문제` : `${q.no}번째 주제`}</p>
      <h2 className={styles.big}>{q.q}</h2>
      {quiz ? (
        <div className={styles.choices}>{q.c?.map((c, i) => <button key={i} type="button" disabled={busy || sent !== null || left === 0} data-on={sent === i || undefined} onClick={() => void send(i)}>{NUM[i]} {c}</button>)}</div>
      ) : sent !== null ? (
        <ul className={styles.sent}>{(sent as string[]).map((w) => <li key={w}>{w}</li>)}</ul>
      ) : (
        <form className={styles.words} onSubmit={(e) => { e.preventDefault(); if (filled.length) void send(filled); }}>
          {words.map((w, i) => <input key={i} className={styles.input} value={w} maxLength={20} autoFocus={i === 0} autoComplete="off" aria-label={`단어 ${i + 1}`} placeholder={`단어 ${i + 1}`} onChange={(e) => setWords((a) => a.map((x, j) => (j === i ? e.target.value : x)))}
            onKeyDown={(e) => { if (e.key !== 'Enter' || e.nativeEvent.isComposing) return; const next = e.currentTarget.nextElementSibling; if (next instanceof HTMLInputElement) { e.preventDefault(); next.focus(); } }} />)}
          <button type="submit" className={styles.main} disabled={busy || !filled.length || left === 0}>{filled.length < TELE_WORDS ? `${filled.length}개만 내기` : '단어 5개 내기'}</button>
        </form>
      )}
      {error ? <p role="alert" className={styles.error}>{error}</p> : <p className={styles.soft} aria-live="polite">{sent !== null ? '냈어요! 결과를 기다려요.' : left === 0 ? '시간이 끝났어요.' : quiz ? '한 번 고르면 바꿀 수 없어요.' : '시간이 끝나면 적은 단어까지 저절로 내요.'}</p>}
    </>
  );
}

function Result({ view, mine }: { view: PlayView; mine: number | null }) {
  const r = view.result!, row = r.rows.find((x) => x.team === mine);
  return (
    <>
      {r.kind === 'quiz' ? <p className={styles.lead}>정답은 <b>{NUM[r.answer]} {view.round?.c?.[r.answer]}</b></p> : <p className={styles.lead}>주제 <b>{view.round?.q}</b></p>}
      <h2 className={styles.big}>{!row ? '이번 판은 쉬었어요' : row.gained ? `우리 팀 +${row.gained}점${row.first ? ' ⚡ 가장 먼저!' : ''}` : r.kind === 'telepathy' && row.sent < 2 && !row.ai ? '2명 이상 내야 통해요' : '이번엔 0점, 다음 판에 역전!'}</h2>
      {r.kind === 'telepathy' && row && <><p className={styles.lead}>텔레파시 <b>{row.match}%</b></p>{!!row.words?.length && <ul className={styles.sent}>{row.words.map((w) => <li key={w.w}>{w.w} <small>{w.n}명</small></li>)}</ul>}{row.ai && <p className={styles.soft}>🤖 AI 팀원이 적은 단어: {row.ai.join(', ')}</p>}</>}
      <Board view={view} mine={mine ?? undefined} />
    </>
  );
}

function Guide({ view }: { view: PlayView }) {
  const g = view.guide!;
  return <><p className={styles.kind}>🎁 오늘의 콘텐츠</p><h2 className={styles.big}>{g.title}</h2><p className={styles.text}>{g.body}</p>{g.href && <Link className={styles.main} href={g.href} target="_blank">바로 가기</Link>}</>;
}
