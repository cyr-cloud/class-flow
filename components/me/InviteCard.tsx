'use client';
import { useState } from 'react';
import { INVITE_DAYS, INVITE_MONTHLY, inviteMessage, inviteUrl, type MyInvite } from '@/lib/invite/model';

// 친구 초대 (GAL-17): 링크를 보내면 친구와 내가 함께 발자국을 받는다
export default function InviteCard({ invite, site }: { invite: MyInvite; site: string }) {
  const url = inviteUrl(site, invite.code), text = inviteMessage(url, invite.amount);
  const [say, setSay] = useState('');
  async function copy(value: string, done: string) {
    try { await navigator.clipboard.writeText(value); setSay(done); } catch { setSay('복사가 막혀 있어요. 아래 주소를 길게 눌러 복사해 주세요.'); }
  }
  async function send() {
    if (typeof navigator.share !== 'function') return copy(text, '초대 글을 복사했어요. 친구에게 붙여 넣어 주세요.');
    try { await navigator.share({ text }); } catch { /* 보내기를 닫음 */ }
  }
  return (
    <section id="invite" aria-labelledby="invite-title" className="mt-3 scroll-mt-24 rounded-2xl border border-line-strong bg-paper px-5 py-4">
      <h2 id="invite-title" className="text-[17px] font-bold text-ink">친구 초대하고 둘 다 발자국 {invite.amount.toLocaleString()}개</h2>
      <p className="mt-1 text-sm leading-relaxed text-ink-soft">친구는 가입하면 바로, 나는 친구가 출석하거나 첫 문제를 풀면 받아요.</p>
      <p className="mt-3 select-all break-all rounded-xl bg-gardenia px-4 py-3 text-sm text-ink">{url}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={send} className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-mocha-deep">친구에게 보내기</button>
        <button type="button" onClick={() => copy(url, '링크를 복사했어요.')} className="rounded-xl border border-line-strong px-4 py-2.5 text-sm text-ink hover:border-mocha">링크 복사</button>
        <span role="status" className="text-xs text-mute">{say}</span>
      </div>
      {invite.joined > 0 && <p className="mt-3 text-sm text-ink">온 친구 <b>{invite.joined}명</b>, 선물 받음 <b>{invite.paid}번</b>{invite.waiting > 0 && `, 첫 공부를 기다리는 친구 ${invite.waiting}명`}</p>}
      <p className="mt-2 text-xs leading-relaxed text-mute">가입한 지 {INVITE_DAYS}일 안의 새 친구만 돼요. 나는 한 달에 {INVITE_MONTHLY}명까지 받을 수 있어요(이번 달 {invite.monthPaid}명).</p>
    </section>
  );
}
