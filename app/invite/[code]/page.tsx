import type { Metadata } from 'next';
import Link from 'next/link';
import PageContainer from '@/components/PageContainer';
import { INVITE_DAYS, inviteCode, invitePath, type InvitePeek } from '@/lib/invite/model';
import { readMyInvite } from '@/lib/invite/store';
import { nicknameSetupPath } from '@/lib/profile/nickname';
import { signupState } from '@/lib/profile/setup';
import { DEFAULT_SHARE_IMAGE, shareMetadata } from '@/lib/share/meta';
import { createUserClient, currentUser } from '@/lib/supabase/server';
import AcceptButton from './AcceptButton';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = inviteCode((await params).code);
  return shareMetadata({ title: '초대 선물 — ClassFlow', shareTitle: '초대 선물이 도착했어요', description: '가입하고 발자국을 받아 보세요. 발자국으로 내 캐릭터 옷을 살 수 있어요.', path: code ? invitePath(code) : '/', image: DEFAULT_SHARE_IMAGE.url, imageAlt: 'ClassFlow', index: false });
}

// 초대 선물 받기 (GAL-17). 로그인하지 않아도 무엇을 받는지 먼저 보이고, 가입을 마치면 이 화면으로 돌아와 받는다.
export default async function InvitePage({ params }: Props) {
  const code = inviteCode((await params).code);
  const client = await createUserClient({ readOnly: true });
  const peek = code ? ((await client.rpc('invite_peek', { p_code: code })).data as InvitePeek | null) : null;
  const user = await currentUser();
  const done = user ? (await signupState(client, user.id)).complete : false;
  const mine = user && done ? await readMyInvite() : null;
  const box = 'mt-8 rounded-2xl border border-line bg-cream px-5 py-6 text-center text-sm leading-relaxed text-ink-soft';
  const go = 'mt-8 block w-full rounded-xl bg-ink px-5 py-4 text-center font-semibold text-white hover:bg-mocha-deep';

  return (
    <PageContainer width="narrow" className="py-16">
      <p className="eyebrow">INVITE</p>
      {!code || !peek?.ok ? (
        <>
          <h1 className="mt-3 text-2xl font-bold text-ink">쓸 수 없는 초대예요</h1>
          <p className={box}>코드가 틀렸거나 기간이 끝났어요. 보내 준 사람에게 링크를 다시 받아 주세요.</p>
          <Link href="/" className="mt-4 block text-center text-sm text-mocha hover:underline">첫 화면으로</Link>
        </>
      ) : (
        <>
          <h1 className="mt-3 text-2xl font-bold text-ink">{peek.friend ? '친구가 초대했어요!' : '초대 선물이 도착했어요!'}</h1>
          <p className="mt-3 leading-relaxed text-ink-soft">새로 가입하면 <b className="text-ink">발자국 {peek.amount.toLocaleString()}개</b>를 드려요. 문제를 풀면서 더 모으고, 내 캐릭터 옷도 살 수 있어요.</p>
          {!user ? (
            <Link href={'/login?next=' + encodeURIComponent(invitePath(code))} className={go}>가입하고 받기</Link>
          ) : !done ? (
            <Link href={nicknameSetupPath(invitePath(code))} className={go}>닉네임 정하고 받기</Link>
          ) : mine?.code === code ? (
            <p role="status" className={box}>내 초대 링크예요. 친구에게 보내 주세요.<br /><Link href="/me#invite" className="text-mocha underline underline-offset-2">내 정보에서 복사하기</Link></p>
          ) : mine?.used != null ? (
            <p role="status" className={box}>초대 선물은 이미 받았어요.<br /><Link href="/practice" className="text-mocha underline underline-offset-2">배움 오솔길로 가기</Link></p>
          ) : mine && !mine.fresh ? (
            <p role="status" className={box}>가입한 지 {INVITE_DAYS}일 안에만 받을 수 있는 선물이에요.<br />대신 <Link href="/me#invite" className="text-mocha underline underline-offset-2">친구를 초대하면</Link> 친구와 내가 함께 받아요.</p>
          ) : (
            <AcceptButton code={code} amount={peek.amount} />
          )}
          <ul className="mt-6 list-disc space-y-1 pl-5 text-xs leading-relaxed text-mute">
            <li>가입한 지 {INVITE_DAYS}일 안의 새 회원이 한 번만 받을 수 있어요.</li>
            {peek.friend && <li>초대한 친구도 내가 가입하고, 첫 퀴즈를 맞히고, 레벨 2가 될 때마다 발자국을 받아요.</li>}
            <li>발자국은 클래스플로우 안에서만 쓰고, 현금이나 상품으로 바꿀 수 없어요.</li>
          </ul>
        </>
      )}
    </PageContainer>
  );
}
