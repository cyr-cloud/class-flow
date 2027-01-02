'use client';
// 레크레이션 강사 화면 (CLS-148). 프로젝터에 띄우는 큰 화면이라 정답은 공개하기 전까지 나오지 않는다. seat면 오피스 대표 자리의 작은 창
import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { KIND, shortTeams, type Player } from '@/lib/play/model';
import type { HostCommand } from '@/lib/play/store';
import Board from './Board';
import { playPost, usePlay } from './usePlay';
import styles from './Play.module.css';

const NUM = ['①', '②', '③', '④'];
export default function Host({ code, host, joinUrl, backHref, seat = false }: { code: string; host: string; joinUrl: string; backHref: string; seat?: boolean }) {
  const { view, gone, load, ready, left } = usePlay(code, host);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const [pick, setPick] = useState<Player | null>(null), [rename, setRename] = useState<number | null>(null);
  const run = async (c: HostCommand) => {
    if (busy) return;
    setBusy(true);
    setError((await playPost(code, { 'x-play-host': host }, c)) ?? '');
    await load();
    setBusy(false);
  };
  const forward = useRef<() => void>(() => {});
  useEffect(() => {
    if (seat) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight' && !e.repeat && !(e.target instanceof HTMLElement && e.target.closest('input, select, textarea'))) { e.preventDefault(); forward.current(); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [seat]);
  const at = view?.step.at, everyone = view?.host?.players ?? [], people = everyone.filter((p) => p.team >= 0), free = everyone.filter((p) => p.team < 0);
  const canGo = !!view && !(at === 'ask' && ready > 0) && at !== 'done' && !(at === 'lobby' && !people.length);
  useEffect(() => { forward.current = () => { if (view && canGo) void run({ do: 'next', rev: view.rev }); }; });
  if (gone) return <div className={seat ? styles.seat : styles.stage}><p className={styles.lead}>{gone}</p><a className={styles.ghost} href={backHref}>차시 화면으로</a></div>;
  if (!view) return <div className={seat ? styles.seat : styles.stage}><p className={styles.soft}>불러오는 중이에요.</p></div>;
  const it = view.item, kind = it ? KIND[it.kind] : null, sent = Object.values(view.host?.sent ?? {}).reduce((a, b) => a + b, 0);
  const lastRound = !!it && !!view.round && view.round.no === it.rounds, lastItem = !it || it.no === it.total;
  const label = at === 'lobby' ? '시작하기' : at === 'intro' ? (it?.kind === 'quiz' ? '1번 문제 내기' : '첫 주제 내기') : at === 'ask' ? '결과 공개' : at === 'result' ? (!lastRound ? (it?.kind === 'quiz' ? '다음 문제' : '다음 주제') : !lastItem ? '다음 게임' : '마무리') : '최종 순위';
  const helped = shortTeams(people, view.size);
  const byTeam = view.teams.map((name, i) => ({ name, i, list: people.filter((p) => p.team === i) }));
  const join = (
    <div className={styles.joinBox}>
      <QRCodeSVG value={joinUrl} size={360} level="M" marginSize={2} className={styles.qr} role="img" aria-label="학생 입장 QR코드" />
      <p className={styles.soft}>휴대폰으로 찍거나 주소로 들어와요</p>
      <p className={styles.url}>{joinUrl.replace(/^https?:\/\//, '')}</p>
    </div>
  );
  return (
    <div className={seat ? styles.seat : styles.stage}>
      <header className={styles.bar}>
        <b>{kind ? `${kind.icon} ${it!.title}` : '🎮 팀 게임'}</b>
        {it && <span>{it.no}번째 게임{view.round ? `, ${view.round.no} / ${it.rounds}` : ''}</span>}
        <span className={styles.grow} />
        {at !== 'lobby' && at !== 'done' && free.map((p) => <button key={p.pid} type="button" className={styles.chip} title="팀이 없어요. 눌러서 팀에 넣기" onClick={() => setPick(p)}>팀 없음: {p.name}</button>)}
        {at === 'ask' && !ready && <strong role="timer" className={styles.timer} data-hurry={left <= 5 || undefined}>{left}</strong>}
      </header>

      <main className={styles.main2} data-split={(at === 'result' && !seat) || undefined}>
        {at === 'lobby' && (
          <div className={styles.lobby}>
            {!seat && join}
            <div>
              <h1 className={styles.huge}>팀을 만들고 팀원을 초대하세요</h1>
              <p className={styles.lead}>팀장 한 명이 팀을 만들고, 팀원 이름을 눌러 초대해요. <b>{everyone.length}명</b> 들어왔어요</p>
              {free.length > 0 && <div className={styles.free}><b>초대를 기다리는 사람 {free.length}명</b>{free.map((p) => <button key={p.pid} type="button" className={styles.chip} title="눌러서 팀에 넣기" onClick={() => setPick(p)}>{p.name}</button>)}</div>}
              <ul className={styles.roster}>
                {byTeam.map((t) => (
                  <li key={t.i} data-full={t.list.length > 0 || undefined}>
                    {rename === t.i
                      ? <form onSubmit={(e) => { e.preventDefault(); const name = String(new FormData(e.currentTarget).get('name') ?? ''); setRename(null); void run({ do: 'name', team: t.i, name }); }}><input name="name" defaultValue={t.name} maxLength={12} autoFocus aria-label="팀 이름" /></form>
                      : <button type="button" className={styles.teamName} title="눌러서 팀 이름 바꾸기" onClick={() => setRename(t.i)}>{t.name} <small>{t.list.length}명</small></button>}
                    <div>{t.list.map((p) => <button key={p.pid} type="button" className={styles.chip} title="눌러서 팀 옮기기" onClick={() => setPick(p)}>{p.name}</button>)}</div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
        {at === 'intro' && kind && it && <div className={styles.center}><p className={styles.emoji}>{kind.icon}</p><h1 className={styles.huge}>{it.title}</h1><ul className={styles.rules}>{kind.rules.map((r) => <li key={r}>{r}</li>)}{it.kind === 'telepathy' && helped.length > 0 && <li>🤖 AI 팀원이 들어가는 팀: <b>{helped.map((t) => view.teams[t]).join(', ')}</b><br />AI는 다른 팀이 적은 단어에서 5개를 뽑아 답해요</li>}</ul><p className={styles.lead}>한 {it.kind === 'quiz' ? '문제' : '판'}에 {it.seconds}초, 모두 {it.rounds}{it.kind === 'quiz' ? '문제' : '판'}</p></div>}
        {at === 'ask' && view.round && (
          <div className={styles.center}>
            {view.round.x > 1 && <p className={styles.chance} data-x={view.round.x}>x{view.round.x} {view.round.x === 4 ? '역전 찬스!' : '찬스!'}</p>}
            {ready > 0 || !view.round.q ? <p className={styles.count}>{ready || '…'}</p> : <>
              <h1 className={styles.huge}>{view.round.q}</h1>
              {it?.kind === 'quiz' ? <ol className={styles.show}>{view.round.c?.map((c, i) => <li key={i}>{NUM[i]} {c}</li>)}</ol> : <p className={styles.lead}>떠오르는 단어 5개! 팀원과 통해야 점수예요</p>}
              <p className={styles.lead}>낸 사람 <b>{sent} / {people.length}명</b></p>
              <ul className={styles.sentTeams}>{byTeam.filter((t) => t.list.length).map((t) => <li key={t.i} data-done={(view.host?.sent[t.i] ?? 0) >= t.list.length || undefined}>{t.name} {view.host?.sent[t.i] ?? 0}/{t.list.length}</li>)}</ul>
            </>}
          </div>
        )}
        {at === 'result' && view.result && view.round && <>
          <div>
            {view.result.kind === 'quiz' ? <>
              <h1 className={styles.mid}>{view.round.q}</h1>
              <ol className={styles.show} data-one>{view.round.c?.map((c, i) => <li key={i} data-right={(view.result!.kind === 'quiz' && view.result!.answer === i) || undefined}>{NUM[i]} {c}<small>{view.result!.kind === 'quiz' ? view.result!.counts[i] : 0}명</small></li>)}</ol>
              {view.result.rows.some((r) => r.first) && <p className={styles.lead}>⚡ 가장 먼저 맞힌 팀 <b>{view.teams[view.result.rows.find((r) => r.first)!.team]}</b></p>}
            </> : <>
              <h1 className={styles.mid}>{view.round.q}</h1>
              <ul className={styles.tele}>{view.result.rows.map((r) => <li key={r.team}><b>{view.teams[r.team]}</b><strong>{r.match}%</strong><span>{r.ai && <em className={styles.bot} title="AI 팀원이 함께했어요">🤖</em>}{r.sent < 2 && !r.ai ? '2명 이상 내야 통해요' : r.words?.length ? r.words.slice(0, 3).map((w) => <i key={w.w}>{w.w}<small>{w.n}명</small></i>) : '하나도 안 통했어요'}</span></li>)}</ul>
            </>}
          </div>
          {!seat && <Board view={view} />}
        </>}
        {at === 'guide' && view.guide && <div className={styles.center}><p className={styles.kind}>🎁 오늘의 콘텐츠</p><h1 className={styles.huge}>{view.guide.title}</h1><p className={styles.text}>{view.guide.body}</p></div>}
        {at === 'done' && <div className={styles.center}><h1 className={styles.huge}>🏆 오늘의 최종 순위</h1><Board view={view} final /></div>}
      </main>

      {error && <p role="alert" className={styles.error}>{error}</p>}
      <footer className={styles.bar}>
        <a className={styles.ghost} href={backHref}>{at === 'done' ? '차시 화면으로' : '나가기'}</a>
        {at !== 'done' && <label className={styles.check}><input type="checkbox" checked={view.host?.office ?? false} disabled={busy} onChange={(e) => void run({ do: 'office', on: e.target.checked })} />오피스에도 띄우기</label>}
        {at !== 'lobby' && at !== 'done' && !seat && <span className={styles.soft}>코드 <b>{code}</b></span>}
        <span className={styles.grow} />
        {at === 'ask' && <button type="button" className={styles.ghost} disabled={busy} onClick={() => void run({ do: 'again', rev: view.rev })}>이 판 다시</button>}
        {at !== 'done' && <button type="button" className={styles.ghost} disabled={busy} onClick={() => { if (window.confirm(at === 'lobby' ? '시작하지 않고 닫을까요? 들어온 사람과 팀은 지워져요.' : '지금 점수로 끝낼까요? 학생 이름과 답은 지워져요.')) void run({ do: 'end' }); }}>{at === 'lobby' ? '이 판 닫기' : '여기서 끝내기'}</button>}
        {at !== 'done' && <button type="button" className={styles.main} data-time={(at === 'ask' && left === 0 && !ready) || undefined} disabled={busy || !canGo} onClick={() => forward.current()}>{label}</button>}
      </footer>

      {pick && (
        <div className={styles.veil} role="dialog" aria-modal="true" aria-label="팀 옮기기" onClick={() => setPick(null)}>
          <div className={styles.card} onClick={(e) => e.stopPropagation()}>
            <h2 className={styles.big}>{pick.name}님을 어느 팀에 넣을까요?</h2>
            <div className={styles.teams}>{view.teams.map((t, i) => <button key={i} type="button" data-on={pick.team === i || undefined} onClick={() => { void run({ do: 'move', pid: pick.pid, team: i }); setPick(null); }}>{t}</button>)}</div>
            <p className={styles.pair}><button type="button" className={styles.ghost} onClick={() => { void run({ do: 'out', pid: pick.pid }); setPick(null); }}>명단에서 빼기</button><button type="button" className={styles.ghost} onClick={() => setPick(null)}>닫기</button></p>
          </div>
        </div>
      )}
    </div>
  );
}
