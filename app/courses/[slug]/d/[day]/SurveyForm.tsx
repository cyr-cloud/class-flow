'use client';
import { startTransition, useActionState, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { sendDaySurvey } from './surveyActions';

const box = 'mt-1.5 w-full rounded-xl border border-line-strong bg-paper px-3.5 py-2.5 text-base text-ink outline-none focus:border-mocha';

const SENT = 'cf-day-survey-sent';

/** 사후 설문 (CLS-117). 이메일과 소식 받기는 켠 차시에서만 받는다(CLS-122) */
export function SurveyForm({ slug, day, accessKey, contact = false, preview = false }: { slug: string; day: string; accessKey: string | null; contact?: boolean; preview?: boolean }) {
  const [state, action, pending] = useActionState(sendDaySurvey, {});
  // 잘못 보내도 쓴 글이 지워지지 않게 값을 들고 있는다
  const [v, setV] = useState({ rating: '', helpful: '', improve: '', next_topic: '', email: '', news: '', tool_rating: '', wish: '' });
  const area = (name: 'helpful' | 'improve' | 'next_topic' | 'wish', label: string, required = false) => (
    <label className="block text-sm font-semibold text-ink">
      {label}{!required && <span className="font-normal text-mute"> (선택)</span>}
      <textarea name={name} rows={3} maxLength={1000} required={required} value={v[name]} onChange={(e) => setV({ ...v, [name]: e.target.value })} className={box} />
    </label>
  );
  const dots = (name: 'rating' | 'tool_rating', legend: string, low: string, high: string) => (
    <fieldset>
      <legend className="text-sm font-semibold text-ink">{legend}</legend>
      <div className="mt-2 grid grid-cols-5 gap-2 sm:grid-cols-10">
        {Array.from({ length: 10 }, (_, i) => String(i + 1)).map((n) => (
          <label key={n} className="cursor-pointer">
            <input type="radio" name={name} value={n} required checked={v[name] === n} onChange={() => setV({ ...v, [name]: n })} className="peer sr-only" />
            <span className="block rounded-xl border border-line-strong bg-paper py-2.5 text-center text-base font-semibold tabular-nums text-ink peer-checked:border-mocha peer-checked:bg-mocha peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-mocha">{n}</span>
          </label>
        ))}
      </div>
      <p className="mt-1.5 flex justify-between text-xs text-mute"><span>1점: {low}</span><span>10점: {high}</span></p>
    </fieldset>
  );
  return (
    // action={…}로 보내면 React가 보낸 뒤 칸을 비워 고른 점수가 사라진다 — 직접 보낸다
    <form onSubmit={(e) => { e.preventDefault(); if (preview) return; sessionStorage.setItem(SENT, '1'); const f = new FormData(e.currentTarget); startTransition(() => action(f)); }} className="mt-4 grid gap-5">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="day" value={day} />
      <input type="hidden" name="key" value={accessKey ?? ''} />
      {contact && (
        <label className="block text-sm font-semibold text-ink">이메일
          <input type="email" name="email" required maxLength={254} autoComplete="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} placeholder="예: name@example.com" className={box} />
        </label>
      )}
      {dots('rating', `오늘 ${slug.startsWith('yuko-azit') ? '세미나는' : '수업은'} 어떠셨나요?`, '최악이었습니다', '너무 좋았어요!')}
      {area('helpful', '가장 도움이 되었던 내용은 무엇인가요?', true)}
      {area('improve', '아쉬웠던 점이나 개선되었으면 하는 점이 있다면 알려주세요.', true)}
      {area('next_topic', '다음에 듣고 싶은 AI 주제가 있다면 적어주세요.')}
      {contact && (
        <fieldset>
          <legend className="text-sm font-semibold text-ink">앞으로도 AI 세미나 소식을 받아보고 싶으신가요?</legend>
          <div className="mt-2 flex gap-5 text-base text-ink">
            {[['yes', '네'], ['no', '아니요']].map(([k, t]) => (
              <label key={k} className="flex cursor-pointer items-center gap-2"><input type="radio" name="news" value={k} required checked={v.news === k} onChange={() => setV({ ...v, news: k })} className="h-5 w-5 accent-[#a47864]" />{t}</label>
            ))}
          </div>
        </fieldset>
      )}
      {dots('tool_rating', '클래스플로우로 수업한 경험은 어떠셨나요?', '불편했어요', '아주 좋았어요!')}
      {area('wish', '클래스플로우에 이런 기능이 있으면 좋겠다 하는 것을 적어 주세요.')}
      <p className="text-xs leading-relaxed text-mute">
        {contact
          ? <>이메일은 세미나 안내 메일을 보내는 데 쓰고, 다음 소식은 「네」를 고른 분께만 보내요. 점수와 답은 강사가 다음 수업을 준비하는 데 쓰고, 이메일을 빼고 후기로 소개할 수 있어요. <a href="/privacy" target="_blank" className="underline">개인정보처리방침</a></>
          : '점수와 답은 강사가 다음 수업을 준비하고 이름 없이 후기로 소개하는 데 써요. 이름이나 연락처는 적지 말아 주세요.'}
      </p>
      <div>
        <button disabled={pending || preview} className="w-full rounded-2xl bg-ink px-6 py-4 text-base font-semibold text-white hover:bg-mocha-deep disabled:opacity-60">{pending ? '보내는 중이에요' : '설문 보내고 자료 열기'}</button>
        {preview && <p className="mt-2 text-sm text-mute">미리보기라서 답이 저장되지 않아요.</p>}
        {state.message && <p role="alert" className="mt-2 text-sm text-mocha-deep">{state.message}</p>}
      </div>
    </form>
  );
}

/** 강사가 설문이 열리기 전에도 학생 화면 그대로 보는 칸 (CLS-119) */
export function SurveyPreview({ when, contact = false }: { when: string; contact?: boolean }) {
  return (
    <details className="group rounded-2xl border border-line-strong bg-cream px-5 py-4">
      <summary className="cursor-pointer font-semibold text-ink">📮 설문 미리보기 <span className="ml-1 text-sm font-normal text-ink-soft">{when}</span></summary>
      <SurveyForm slug="" day="" accessKey={null} contact={contact} preview />
    </details>
  );
}

/** 맨 위 설문 칸 (CLS-141). 누르면 펼쳐지고, 「…#survey」 링크로 들어오면 펼친 채로 보인다 */
export function SurveyBanner({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (location.hash !== '#survey' || !box.current) return;
    box.current.open = true;
    box.current.scrollIntoView({ block: 'start' });
  }, []);
  return (
    <details ref={box} id="survey" className="group scroll-mt-28 overflow-hidden rounded-2xl border-2 border-mocha bg-cream">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-3 bg-mocha-tint px-5 py-5 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="hidden text-3xl sm:block">📮</span>
        <span className="min-w-0 flex-1">
          <b className="block text-lg text-ink">사후 설문에 참여해 주세요</b>
          <span className="text-sm text-ink-soft">2분이면 돼요. 끝난 뒤에 적어 주세요.</span>
        </span>
        <span className="shrink-0 rounded-full bg-mocha-deep px-5 py-2.5 text-sm font-semibold text-white"><span className="group-open:hidden">설문 쓰기</span><span className="hidden group-open:inline">접기</span></span>
      </summary>
      <div className="px-5 pb-5 pt-1">{children}</div>
    </details>
  );
}

const never = () => () => {};

/** 방금 보낸 사람에게만 한 번 「잘 받았어요」. 다시 들어오면 아무것도 보이지 않는다 */
export function SurveySent({ path }: { path: string }) {
  const [now] = useState(() => ({ sent: typeof window !== 'undefined' && sessionStorage.getItem(SENT) === '1' }));
  const show = useSyncExternalStore(never, () => now.sent, () => false);
  const [done, setDone] = useState<'' | 'ok' | 'no'>('');
  useEffect(() => {
    if (!show) return;
    sessionStorage.removeItem(SENT);
    document.getElementById('survey')?.scrollIntoView({ block: 'start' });
  }, [show]);
  if (!show) return null;
  return (
    <section id="survey" aria-label="사후 설문" className="scroll-mt-28 rounded-2xl border border-line-strong bg-mocha-tint px-5 py-4">
      <p role="status" className="font-semibold text-ink">설문 잘 받았어요. 고마워요!</p>
      <p className="mt-1 text-sm text-ink-soft">이 브라우저에서는 자료가 계속 열려요. 다른 기기에서 보려면 내 링크를 저장해 두세요. 이 안내는 지금 한 번만 보여요.</p>
      <button type="button" className="mt-3 rounded-full border border-line-strong bg-paper px-4 py-2 text-sm font-medium text-ink hover:border-mocha hover:text-mocha"
        onClick={async () => {
          try { await navigator.clipboard.writeText(new URL(path, location.href).href); setDone('ok'); } catch { setDone('no'); }
        }}>
        {done === 'ok' ? '복사했어요' : done === 'no' ? '복사하지 못했어요. 이 페이지를 즐겨찾기 해 주세요' : '내 자료 링크 복사'}
      </button>
    </section>
  );
}
