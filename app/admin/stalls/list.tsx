import { STALL_KIND, STALL_STATE, stallMix, stallSend, stallWeekend } from '@/lib/space/stallModel';
import type { AdminStall } from '@/lib/space/stalls';
import { StallButtons } from './ui';

// 신청 목록(GAME-309): 주말마다 묶어서 보여 준다
export default function StallList({ list }: { list: AdminStall[] | null }) {
  const weeks = [...new Set((list ?? []).map((i) => i.week))];
  return (
    <>
      {!list ? <p className="mt-6 rounded-2xl bg-cream px-4 py-6 text-center text-sm">신청을 불러오지 못했어요. 새로고침해 주세요.</p>
        : !list.length ? <p className="mt-6 rounded-2xl border border-dashed border-line-strong px-4 py-8 text-center text-sm text-mute">아직 신청이 없어요.</p>
        : weeks.map((w) => <section key={w} className="mt-8"><h2 className="font-semibold text-ink">{stallWeekend(w)} <span className="font-normal text-ink-soft">승인 {list.filter((i) => i.week === w && (i.status === 'ok' || i.status === 'done')).length}/3, {stallSend(w)}에 전달</span></h2>
          <ul className="mt-3 grid gap-4 md:grid-cols-2">{list.filter((i) => i.week === w).map((i) => (
            <li key={i.id} className="rounded-2xl border border-line bg-paper p-4 text-sm">
              <ol className="grid grid-cols-3 gap-2 text-center">{i.pieces.map((p) => <li key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.image && <a href={p.image} target="_blank" rel="noopener noreferrer"><img src={p.image} alt={`${p.title} 그림`} className="mx-auto h-44 max-w-full object-contain" /></a>}
                <b className="block break-words">{p.n}. {p.title}</b><small className="text-ink-soft">{!p.characterName && `${STALL_KIND[p.kind]}, `}{p.characterName && `${p.characterName} (${p.character}번), `}예약 {p.count}명</small></li>)}</ol>
              <p className="mt-3 flex flex-wrap items-center gap-2"><b className="text-base text-ink">{i.title}</b><span className="rounded-full bg-cream px-2 py-0.5 text-xs">{stallMix(i.pieces)}</span><span className="rounded-full bg-mocha-tint px-2 py-0.5 text-xs font-medium text-mocha-deep">{i.status === 'wait' ? '확인해 주세요' : STALL_STATE[i.status]}</span></p>
              {i.about && <p className="mt-1 whitespace-pre-line break-words text-ink-soft">{i.about}</p>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <p className="mt-2 flex items-center gap-2">{i.logoImage && <img src={i.logoImage} alt="로고" className="h-10 w-10 rounded-full object-cover" />}<span>브랜드 <b>{i.brand}</b>{!i.brandOk && ' (처음 확인)'}{i.brandAbout && <small className="block text-ink-soft">{i.brandAbout}</small>}</span></p>
              <p className="mt-1 text-xs text-mute">신청한 사람 {i.who ?? '탈퇴한 회원'}{(i.status === 'ok' || i.status === 'done') && `, 천막 ${i.slot}번, 예약 ${i.count}개`}{i.reason && `, 이유: ${i.reason}`}</p>
              <StallButtons id={i.id} status={i.status}  />
            </li>))}</ul></section>)}
    </>
  );
}
