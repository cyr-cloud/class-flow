import Link from 'next/link';
import { requireAdminPage } from '@/lib/auth/admin';
import { RETENTION_DAYS, retentionReport, type RetentionReport } from '@/lib/live/retention';
import { kv, isShared } from '@/lib/live/storage';
import { createUserClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface ReportCount { handled: number; expired: number; oldest_handled_at: string | null }

const dayFormat = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' });

// 보관 기간 점검 (LEGAL-10). 세기만 하고 아무것도 지우지 않는다. 누르지 않으면 저장소를 훑지도 않는다.
export default async function AdminRetentionPage({ searchParams }: { searchParams: Promise<{ run?: string }> }) {
  const { access } = await requireAdminPage('/admin/retention');
  if (access !== 'admin') return null;
  const run = (await searchParams).run === '1';

  let live: RetentionReport | null = null;
  let error = '';
  let reports: ReportCount | null = null;
  if (run) {
    try {
      live = await retentionReport(kv());
    } catch (e) {
      console.error('[retention]', e);
      error = '수업 기록을 세지 못했어요. 잠시 뒤 다시 눌러 주세요.';
    }
    const client = await createUserClient({ readOnly: true });
    const { data, error: failed } = await client.rpc('admin_report_retention', { p_days: RETENTION_DAYS });
    reports = failed ? null : ((data as ReportCount[] | null) ?? [])[0] ?? null;
  }

  const rows: [string, number][] = live
    ? [
        ['전체 수업', live.sessions],
        ['1년 지난 수업', live.expiredSessions],
        ['그 수업의 백업', live.expiredBackups],
        ['그 수업에서만 쓰는 이미지', live.expiredImages],
        ['그 수업에서만 쓰는 PDF', live.expiredPdfs],
        ['다른 수업도 써서 남길 이미지', live.sharedImages],
        ['어느 수업에도 없는 1년 지난 이미지', live.orphanImages],
        ['날짜를 알 수 없어 남길 수업', live.unknownSessions],
      ]
    : [];

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-16">
      <Link href="/admin" className="text-sm text-mute hover:text-mocha">← 관리자</Link>
      <p className="eyebrow mt-4">LEGAL-10</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">보관 기간 점검</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        마지막으로 바뀐 날부터 <b className="text-ink">1년</b>이 지난 기록을 세요. <b className="text-ink">세기만 하고 지우지 않아요.</b> 채팅 기록과 PPT 원본은 아직 이 숫자에 들어 있지 않아요.
      </p>
      {run && !isShared() && <p role="note" className="mt-4 rounded-xl border border-line bg-cream px-4 py-3 text-sm text-ink-soft">지금은 이 컴퓨터의 기록만 세었어요(공유 저장소 연결 없음).</p>}
      <Link href="/admin/retention?run=1" prefetch={false} className="mt-6 inline-block rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-mocha-deep">
        {run ? '다시 세기' : '지금 세어 보기'}
      </Link>
      {error && <p role="alert" className="mt-4 text-sm text-mocha-deep">{error}</p>}
      {live && (
        <section aria-labelledby="live" className="mt-8">
          <h2 id="live" className="font-semibold text-ink">실시간 수업</h2>
          <dl className="mt-3 divide-y divide-line rounded-2xl border border-line bg-paper">
            {rows.map(([name, n]) => (
              <div key={name} className="flex items-baseline justify-between gap-4 px-4 py-3 text-sm">
                <dt className="text-ink-soft">{name}</dt>
                <dd className="font-semibold tabular-nums text-ink">{n}</dd>
              </div>
            ))}
          </dl>
          {live.oldestLastUsed && <p className="mt-2 text-xs text-mute">가장 오래된 수업은 {dayFormat.format(live.oldestLastUsed)}에 마지막으로 바뀌었어요.</p>}
        </section>
      )}
      {run && (
        <section aria-labelledby="reports" className="mt-8">
          <h2 id="reports" className="font-semibold text-ink">처리한 신고</h2>
          <p className="mt-2 text-sm text-ink-soft">
            {reports ? `전체 ${reports.handled}건 중 1년 지난 것 ${reports.expired}건` : '아직 셀 수 없어요(데이터베이스 준비 전).'}
          </p>
        </section>
      )}
    </main>
  );
}
