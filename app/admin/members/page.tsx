import type { Metadata } from 'next';
import Link from 'next/link';
import { MEMBER_FILTERS, MEMBER_PAGE, MEMBER_SORTS, memberFilter, memberLink, memberSort, pageNumber, providerText, roleText, searchText, type MemberRow, type MemberSort } from '@/lib/admin/members';
import { requireAdminPage } from '@/lib/auth/admin';
import { levelOf } from '@/lib/footprints/level';
import { createUserClient } from '@/lib/supabase/server';
import { BanControls } from '../reports/ui';
import TeacherRequests, { type TeacherRequestRow } from './TeacherRequests';
import PageContainer from '@/components/PageContainer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '가입자 — ClassFlow', robots: { index: false } };

const dayFormat = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: '2-digit', month: 'numeric', day: 'numeric' });
const day = (iso: string | null) => (iso ? dayFormat.format(new Date(iso)) : '—');
const cell = 'whitespace-nowrap px-2.5 py-3'; // 칸이 많아 넓은 화면을 다 쓰고 좁게 띄운다(2026-12-03 「잘려 표가」)
/** 눌러서 정렬할 수 있는 칸 제목 */
const SORT_BY: Record<string, MemberSort | undefined> = { 가입일: 'recent', 결과물: 'posts', 레벨: 'level', 경험치: 'level', 캐릭터: 'characters', '보유 발자국': 'footprints' };

// 가입자 목록 (ADM-04). 이메일은 가려서 보이고, 권한은 DB 함수가 다시 확인한다.
export default async function AdminMembersPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; page?: string | string[]; filter?: string | string[]; sort?: string | string[] }> }) {
  const { access, userId } = await requireAdminPage('/admin/members');
  if (access !== 'admin') return null;
  const params = await searchParams;
  const q = searchText(params.q), page = pageNumber(params.page), filter = memberFilter(params.filter), sort = memberSort(params.sort);
  const { data, error } = await (await createUserClient({ readOnly: true })).rpc('admin_members', { p_search: q, p_limit: MEMBER_PAGE, p_offset: (page - 1) * MEMBER_PAGE, p_filter: filter, ...(sort !== 'recent' ? { p_sort: sort } : {}) });
  const rows = (data ?? []) as MemberRow[];
  // 강사 신청(CLS-67) — 심사 중인 것만, 오래된 것부터
  const { data: asks } = await (await createUserClient({ readOnly: true })).rpc('admin_instructor_requests');
  const teacherAsks = (asks ?? []) as TeacherRequestRow[];
  const total = rows[0]?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / MEMBER_PAGE));
  return (
    <PageContainer className="py-16">
      <Link href="/admin" className="text-sm text-mute hover:text-mocha">← 관리자</Link>
      <p className="eyebrow mt-4">ADM-04</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">가입자</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">로그인 계정은 유코스토어와 함께 써요. 가입일이 비어 있으면 아직 클래스플로우 약관에 동의하지 않은 계정이에요. 이메일은 가려서 보이지만 전체 주소로 찾을 수 있어요. 레벨은 퀴즈와 출석으로 쌓은 공부 경험치로 계산하고, 보유 발자국은 지금 가진 발자국(얻은 것에서 쓴 것을 뺀 값)이에요. 캐릭터 수는 관리자용 캐릭터를 빼고 세요. 정지하면 결과물, 댓글, 이미지를 올리지 못하고 캐릭터와 마을을 쓰지 못해요. 로그인과 수업 보기는 그대로예요.</p>

      {teacherAsks.length > 0 && <TeacherRequests rows={teacherAsks} />}

      <nav aria-label="보기" className="mt-6 flex flex-wrap gap-2">
        {MEMBER_FILTERS.map(([key, label]) => (
          <Link key={key} href={memberLink(q, 1, key, sort)} aria-current={key === filter ? 'page' : undefined} className={`rounded-full border px-4 py-1.5 text-sm ${key === filter ? 'border-ink bg-ink text-white' : 'border-line-strong text-ink-soft hover:border-mocha'}`}>{label}</Link>
        ))}
      </nav>
      <form action="/admin/members" className="mt-3 flex gap-2">
        {filter !== 'all' && <input type="hidden" name="filter" value={filter} />}
        {sort !== 'recent' && <input type="hidden" name="sort" value={sort} />}
        <input name="q" defaultValue={q} maxLength={60} aria-label="닉네임이나 이메일로 찾기" placeholder="닉네임이나 이메일" className="min-w-0 flex-1 rounded-xl border border-line-strong bg-paper px-4 py-2.5 text-sm text-ink outline-none focus:border-mocha" />
        <button className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-mocha-deep">찾기</button>
        {q && <Link href={memberLink('', 1, filter, sort)} className="self-center px-2 text-sm text-mute hover:text-mocha">지우기</Link>}
      </form>
      <nav aria-label="정렬" className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-mute">정렬</span>
        {MEMBER_SORTS.map(([key, label]) => (
          <Link key={key} href={memberLink(q, 1, filter, key)} aria-current={key === sort ? 'true' : undefined} className={`rounded-full border px-3 py-1 ${key === sort ? 'border-mocha bg-mocha-tint font-semibold text-mocha-deep' : 'border-line text-ink-soft hover:border-mocha'}`}>{label}</Link>
        ))}
      </nav>

      {error ? (
        <p role="alert" className="mt-6 text-sm text-mocha-deep">가입자를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>
      ) : rows.length === 0 ? (
        <p className="mt-6 text-sm text-mute">{q ? '찾는 가입자가 없어요.' : filter === 'reported' ? '처리 안 한 신고를 받은 사람이 없어요.' : filter === 'banned' ? '정지 중인 사람이 없어요.' : page > 1 ? '이 쪽에는 가입자가 없어요.' : '아직 가입자가 없어요.'}</p>
      ) : (
        <>
          <p className="mt-6 text-sm text-ink-soft">{q || filter !== 'all' ? `찾은 계정 ${total}개` : `전체 ${total}개`}</p>
          <div className="mt-2 overflow-x-auto rounded-2xl border border-line-strong bg-paper">
            <table className="w-full text-left text-sm">
              <thead className="bg-gardenia text-xs text-ink-soft">
                <tr>{['닉네임', '이메일', '로그인 방법', '가입일', '마지막 로그인', '결과물', '레벨', '경험치', '보유 발자국', '캐릭터', '신고', '이용 정지'].map((h) => {
                  // 제목을 눌러도 그 순서로 정렬(많은 순). 지금 정렬된 칸은 ▼
                  const by = SORT_BY[h];
                  return <th key={h} scope="col" aria-sort={by && by === sort ? 'descending' : undefined} className={`${cell} font-medium`}>{by ? <Link href={memberLink(q, 1, filter, by)} className={`hover:text-mocha ${by === sort ? 'font-semibold text-mocha-deep' : ''}`}>{h}{by === sort ? ' ▼' : ''}</Link> : h}</th>;
                })}</tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((m) => (
                  <tr key={m.id}>
                    <td className={`${cell} font-semibold text-ink`}>
                      {m.nickname ?? <span className="font-normal text-mute">아직 없음</span>}
                      {roleText(m.roles).map((r) => <span key={r} className="ml-2 rounded-full bg-mocha-tint px-2 py-0.5 text-xs font-medium text-mocha-deep">{r}</span>)}
                    </td>
                    <td className={`${cell} text-ink-soft`}>{m.email ?? '없음'}</td>
                    <td className={`${cell} text-ink-soft`}>{providerText(m.providers)}</td>
                    <td className={`${cell} tabular-nums text-ink-soft`}>{day(m.joined_at)}</td>
                    <td className={`${cell} tabular-nums text-ink-soft`}>{day(m.last_seen_at)}</td>
                    <td className={`${cell} text-right tabular-nums text-ink-soft`}>{m.posts}</td>
                    <td className={`${cell} text-right tabular-nums font-semibold text-ink`}>Lv.{levelOf(m.xp ?? 0).level}</td>
                    <td className={`${cell} text-right tabular-nums text-ink-soft`}>{m.xp ?? 0}</td>
                    <td className={`${cell} text-right tabular-nums text-ink-soft`}>{m.footprints ?? '—'}</td>
                    <td className={`${cell} text-right tabular-nums text-ink-soft`}>{m.characters}</td>
                    <td className={`${cell} text-right tabular-nums ${m.open_reports ? 'font-semibold text-mocha-deep' : 'text-ink-soft'}`}>{m.open_reports ? <Link href="/admin/reports" className="underline underline-offset-2">{m.open_reports}건 처리 전</Link> : m.reports ? `지난 ${m.reports}건` : '—'}</td>
                    <td className={cell}>
                      {m.id === userId || m.roles.includes('admin') ? <span className="text-xs text-mute">관리자</span> : <BanControls userId={m.id} nickname={m.nickname ?? '이름 없는 회원'} banned={m.banned} compact />}
                      {m.banned && <p className="mt-1 max-w-[16rem] whitespace-normal text-xs text-mute">{m.banned_until ? `${day(m.banned_until)}까지` : '풀 때까지'}{m.ban_reason ? `, ${m.ban_reason}` : ''}</p>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <nav aria-label="쪽" className="mt-4 flex items-center justify-center gap-4 text-sm">
              {page > 1 ? <Link href={memberLink(q, page - 1, filter, sort)} className="text-ink hover:text-mocha">← 이전</Link> : <span className="text-mute">← 이전</span>}
              <span className="tabular-nums text-ink-soft">{page} / {pages}</span>
              {page < pages ? <Link href={memberLink(q, page + 1, filter, sort)} className="text-ink hover:text-mocha">다음 →</Link> : <span className="text-mute">다음 →</span>}
            </nav>
          )}
        </>
      )}
    </PageContainer>
  );
}
