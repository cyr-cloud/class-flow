'use client';
// 서비스 페이지의 버튼들(GAL-18): 써 보러 가기, 후기 쓰기, 도움 됐어요, 고친 기록, 부탁하기, 신고, 지우기
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState, useTransition } from 'react';
import { askLaunch, deleteLaunch, fixLaunch, helpedLaunch, reportLaunch, reviewLaunch, visitLaunch, type LaunchDone } from '@/app/launch/actions';
import { LAUNCH, LAUNCH_REASONS, LAUNCH_RESULT, type LaunchResult } from '@/lib/launch/model';

const box = 'mt-1.5 w-full rounded-xl border border-line-strong bg-paper px-4 py-3 text-base text-ink placeholder:text-mute focus:border-mocha focus:outline-none';
const main = 'rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-mocha-deep disabled:opacity-60';
const sub = 'rounded-xl border border-line-strong bg-paper px-5 py-3 text-sm font-semibold text-ink hover:border-mocha hover:text-mocha disabled:opacity-60';
function useAct() {
  const router = useRouter(), [busy, start] = useTransition(), [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (act: () => Promise<LaunchDone>, done: (r: LaunchDone & { ok: true }) => string) => { setNote(null); start(async () => {
    const r = await act().catch(() => null);
    if (r?.ok) { setNote({ ok: true, text: done(r) }); router.refresh(); } else setNote({ ok: false, text: r?.message ?? '연결이 끊겼어요. 다시 눌러 주세요.' });
  }); };
  return { busy, note, run };
}
const Note = ({ note }: { note: { ok: boolean; text: string } | null }) => note && <p role={note.ok ? 'status' : 'alert'} className="mt-3 rounded-xl bg-mocha-tint px-4 py-2.5 text-sm font-semibold text-mocha-deep">{note.text}</p>;

export function VisitButton({ id, url }: { id: number; url: string }) {
  return <a href={url} target="_blank" rel="noopener noreferrer nofollow ugc" onClick={() => { void visitLaunch(id).catch(() => {}); }} className="block rounded-xl bg-mocha px-6 py-4 text-center font-bold text-white hover:bg-mocha-deep">써 보러 가기 ↗</a>;
}

export function ReviewForm({ id, questions }: { id: number; questions: string[] }) {
  const { busy, note, run } = useAct();
  const [result, setResult] = useState<LaunchResult | ''>(''), [stuck, setStuck] = useState(''), [good, setGood] = useState('');
  const left = LAUNCH.STUCK_MIN - stuck.trim().length;
  if (note?.ok) return <Note note={note} />;
  return (
    <form className="grid gap-5 rounded-2xl border border-line-strong bg-paper p-5" onSubmit={(e) => { e.preventDefault(); run(() => reviewLaunch(id, { result, stuck, good }), (r) => r.paid ? `후기 고마워요! 연료 1개를 받아서 지금 ${r.fuel}개예요.` : '후기 고마워요! 오늘 받을 수 있는 연료는 다 받았어요.'); }}>
      <fieldset><legend className="font-semibold text-ink">해 볼 일이 됐나요?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">{(Object.keys(LAUNCH_RESULT) as LaunchResult[]).map((k) => <label key={k} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-3 text-sm ${result === k ? 'border-mocha bg-mocha-tint font-semibold text-mocha-deep' : 'border-line-strong text-ink'}`}><input type="radio" name="result" checked={result === k} onChange={() => setResult(k)} className="accent-mocha" />{LAUNCH_RESULT[k]}</label>)}</div></fieldset>
      <label className="block font-semibold text-ink">어디서 멈칫했나요?<span className="block text-sm font-normal text-ink-soft">어느 화면에서 무엇을 누르려다 헷갈렸는지 적으면 가장 도움이 돼요.{questions.length > 0 && ' 만든 사람이 궁금해하는 것에도 답해 주세요.'}</span>
        <textarea rows={4} value={stuck} maxLength={LAUNCH.STUCK} onChange={(e) => setStuck(e.target.value)} placeholder="예: 책을 등록한 뒤에 저장됐는지 알 수 없어서 버튼을 두 번 눌렀어요." className={box} />
        <span className="mt-1 block text-xs font-normal text-ink-soft">{left > 0 ? `${left}자만 더 적어 주세요.` : '좋아요, 충분히 적었어요.'}</span></label>
      <label className="block font-semibold text-ink">계속 쓰고 싶은 점은요?<span className="ml-1.5 text-sm font-normal text-mute">안 써도 돼요</span>
        <input value={good} maxLength={LAUNCH.GOOD} onChange={(e) => setGood(e.target.value)} placeholder="예: 알림 글이 친절해서 좋았어요." className={box} /></label>
      <Note note={note} />
      <button type="submit" disabled={busy || !result || left > 0} className={main}>{busy ? '보내는 중…' : '후기 보내기'}</button>
    </form>
  );
}

export function HelpedButton({ id, review }: { id: number; review: number }) {
  const { busy, note, run } = useAct();
  return <span><button type="button" disabled={busy} onClick={() => run(() => helpedLaunch(id, review), () => '연료를 보냈어요.')} className="rounded-full border border-line-strong px-3 py-1.5 text-xs font-semibold text-ink hover:border-mocha hover:text-mocha disabled:opacity-60">🙏 도움 됐어요</button>{note && !note.ok && <span role="alert" className="ml-2 text-xs text-mocha-deep">{note.text}</span>}</span>;
}

/** 만든 사람만 보는 칸: 후기 부탁하기, 고친 것 적기, 고치기와 지우기 */
export function OwnerPanel({ id, fuel, want, reviewed }: { id: number; fuel: number; want: number; reviewed: boolean }) {
  const ask = useAct(), fix = useAct(), del = useAct(), router = useRouter(), [body, setBody] = useState('');
  return (
    <section aria-label="내 서비스 관리" className="grid gap-5 rounded-2xl border border-mocha bg-mocha-tint/50 p-5">
      <div><p className="font-semibold text-ink">⛽ 내 연료 {fuel}개, 부탁한 후기 {want}개</p><p className="mt-1 text-sm text-ink-soft">연료 1개로 후기 하나를 더 부탁할 수 있어요. 다른 서비스를 써 보고 후기를 쓰면 연료가 생겨요.</p>
        <div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={ask.busy || fuel < 1} onClick={() => ask.run(() => askLaunch(id), (r) => `부탁했어요. 남은 연료는 ${r.fuel}개예요.`)} className={main}>후기 하나 부탁하기</button><Link href="/launch" className={sub}>다른 서비스 써 보기</Link></div><Note note={ask.note} /></div>
      {reviewed && <form onSubmit={(e) => { e.preventDefault(); fix.run(() => fixLaunch(id, body), () => { setBody(''); return '고친 기록을 남겼어요. 후기를 썼던 사람도 다시 써 볼 수 있어요.'; }); }}>
        <label className="font-semibold text-ink">이렇게 고쳤어요<span className="block text-sm font-normal text-ink-soft">후기를 보고 바꾼 것을 {LAUNCH.FIX_MIN}자 이상 적어 주세요. 하루에 두 번까지 적을 수 있어요.</span><textarea rows={2} value={body} maxLength={LAUNCH.FIX} onChange={(e) => setBody(e.target.value)} placeholder="예: 저장하면 「저장했어요」라는 안내가 나오게 바꿨어요." className={box} /></label>
        <button type="submit" disabled={fix.busy || body.trim().length < LAUNCH.FIX_MIN} className={`${main} mt-2`}>고친 기록 남기기</button><Note note={fix.note} /></form>}
      <div className="flex flex-wrap items-center gap-2 border-t border-line-strong pt-4"><Link href={`/launch/${id}/edit`} className={sub}>내용 고치기</Link>
        <button type="button" disabled={del.busy} className={sub} onClick={() => { if (confirm('이 서비스를 지울까요? 받은 후기도 함께 안 보이게 돼요.')) del.run(async () => { const r = await deleteLaunch(id); if (r.ok) router.push('/launch?deleted=1'); return r; }, () => '지웠어요.'); }}>지우기</button><Note note={del.note} /></div>
    </section>
  );
}

export function LaunchReport({ target, id, login }: { target: 'launch' | 'review'; id: number; login: string | null }) {
  const { busy, note, run } = useAct(), name = useId(), [open, setOpen] = useState(false), [reason, setReason] = useState(''), [detail, setDetail] = useState('');
  const link = 'text-xs text-mute underline-offset-2 hover:text-mocha hover:underline';
  if (login) return <Link href={login} className={link}>신고</Link>;
  if (note?.ok) return <span role="status" className="text-xs text-ink-soft">{note.text}</span>;
  if (!open) return <button type="button" onClick={() => setOpen(true)} className={link}>신고</button>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); run(() => reportLaunch(target, id, reason, detail), () => '신고를 접수했어요. 고마워요.'); }} className="mt-2 w-full basis-full rounded-xl border border-line-strong bg-paper p-4 text-sm">
      <fieldset className="grid gap-1.5"><legend className="mb-1 font-semibold text-ink">왜 신고하나요?</legend>{LAUNCH_REASONS.map((r) => <label key={r.value} className="flex items-center gap-2 text-ink-soft"><input type="radio" name={name} checked={reason === r.value} onChange={() => setReason(r.value)} className="accent-mocha" />{r.label}</label>)}</fieldset>
      <input aria-label="자세한 내용" value={detail} maxLength={300} onChange={(e) => setDetail(e.target.value)} placeholder="자세한 내용(안 써도 돼요)" className={box} />
      <Note note={note} /><div className="mt-3 flex gap-2"><button type="submit" disabled={busy || !reason} className={main}>신고하기</button><button type="button" onClick={() => setOpen(false)} className={sub}>그만두기</button></div>
    </form>
  );
}
