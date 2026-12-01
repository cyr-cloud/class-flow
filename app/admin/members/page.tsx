import type { Metadata } from 'next';
import Link from 'next/link';
import { MEMBER_PAGE, memberLink, pageNumber, providerText, roleText, searchText, type MemberRow } from '@/lib/admin/members';
import { requireAdminPage } from '@/lib/auth/admin';
import { createUserClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '가입자 — ClassFlow', robots: { index: false } };

const dayFormat = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: '2-digit', month: 'numeric', day: 'numeric' });
const day = (iso: string | null) => (iso ? dayFormat.format(new Date(iso)) : '—');
const cell = 'whitespace-nowrap px-3 py-3';

// 가입자 목록 (ADM-04). 이메일은 가려서 보이고, 권한은 DB 함수가 다시 확인한다.
export default async function AdminMembersPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; page?: string | string[] }> }) {
  const { access } = await requireAdminPage('/admin/members');
  if (access !== 'admin') return null;
  const params = await searchParams;
  const q = searchText(params.q), page = pageNumber(params.page);
  const { data, error } = await (await createUserClient({ readOnly: true })).rpc('admin_members', { p_search: q, p_limit: MEMBER_PAGE, p_offset: (page - 1) * MEMBER_PAGE });
  const rows = (data ?? []) as MemberRow[];
  const total = rows[0]?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / MEMBER_PAGE));
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-16">
      <Link href="/admin" className="text-sm text-mute hover:text-mocha">← 관리자</Link>
      <p className="eyebrow mt-4">ADM-04</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">가입자</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">로그인 계정은 유코스토어와 함께 써요. 가입일이 비어 있으면 아직 클래스플로우 약관에 동의하지 않은 계정이에요. 이메일은 가려서 보이지만 전체 주소로 찾을 수 있어요.</p>

      <form action="/admin/members" className="mt-6 flex gap-2">
        <input name="q" defaultValue={q} maxLength={60} aria-label="닉네임이나 이메일로 찾기" placeholder="닉네임이나 이메일" className="min-w-0 flex-1 rounded-xl border border-line-strong bg-paper px-4 py-2.5 text-sm text-ink outline-none focus:border-mocha" />
        <button className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-mocha-deep">찾기</button>
        {q && <Link href="/admin/members" className="self-center px-2 text-sm text-mute hover:text-mocha">지우기</Link>}
      </form>

      {error ? (
        <p role="alert" className="mt-6 text-sm text-mocha-deep">가입자를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>
      ) : rows.length === 0 ? (
        <p className="mt-6 text-sm text-mute">{q ? '찾는 가입자가 없어요.' : page > 1 ? '이 쪽에는 가입자가 없어요.' : '아직 가입자가 없어요.'}</p>
      ) : (
        <>
          <p className="mt-6 text-sm text-ink-soft">{q ? `찾은 계정 ${total}개` : `전체 ${total}개`}</p>
          <div className="mt-2 overflow-x-auto rounded-2xl border border-line-strong bg-paper">
            <table className="w-full text-left text-sm">
              <thead className="bg-gardenia text-xs text-ink-soft">
                <tr>{['닉네임', '이메일', '로그인 방법', '가입일', '마지막 로그인', '결과물', '캐릭터'].map((h) => <th key={h} scope="col" className={`${cell} font-medium`}>{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((m, i) => (
                  <tr key={i}>
                    <td className={`${cell} font-semibold text-ink`}>
                      {m.nickname ?? <span className="font-normal text-mute">아직 없음</span>}
                      {roleText(m.roles).map((r) => <span key={r} className="ml-2 rounded-full bg-mocha-tint px-2 py-0.5 text-xs font-medium text-mocha-deep">{r}</span>)}
                      {m.banned && <span className="ml-2 rounded-full bg-mocha px-2 py-0.5 text-xs font-medium text-white">업로드 정지</span>}
                    </td>
                    <td className={`${cell} text-ink-soft`}>{m.email ?? '없음'}</td>
                    <td className={`${cell} text-ink-soft`}>{providerText(m.providers)}</td>
                    <td className={`${cell} tabular-nums text-ink-soft`}>{day(m.joined_at)}</td>
                    <td className={`${cell} tabular-nums text-ink-soft`}>{day(m.last_seen_at)}</td>
                    <td className={`${cell} text-right tabular-nums text-ink-soft`}>{m.posts}</td>
                    <td className={`${cell} text-right tabular-nums text-ink-soft`}>{m.characters}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <nav aria-label="쪽" className="mt-4 flex items-center justify-center gap-4 text-sm">
              {page > 1 ? <Link href={memberLink(q, page - 1)} className="text-ink hover:text-mocha">← 이전</Link> : <span className="text-mute">← 이전</span>}
              <span className="tabular-nums text-ink-soft">{page} / {pages}</span>
              {page < pages ? <Link href={memberLink(q, page + 1)} className="text-ink hover:text-mocha">다음 →</Link> : <span className="text-mute">다음 →</span>}
            </nav>
          )}
        </>
      )}
    </main>
  );
}
