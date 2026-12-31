'use client';
import { useState } from 'react';
import { INVITE_DAYS, INVITE_MONTHLY, INVITE_STEP, INVITE_STEPS, inviteMessage, inviteUrl, type MyInvite } from '@/lib/invite/model';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://class.yuniq-coding.shop';

/** 초대 링크와 단계별 보상. 내 정보 칸과 마을 창이 같이 쓴다 */
export function InviteBody({ invite }: { invite: MyInvite }) {
  const url = inviteUrl(SITE, invite.code), text = inviteMessage(url, invite.amount), count = { join: invite.paid, quiz: invite.quiz, level: invite.level };
  const [say, setSay] = useState('');
  async function copy(value: string, done: string) {
    try { await navigator.clipboard.writeText(value); setSay(done); } catch { setSay('복사가 막혀 있어요. 위 주소를 길게 눌러 복사해 주세요.'); }
  }
  async function send() {
    if (typeof navigator.share !== 'function') return copy(text, '초대 글을 복사했어요. 친구에게 붙여 넣어 주세요.');
    try { await navigator.share({ text }); } catch { /* 보내기를 닫음 */ }
  }
  return (
    <>
      <p className="mt-1 text-sm leading-relaxed text-ink-soft">친구는 가입하면 <b className="text-ink">{invite.amount.toLocaleString()}개</b>, 나는 친구 한 명마다 <b className="text-ink">최대 {(INVITE_STEP * INVITE_STEPS.length).toLocaleString()}개</b>를 받아요.</p>
      <ol className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
        {INVITE_STEPS.map((s) => (
          <li key={s.key} className="rounded-xl bg-mocha-tint px-2 py-3 text-ink">
            <span className="block break-keep text-xs text-ink-soft">{s.when}</span>
            <b className="mt-1 block text-[17px]">+{INVITE_STEP}</b>
            {invite.joined > 0 && <span className="mt-0.5 block text-xs text-mocha-deep">{count[s.key]}명</span>}
          </li>
        ))}
      </ol>
      <p className="mt-3 select-all break-all rounded-xl bg-gardenia px-4 py-3 text-sm text-ink">{url}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={send} className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-mocha-deep">친구에게 보내기</button>
        <button type="button" onClick={() => copy(url, '링크를 복사했어요.')} className="rounded-xl border border-line-strong px-4 py-2.5 text-sm text-ink hover:border-mocha">링크 복사</button>
        <span role="status" className="text-xs text-mute">{say}</span>
      </div>
      {invite.joined > 0 && <p className="mt-3 text-sm text-ink">지금까지 친구 <b>{invite.joined}명</b>이 왔고, 발자국 <b>{invite.earned.toLocaleString()}개</b>를 받았어요.</p>}
      <p className="mt-2 text-xs leading-relaxed text-mute">가입한 지 {INVITE_DAYS}일 안의 새 친구만 돼요. 보상은 한 달에 새 친구 {INVITE_MONTHLY}명까지예요(이번 달 {invite.monthPaid}명).</p>
    </>
  );
}

// 친구 초대 (GAL-17): 링크를 보내면 친구와 내가 함께 발자국을 받는다
export default function InviteCard({ invite }: { invite: MyInvite }) {
  return (
    <section id="invite" aria-labelledby="invite-title" className="mt-3 scroll-mt-24 rounded-2xl border border-line-strong bg-paper px-5 py-4">
      <h2 id="invite-title" className="text-[17px] font-bold text-ink">친구 초대하고 둘 다 발자국 받기</h2>
      <InviteBody invite={invite} />
    </section>
  );
}
