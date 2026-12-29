// 설문을 켠 차시의 안내 칸 (CLS-117): 잠겨 있으면 언제 열리는지, 설문을 받는 중이면 설문, 보냈으면 내 자료 링크
import Link from 'next/link';
import type { DayGate } from '@/lib/course/daySurveyStore';
import { seoulText } from '@/lib/course/daySurvey';
import { CopyMyLink, SurveyForm } from './d/[day]/SurveyForm';

export function SurveyCard({ g, slug, day, accessKey }: { g: DayGate; slug: string; day: string; accessKey: string | null }) {
  if (!g.gate) return null;
  if (g.token) {
    const q = new URLSearchParams({ course: slug, day, ...(accessKey ? { key: accessKey } : {}), t: g.token });
    return (
      <section id="survey" aria-label="사후 설문" className="scroll-mt-28 rounded-2xl border border-line-strong bg-mocha-tint px-5 py-4">
        <p role="status" className="font-semibold text-ink">설문 잘 받았어요. 고마워요!</p>
        <p className="mt-1 text-sm text-ink-soft">이 브라우저에서는 자료가 계속 열려요. 다른 기기에서 보려면 내 링크를 저장해 두세요.</p>
        <div className="mt-3"><CopyMyLink path={`/api/day-survey?${q}`} /></div>
      </section>
    );
  }
  if (g.surveyOpen && g.why !== 'manager') {
    return (
      <section id="survey" aria-labelledby="survey-title" className="scroll-mt-28 rounded-2xl border-2 border-mocha bg-cream px-5 py-5">
        <h2 id="survey-title" className="text-lg font-bold text-ink">오늘 수업 어떠셨어요?</h2>
        <p className="mt-1 text-sm text-ink-soft">{g.open ? '설문을 보내면 수업이 끝난 뒤에도 교안과 실습가이드를 계속 볼 수 있어요.' : '설문을 보내면 교안과 실습가이드가 바로 열리고, 계속 볼 수 있어요.'} 2분이면 돼요. 이름과 이메일은 받지 않아요.</p>
        <SurveyForm slug={slug} day={day} accessKey={accessKey} />
      </section>
    );
  }
  if (g.why === 'manager') {
    return <p className="rounded-xl border border-dashed border-line-strong px-4 py-3 text-sm text-ink-soft">강사에게만 보여요. 지금 학생에게는 자료가 잠겨 있어요. 학생 화면은 시크릿 창에서 확인할 수 있어요.</p>;
  }
  if (g.open) return null;
  return (
    <p id="survey" className="rounded-2xl border border-line-strong bg-cream px-5 py-4 text-ink-soft">
      {g.why === 'before'
        ? <>🔒 교안과 실습가이드는 <b className="text-ink">{seoulText(g.gate.guide_from)}</b>에 열려요.</>
        : '🔒 설문 기간이 끝나서 자료를 열 수 없어요. 자료가 필요하면 강사에게 알려 주세요.'}
    </p>
  );
}

/** 잠긴 가이드 자리에 두는 안내 */
export function LockedNote({ g, href }: { g: DayGate; href: string }) {
  return (
    <div className="mt-3 text-ink-soft">
      <p>{g.why === 'survey' ? '🔒 설문을 보낸 분에게 열려요. 2분이면 돼요.' : g.why === 'before' ? `🔒 ${seoulText(g.gate!.guide_from)}에 열려요.` : '🔒 설문 기간이 끝나서 열 수 없어요.'}</p>
      {g.why === 'survey' && <Link href={`${href}#survey`} className="mt-3 inline-block rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-mocha-deep">설문하고 가이드 열기</Link>}
    </div>
  );
}
