// 공유 링크로 들어온 학생에게 차시 교안을 바로 띄우는 칸 (CLS-42).
// 강사가 실시간 수업을 열어 두었으면 「실시간 수업 들어가기」로 강사 화면을 따라간다.
import Link from 'next/link';
import { lecturePassUrl } from '@/lib/lecture/passUrl';
import { cleanLiveCode, embedDeckUrl, lectureIndex, type ClassDay } from '@/lib/course/days';

export function LiveJoin({ day }: { day: Pick<ClassDay, 'live_code'> }) {
  const code = cleanLiveCode(day.live_code);
  if (!code) return null;
  return (
    <Link href={`/student/${code}`} className="flex items-center gap-3 rounded-2xl bg-ink px-5 py-4 text-white hover:bg-mocha-deep">
      <span aria-hidden className="relative flex h-3 w-3 shrink-0">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rosetan opacity-75 motion-reduce:hidden" />
        <span className="relative inline-flex h-3 w-3 rounded-full bg-rosetan" />
      </span>
      <span className="min-w-0 flex-1">
        <b className="block text-[15px]">실시간 수업 들어가기</b>
        <span className="text-sm text-white/70">강사님이 넘기는 대로 같이 넘어가고, 퀴즈와 실습에 바로 참여해요</span>
      </span>
      <span aria-hidden className="text-xl">›</span>
    </Link>
  );
}

/** 실습 파일 받기 (CLS-130): 추가 자료 가운데 zip은 눈에 띄는 버튼으로. 사용자 「zip 받는 버튼이 어디있어?」 */
export const isZip = (x: { url: string }) => /\.zip(\?|$)/i.test(x.url);
export function PracticeZip({ day }: { day: Pick<ClassDay, 'extras'> }) {
  return day.extras.filter(isZip).map((x) => (
    <a key={x.url} href={x.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-2xl border-2 border-mocha bg-paper px-5 py-4 hover:bg-mocha-tint">
      <span aria-hidden className="text-2xl">📦</span>
      <b className="min-w-0 flex-1 text-[15px] text-ink">{x.label}</b>
      <span className="shrink-0 rounded-full bg-mocha px-4 py-2 text-sm font-semibold text-white">받기 ↓</span>
    </a>
  ));
}

/** 교안 미리보기. 끼워 넣을 수 없는 주소면 아무것도 그리지 않는다(아래 교안 링크로 연다).
 *  sandbox는 두지 않는다: 크롬 PDF 보기가 sandbox 안에서는 막힌다. 다른 사이트 화면이라 우리 페이지에는 손대지 못한다 */
// CLS-60 · 2026-12-07 사용자 「복습할땐」 — live 없이 열되 과정·일자 권한 확인은 그대로 거친다.
export function DeckEmbed({ day, course, accessKey }: { day: Pick<ClassDay, 'day' | 'deck_url' | 'html_url' | 'deck_name' | 'title'>; course: string; accessKey?: string | null }) {
  const embed = embedDeckUrl(day.html_url) ?? embedDeckUrl(day.deck_url);
  const local = lectureIndex(embed);
  const src = local ? lecturePassUrl(local, { course, day: day.day, key: accessKey }) : embed;
  if (!src) return null;
  return (
    <div className="overflow-hidden rounded-2xl border border-line-strong bg-ink">
      <iframe
        src={src}
        title={`${day.title} 교안`}
        className="aspect-video w-full"
        allow="fullscreen"
        allowFullScreen
        loading="eager"
        referrerPolicy="no-referrer"
      />
      {/* 교안 서버가 다른 사이트 안에 보이기를 막아 두면 빈 칸이 된다 — 그때는 새 창으로 */}
      <a href={local ? src : day.html_url || day.deck_url || src} target="_blank" rel="noopener noreferrer"
        className="block bg-paper px-4 py-2 text-right text-xs text-ink-soft hover:text-mocha">
        안 보이면 새 창으로 열기 ↗
      </a>
    </div>
  );
}
