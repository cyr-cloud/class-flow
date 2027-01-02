'use client';
// 수업이 끝난 뒤 참여 보상 고르기: 뽑기 또는 발자국 (CLS-139)
import { useActionState, useState } from 'react';
import { topOf } from '@/lib/live/participants';
import { giveReward } from './dayActions';

interface Props {
  slug: string; day: string; dayId: string; title: string; studentPath: string;
  people: { name: string; score: number }[];
  given: { amount: number; top: number | null } | null; claimed: number;
}

const DRAW_URL = 'https://www.yuniq-coding.shop/draw';

/** 칭찬 뽑기판(yuniq-coding.shop/draw)을 그날 명단으로 연다. 이름은 # 뒤에 실어 서버로 나가지 않는다. 판은 k마다(차시, 받을 사람) 따로 저장된다 */
export function drawHref(board: string, title: string, names: string[]) {
  const bytes = new TextEncoder().encode(JSON.stringify({ k: board, t: title, n: names }));
  return `${DRAW_URL}#r=${btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}

export function DayRewardBox({ slug, day, dayId, title, studentPath, people, given, claimed }: Props) {
  const [state, action, pending] = useActionState(giveReward, {} as { message?: string });
  const [out, setOut] = useState<string[]>([]);
  const [amount, setAmount] = useState(50);
  const [copied, setCopied] = useState(false);
  const [top, setTop] = useState<number | null>(null);
  const picked = topOf(people, top), names = picked.map((p) => p.name).filter((n) => !out.includes(n));
  const who = (t: number | null) => (t === null ? '참여한 학생 모두' : t === 1 ? '참여 랭킹 1등' : `참여 랭킹 ${t}등까지`);
  const hidden = <><input type="hidden" name="slug" value={slug} /><input type="hidden" name="day" value={day} /></>;
  const main = 'rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-mocha-deep disabled:opacity-40';
  const sub = 'rounded-full border border-line-strong px-4 py-2 text-sm font-medium text-ink hover:border-mocha hover:text-mocha disabled:opacity-40';
  return (
    <section aria-labelledby="reward-title" className="mt-6 overflow-hidden rounded-2xl border border-line-strong bg-paper">
      <h2 id="reward-title" className="border-b border-line bg-gardenia px-5 py-3 text-sm font-bold text-ink">🎁 참여 보상 <span className="ml-1 font-normal text-ink-soft">오늘 참여한 학생 {people.length}명</span></h2>
      {people.length === 0 ? <p className="px-5 py-4 text-sm text-ink-soft">이름을 적고 참여한 학생이 아직 없어요. 퀴즈, 설문, 실습 체크, 결과물 가운데 하나라도 한 학생이 여기에 나와요.</p> : (
        <div className="flex flex-wrap gap-2 px-5 py-4">
          <div role="group" aria-label="보상 받을 사람" className="mb-1 flex w-full flex-wrap items-center gap-2">
            <span className="mr-1 text-sm font-semibold text-ink">받을 사람</span>
            {([[null, '모두'], [1, '1등만'], [3, '3등까지']] as const).map(([t, name]) => (
              <button key={name} type="button" aria-pressed={top === t} onClick={() => setTop(t)}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium ${top === t ? 'border-ink bg-ink text-white' : 'border-line-strong text-ink'}`}>{name}</button>
            ))}
            {top !== null && <span className="text-sm text-ink-soft">{picked.length}명{picked.length > top ? ', 동점이라 같이 받아요' : ''}</span>}
          </div>
          {picked.map((p) => {
            const off = out.includes(p.name);
            return (
              <button key={p.name} type="button" aria-pressed={!off} onClick={() => setOut((v) => (off ? v.filter((n) => n !== p.name) : [...v, p.name]))}
                className={`rounded-full border px-3 py-1 text-sm ${off ? 'border-line text-mute line-through' : 'border-line-strong text-ink'}`}>
                {p.name} <span className="tabular-nums text-xs text-mute">{p.score}점</span>
              </button>
            );
          })}
          <p className="w-full text-xs text-mute">이름을 누르면 뽑기 명단에서 빠져요. 발자국에는 영향이 없어요.</p>
        </div>
      )}
      <div className="grid border-t border-line md:grid-cols-2 md:divide-x md:divide-line">
        <div className="flex flex-col items-start gap-3 px-5 py-5">
          <h3 className="font-bold text-ink">뽑기로 상품 주기</h3>
          <p className="break-keep text-sm text-ink-soft">{top === null ? '참여한 학생이' : '고른 학생이'} 명단에 들어간 칭찬 뽑기판이 새 탭에서 열려요. 뽑기권은 한 장씩 들어 있고, 상품은 뽑기판에서 바꿔요.</p>
          {names.length > 0
            ? <a href={drawHref(top ? `${dayId}-top${top}` : dayId, title, names)} target="_blank" rel="noopener" className={`${main} mt-auto`}>{names.length}명으로 뽑기판 열기 ↗</a>
            : <span className="mt-auto text-sm text-mute">뽑을 학생이 없어요.</span>}
        </div>
        <div className="flex flex-col items-start gap-3 border-t border-line px-5 py-5 md:border-t-0">
          <h3 className="font-bold text-ink">발자국 주기</h3>
          {given ? (
            <>
              <p className="break-keep text-sm text-ink-soft"><b className="text-ink">{who(given.top)}</b>에게 <b className="text-ink">{given.amount}개</b>씩 주기로 했어요. 지금까지 <b className="text-ink">{claimed}명</b>이 받았어요. 아직 로그인하지 않은 학생은 학생 차시 페이지에서 로그인하면 받아요.</p>
              <button type="button" className={`${sub} mt-auto`} onClick={() => {
                void navigator.clipboard.writeText(`오늘 수업에 참여해 주셔서 고마워요! ${given.top ? who(given.top) : '참여 보상'}${given.top ? '에 든 분께' : '으로'} 발자국 ${given.amount}개를 드려요. 수업에 들어왔던 브라우저로 아래 링크를 열고 로그인하면 받을 수 있어요.\n${location.origin}${studentPath}`).then(() => setCopied(true), () => setCopied(false));
              }}>{copied ? '복사했어요' : '학생에게 보낼 안내 복사'}</button>
            </>
          ) : (
            <form action={action} className="flex w-full flex-1 flex-col items-start gap-3" onSubmit={(e) => { if (!confirm(`${who(top)}에게 발자국을 ${amount}개씩 줄까요?${top ? `\n${picked.map((p) => p.name).join(', ')}` : ''}\n\n차시마다 한 번만 줄 수 있고, 준 뒤에는 개수를 바꾸거나 되돌릴 수 없어요.`)) e.preventDefault(); }}>
              {hidden}<input type="hidden" name="top" value={top ?? ''} />
              <p className="break-keep text-sm text-ink-soft">로그인하고 참여한 학생은 바로 받아요. 로그인하지 않은 학생은 나중에 로그인해서 받을 수 있어요.</p>
              <fieldset className="flex flex-wrap gap-2">
                <legend className="sr-only">한 사람에게 줄 발자국 수</legend>
                {[10, 30, 50, 100].map((n) => (
                  <label key={n} className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-mocha ${amount === n ? 'border-ink bg-ink text-white' : 'border-line-strong text-ink'}`}>
                    <input type="radio" name="amount" value={n} checked={amount === n} onChange={() => setAmount(n)} className="sr-only" />{n}개
                  </label>
                ))}
              </fieldset>
              <button className={`${main} mt-auto`} disabled={pending || !picked.length}>{pending ? '주는 중…' : top ? `${top === 1 ? '1등에게' : `${top}등까지`} ${amount}개씩 주기` : `한 사람에 ${amount}개씩 주기`}</button>
            </form>
          )}
          {state.message && <p role="alert" className="text-sm text-mocha-deep">{state.message}</p>}
        </div>
      </div>
    </section>
  );
}
