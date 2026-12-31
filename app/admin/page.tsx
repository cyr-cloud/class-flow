import Link from 'next/link';
import { requireAdminPage } from '@/lib/auth/admin';
import { coursePath } from '@/lib/course/model';
import { postPath, REPORT_HIDE_AT, reportReasonLabel } from '@/lib/gallery/model';
import { adminReportAlerts } from '@/lib/gallery/store';
import { createUserClient } from '@/lib/supabase/server';
import PageContainer from '@/components/PageContainer';

const timeFormat = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

const SECTIONS = [
  { id: 'COURSE', title: '강의와 차시', body: '강의 만들기, 차시 추가와 순서 변경, 실습 안내 작성', href: '/admin/courses' },
  { id: 'ADM-02', title: '신고 처리', body: '결과물, 댓글 숨김, 복구, 삭제, 글쓴이 이용 정지', href: '/admin/reports' },
  { id: 'GAL-10', title: '아지트에 올라온 결과물', body: '바로 공개된 프롬프트 결과물 보기, 내리기', href: '/admin/showcase' },
  { id: 'GAL-18', title: '서비스 발사대', body: '학생이 올린 서비스와 신고된 후기 보기, 숨기기', href: '/admin/launch' },
  { id: 'GAL-17', title: '초대 쿠폰', body: '홍보용 초대 코드 만들기, 코드별 가입한 사람 수', href: '/admin/invites' },
  { id: 'SHARE', title: '링크와 QR 공유', body: '차시 짧은 링크(/p/코드)와 QR 이미지 내려받기', href: '/admin/share' },
  { id: 'ADM-04', title: '가입자', body: '가입한 사람 목록과 찾기, 신고된 계정 이용 정지', href: '/admin/members' },
  { id: 'ADM-03', title: '현황', body: '새 가입자(날짜별)와 차시별 결과물 수', href: '/admin/stats' },
  { id: 'GAME-92', title: '존 열림 현황', body: '회원이 어느 존과 컬렉션까지 열었는지(다음 존 고르기)', href: '/admin/zones' },
  { id: 'GAME-46', title: '캐릭터와 마을 열기', body: '회원에게 여는 스위치(지금은 관리자만)', href: '/admin/game' },
  { id: 'GAME-49', title: '강아지 퀴즈', body: '마을 퀴즈 문제 넣기, 확인하고 켜기와 내리기', href: '/admin/quiz' },
  { id: 'GAME-309', title: '야시장 입점 신청', body: '학생이 낸 옷, 탈것, 꾸미기 확인, 승인, 취소, 전달', href: '/admin/stalls' },
  { id: 'GAME-62', title: '우편함', body: '회원이 보낸 버그 신고와 의견 읽기, 처리 표시', href: '/admin/feedback' },
  { id: 'LEGAL-10', title: '보관 기간 점검', body: '1년 지난 수업 기록과 신고를 세기(지우지 않음)', href: '/admin/retention' },
];

// 관리자 첫 화면. 실제 기능은 갤러리(GAL)가 생긴 뒤 ADM-02·03에서 채운다.
// 레이아웃은 화면 이동 때 다시 실행되지 않을 수 있어서, /admin 아래 모든 page도 각자 권한을 확인한다.
export default async function AdminHome() {
  const { access, nickname } = await requireAdminPage();
  if (access !== 'admin') return null;
  const alerts = await adminReportAlerts(await createUserClient({ readOnly: true })).catch(() => []);
  const hidden = alerts.filter((a) => a.status === 'hidden').length;
  return (
    <PageContainer className="py-16">
      <p className="eyebrow">ADMIN</p>
      <h1 className="mt-3 text-2xl font-bold text-ink">관리자</h1>
      <p className="mt-2 text-sm text-ink-soft">{nickname ?? '관리자'}님으로 들어왔어요.</p>

      {/* GAL-06 관리자 알림: 처리 안 한 신고. 자동 숨김(서로 다른 3명)이 먼저. 처리 버튼은 ADM-02에서 */}
      <section aria-labelledby="report-alerts" className={`mt-8 rounded-2xl border px-5 py-5 ${hidden > 0 ? 'border-mocha bg-mocha-tint' : 'border-line bg-paper'}`}>
        <h2 id="report-alerts" className="font-semibold text-ink">
          {alerts.length === 0 ? '새 신고가 없어요' : `🚩 처리 안 한 신고 ${alerts.length}건`}
          {hidden > 0 && <span className="ml-2 text-sm font-normal text-mocha-deep">자동으로 숨겨진 것 {hidden}건</span>}
        </h2>
        {alerts.length > 0 && (
          <Link href="/admin/reports" className="mt-3 inline-block rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-mocha-deep">신고 처리하러 가기 →</Link>
        )}
        {alerts.length > 0 && (
          <ul className="mt-4 grid gap-3">
            {alerts.map((a) => {
              const link = postPath(coursePath(a.course_slug, null, a.lesson_number), a.post_id);
              return (
                <li key={a.target + a.target_id} className="rounded-xl border border-line bg-paper px-4 py-3 text-sm">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-mute">
                    <span className={`rounded-full px-2 py-0.5 font-medium ${a.status === 'hidden' ? 'bg-mocha text-white' : 'bg-cream text-ink-soft'}`}>
                      {a.status === 'hidden' ? '자동 숨김' : `신고 ${a.report_count}/${REPORT_HIDE_AT}`}
                    </span>
                    <span>{a.target === 'post' ? '결과물' : '댓글'}</span>
                    <span>{a.reasons.map(reportReasonLabel).join(', ')}</span>
                    <span className="ml-auto">{timeFormat.format(new Date(a.last_reported_at))}</span>
                  </p>
                  <p className="mt-1.5 font-medium text-ink break-words">{a.target === 'comment' ? `“${a.excerpt}”` : a.title}</p>
                  <p className="mt-0.5 text-xs text-mute break-words">
                    {a.author}, {a.course_title} {a.lesson_number}차시{a.target === 'comment' && `, 「${a.title}」의 댓글`}
                  </p>
                  {a.target === 'post' && a.excerpt && <p className="mt-1 line-clamp-2 text-xs text-ink-soft break-words">{a.excerpt}</p>}
                  {(a.status === 'visible' || a.target === 'comment') && (
                    <Link href={link} className="mt-2 inline-block text-xs text-mocha hover:underline">결과물 열어 보기 →</Link>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {SECTIONS.map((s) => (
          <li key={s.id}>
            {'href' in s && s.href ? (
              <Link href={s.href} className="block h-full rounded-2xl border border-line bg-paper p-5 transition-colors hover:border-mocha">
                <p className="eyebrow">{s.id}</p>
                <h2 className="mt-2 font-semibold text-ink">{s.title}</h2>
                <p className="mt-1 text-sm text-ink-soft">{s.body}</p>
                <p className="mt-4 text-xs text-mocha">열기 →</p>
              </Link>
            ) : (
              <div className="h-full rounded-2xl border border-line bg-paper p-5">
                <p className="eyebrow">{s.id}</p>
                <h2 className="mt-2 font-semibold text-ink">{s.title}</h2>
                <p className="mt-1 text-sm text-ink-soft">{s.body}</p>
                <p className="mt-4 text-xs text-mute">곧 열려요</p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </PageContainer>
  );
}
