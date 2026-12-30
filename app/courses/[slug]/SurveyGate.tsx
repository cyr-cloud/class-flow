// 설문을 켠 차시의 안내 칸 (CLS-117): 잠겨 있으면 언제 열리는지, 설문을 받는 중이면 설문, 보냈으면 내 자료 링크
import Link from 'next/link';
import type { DayGate } from '@/lib/course/daySurveyStore';
import { seoulText } from '@/lib/course/daySurvey';
import { resultsPath } from '@/lib/course/days';
import { CopyMyLink, SurveyForm, SurveyPreview } from './d/[day]/SurveyForm';

export function SurveyCard({ g, slug, day, accessKey, folded = false }: { g: DayGate; slug: string; day: string; accessKey: string | null; folded?: boolean }) {
  if (!g.gate) return null;
  if (g.token) {
    const q = new URLSearchParams({ course: slug, day, ...(accessKey ? { key: accessKey } : {}), t: g.token });
    return (
      <section id="survey" aria-label="사후 설문" className="scroll-mt-28 rounded-2xl border border-line-strong bg-mocha-tint px-5 py-4">
        <p role="status" className="font-semibold text-ink">설문 잘 받았어요. 고마워요!</p>
        <p className="mt-1 text-sm text-ink-soft">이 브라우저에서는 자료가 계속 열려요. 다른 기기에서 보려면 내 링크를 저장해 두세요.</p>
        <div className="mt-3 flex flex-wrap gap-2"><Link href={resultsPath(slug, accessKey, day)} className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-mocha-deep">📊 다른 분들의 답 보기</Link><CopyMyLink path={`/api/day-survey?${q}`} /></div>
      </section>
    );
  }
  const shut = [!g.deck.open && '교안', !g.guide.open && '실습가이드'].filter(Boolean).join('과 ');
  const manager = g.deck.why === 'manager' || g.guide.why === 'manager';
  if (g.surveyOpen && !manager) {
    if (folded) {
      return (
        <details id="survey" className="group scroll-mt-28 rounded-2xl border-2 border-mocha bg-cream px-5 py-4">
          <summary className="cursor-pointer font-bold text-ink">📮 사후 설문 쓰기 <span className="ml-1 text-sm font-normal text-ink-soft">끝나면 눌러서 적어 주세요</span></summary>
          <SurveyForm slug={slug} day={day} accessKey={accessKey} contact={!!g.gate.ask_contact} />
        </details>
      );
    }
    return (
      <section id="survey" aria-labelledby="survey-title" className="scroll-mt-28 rounded-2xl border-2 border-mocha bg-cream px-5 py-5">
        <h2 id="survey-title" className="text-lg font-bold text-ink">오늘 수업 어떠셨어요?</h2>
        <p className="mt-1 text-sm text-ink-soft">{shut ? `설문을 보내면 잠겨 있는 ${shut === '교안' ? '교안이' : `${shut}가`} 바로 열리고, 계속 볼 수 있어요.` : g.deck.why === 'class' || g.guide.why === 'class' ? '설문을 보내면 수업이 끝난 뒤에도 자료를 계속 볼 수 있어요.' : '다음 수업을 준비하는 데 큰 도움이 돼요.'} 2분이면 돼요. {!g.gate.ask_contact && '이름과 이메일은 받지 않아요.'}</p>
        <SurveyForm slug={slug} day={day} accessKey={accessKey} contact={!!g.gate.ask_contact} />
      </section>
    );
  }
  if (manager) {
    const hidden = [g.deck.why === 'manager' && '교안', g.guide.why === 'manager' && '실습가이드'].filter(Boolean).join('과 ');
    return (
      <div id="survey" className="grid scroll-mt-28 gap-3">
        <p className="rounded-xl border border-dashed border-line-strong px-4 py-3 text-sm text-ink-soft">지금 학생에게는 {hidden}{hidden === '교안' ? '이' : '가'} 잠겨 있고, 강사에게만 보여요. 학생 화면은 시크릿 창에서 확인할 수 있어요.</p>
        {g.gate.enabled && <Link href={resultsPath(slug, accessKey, day)} className="justify-self-start rounded-full border border-line-strong bg-paper px-4 py-2 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">📊 설문 결과 보기</Link>}
        {g.gate.enabled && <SurveyPreview contact={!!g.gate.ask_contact} when={g.surveyOpen ? '지금 학생에게 열려 있어요' : g.surveySoon ? `학생에게는 ${seoulText(g.gate.survey_from!)}에 열려요` : '설문 기간이 끝났어요'} />}
      </div>
    );
  }
  const soon = g.surveySoon && <>📮 사후 설문은 <b className="text-ink">{seoulText(g.gate.survey_from!)}</b>에 이 자리에서 열려요.</>;
  if (!shut) return soon ? <p id="survey" className="scroll-mt-28 rounded-2xl border border-line-strong bg-cream px-5 py-4 text-ink-soft">{soon}</p> : null;
  const why = g.deck.open ? g.guide.why : g.deck.why;
  return (
    <p id="survey" className="scroll-mt-28 rounded-2xl border border-line-strong bg-cream px-5 py-4 text-ink-soft">
      {why === 'before'
        ? <>🔒 {shut}{shut === '교안' ? '은' : '는'} <b className="text-ink">{seoulText(g.gate.guide_from!)}</b>에 열려요.</>
        : why === 'private' ? `🔒 강사가 지금은 ${shut === '교안' ? '교안을' : `${shut}를`} 공개하지 않았어요.`
        : '🔒 설문 기간이 끝나서 자료를 열 수 없어요. 자료가 필요하면 강사에게 알려 주세요.'}
      {soon && <span className="mt-1 block">{soon}</span>}
    </p>
  );
}

/** 잠긴 가이드 자리에 두는 안내 */
export function LockedNote({ g, href }: { g: DayGate; href: string }) {
  return (
    <div className="mt-3 text-ink-soft">
      <p>{g.guide.why === 'survey' ? '🔒 설문을 보낸 분에게 열려요. 2분이면 돼요.' : g.guide.why === 'before' ? `🔒 ${seoulText(g.gate!.guide_from!)}에 열려요.` : g.guide.why === 'private' ? '🔒 강사가 지금은 실습가이드를 공개하지 않았어요.' : '🔒 설문 기간이 끝나서 열 수 없어요.'}</p>
      {g.guide.why === 'survey' && <Link href={`${href}#survey`} className="mt-3 inline-block rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-mocha-deep">설문하고 가이드 열기</Link>}
    </div>
  );
}
