'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type FormEvent } from 'react';
import { inviteUrl, type AdminCode } from '@/lib/invite/model';
import { saveInvite, type SaveInput } from './actions';

const input = 'mt-1 w-full rounded-lg border border-line-strong bg-paper px-3 py-2 text-sm text-ink', small = 'rounded-lg border border-line-strong px-3 py-1.5 text-sm text-ink-soft hover:border-mocha disabled:opacity-40';
function useSave() {
  const router = useRouter(), [message, setMessage] = useState(''), [pending, start] = useTransition();
  const save = (i: SaveInput, after?: () => void) => start(async () => {
    const r = await saveInvite(i).catch(() => null);
    setMessage(r?.message ?? '저장하지 못했어요. 다시 눌러 주세요.');
    if (r?.ok) { after?.(); router.refresh(); }
  });
  return { message, setMessage, pending, save };
}

export function NewCode() {
  const { message, pending, save } = useSave();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form), max = String(f.get('max')).trim();
    save({ code: String(f.get('code')), label: String(f.get('label')), amount: Number(f.get('amount')), max: max ? Number(max) : null, until: String(f.get('until')) || null, active: true }, () => form.reset());
  }
  return (
    <form onSubmit={submit} className="mt-4 grid gap-3 rounded-2xl border border-line bg-paper p-5 text-sm sm:grid-cols-2">
      <label>코드<input name="code" required maxLength={20} placeholder="파이썬" className={input} /></label>
      <label>어디에 쓰는지<input name="label" maxLength={60} placeholder="스레드: 파이썬 세 단계" className={input} /></label>
      <label>발자국<input name="amount" type="number" min={1} max={1000} defaultValue={300} required className={input} /></label>
      <label>몇 명까지(비우면 제한 없음)<input name="max" type="number" min={1} max={100000} className={input} /></label>
      <label>언제까지(비우면 계속)<input name="until" type="date" className={input} /></label>
      <div className="flex items-end gap-3"><button disabled={pending} className="rounded-lg bg-ink px-4 py-2 font-semibold text-white hover:bg-mocha-deep disabled:opacity-40">코드 만들기</button><span role="status" className="pb-2 text-xs text-mute">{message}</span></div>
    </form>
  );
}

export function CodeRow({ item, site }: { item: AdminCode; site: string }) {
  const { message, setMessage, pending, save } = useSave(), url = inviteUrl(site, item.code);
  return (
    <li className={`rounded-2xl border border-line bg-paper p-5 text-sm ${item.active ? '' : 'opacity-60'}`}>
      <p className="font-bold text-ink">{item.code} <span className="font-normal text-mute">{item.label}</span></p>
      <p className="mt-1 text-ink">가입하고 받은 사람 <b>{item.used}명</b>, 그중 공부를 시작한 사람 <b>{item.started}명</b></p>
      <p className="mt-1 text-xs text-mute">발자국 {item.amount.toLocaleString()}개, {item.max ? `${item.max.toLocaleString()}명까지` : '인원 제한 없음'}, {item.until ? `${item.until}까지` : '기한 없음'}{item.active ? '' : ', 꺼 둠'}</p>
      <p className="mt-2 select-all break-all rounded-lg bg-gardenia px-3 py-2 text-ink">{url}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className={small} onClick={() => navigator.clipboard.writeText(url).then(() => setMessage('복사했어요.'), () => setMessage('주소를 직접 골라 복사해 주세요.'))}>링크 복사</button>
        <button type="button" disabled={pending} className={small} onClick={() => save({ ...item, active: !item.active })}>{item.active ? '끄기' : '다시 켜기'}</button>
        <span role="status" className="text-xs text-mute">{message}</span>
      </div>
    </li>
  );
}
