import Link from 'next/link';
import { percentOf, zoneSummary, type ZoneStatsRaw } from '@/lib/admin/zones';
import { requireAdminPage } from '@/lib/auth/admin';
import { characterFiles } from '@/lib/characters/files';
import { createUserClient } from '@/lib/supabase/server';
import PageContainer from '@/components/PageContainer';

export const dynamic = 'force-dynamic';

// 존 열림 현황 (GAME-92): 회원이 어느 존·컬렉션까지 열었는지 숫자로만 본다. 다음 존을 무엇으로 만들지 고르는 데 쓴다.
export default async function AdminZonesPage() {
  const { access } = await requireAdminPage('/admin/zones');
  if (access !== 'admin') return null;
  const client = await createUserClient({ readOnly: true });
  const [{ data, error }, files] = await Promise.all([client.rpc('admin_zone_stats'), characterFiles().catch(() => null)]);
  const s = zoneSummary(error ? null : (data as ZoneStatsRaw | null), files?.roster ?? []);
  const failed = Boolean(error) || !files;
  const maxOpened = Math.max(1, ...s.collections.map((c) => c.opened));

  const cards = [
    { label: '가입한 회원', value: s.members },
    { label: '캐릭터를 가진 회원', value: s.withCharacter },
    ...s.zones.map((z) => ({ label: `${z.name} 존 입장 가능`, value: z.entered, sub: `${percentOf(z.entered, s.members)}%` })),
  ];

  return (
    <PageContainer className="py-16">
      <Link href="/admin" className="text-sm text-mute hover:text-mocha">← 관리자</Link>
      <p className="eyebrow mt-4">GAME-92</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">존 열림 현황</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        존은 <b className="text-ink">그 컬렉션 캐릭터를 하나라도 가지면</b> 열려요. 마을과 오피스는 모두에게 열려 있어요.
        관리자 계정은 빼고 세요. 컬렉션마다 「누가 열었나」를 펼치면 연 회원 닉네임이 보여요(★ = 다 모음).
      </p>
      {failed && <p className="mt-4 rounded-xl bg-cream px-4 py-3 text-sm text-mocha-deep">일부를 불러오지 못했어요. 새로 고침해 주세요.</p>}

      <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-line bg-paper px-4 py-3">
            <dt className="text-xs text-mute">{c.label}</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums text-ink">
              {c.value}
              {'sub' in c && <span className="ml-1 text-sm font-medium text-mute">{c.sub}</span>}
            </dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="collections" className="mt-12">
        <h2 id="collections" className="font-semibold text-ink">컬렉션별로 연 회원</h2>
        <p className="mt-1 text-xs text-mute">막대는 연 회원 수, 오른쪽은 회원 대비 비율과 다 모은 회원이에요. 존이 아직 없는 컬렉션은 「존 없음」이에요.</p>
        <ul className="mt-4 grid gap-2">
          {s.collections.map((c) => (
            <li key={c.name} className="grid grid-cols-[9.5rem_1fr_8rem] items-center gap-3 text-sm">
              <span className="leading-tight text-ink">
                <span className="block">{c.name}</span>
                <span className="block text-xs text-mute">{c.space ? '존' : '존 없음'}</span>
              </span>
              <span className="h-3 rounded-full bg-cream" aria-hidden="true">
                <span className="block h-3 rounded-full bg-mocha" style={{ width: `${Math.round((c.opened / maxOpened) * 100)}%` }} />
              </span>
              <span className="text-right text-xs tabular-nums text-ink-soft">
                <b className="text-sm text-ink">{c.opened}</b> · {percentOf(c.opened, s.members)}% · 다 모음 {c.completed}
              </span>
              {c.who.length > 0 && (
                <details className="col-span-3 -mt-1 mb-1 rounded-xl bg-paper px-3 py-2 text-xs text-ink-soft">
                  <summary className="cursor-pointer select-none text-mute hover:text-mocha">누가 열었나 · {c.who.length}명</summary>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {c.who.map((name, i) => (
                      <li key={`${name}-${i}`} className="rounded-full border border-line bg-white px-2 py-0.5 text-ink">
                        {c.done.includes(name) && <span aria-label="다 모음" className="mr-0.5 text-mocha">★</span>}{name}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="furthest" className="mt-12">
        <h2 id="furthest" className="font-semibold text-ink">가장 멀리 연 컬렉션</h2>
        <p className="mt-1 text-xs text-mute">회원마다 연 컬렉션 중 가장 뒤의 것 하나로만 세요. 뒤쪽이 많아지면 다음 존이 필요하다는 뜻이에요.</p>
        {s.furthest.length === 0 ? (
          <p className="mt-3 text-sm text-mute">아직 없어요.</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {s.furthest.map((r) => (
              <li key={r.name} className="rounded-full border border-line bg-paper px-3 py-1 text-sm text-ink">
                {r.name} <b className="tabular-nums">{r.count}</b>명
              </li>
            ))}
          </ul>
        )}
      </section>
    </PageContainer>
  );
}
