"use client";

// 문제 본문 구역(2026-12-14 사용자 「어디까지가 스토리텔링이고 어디까지가 문제인지 한눈에 안 들어옴, 가독성 좋게」).
// 이야기(따뜻한 바탕 상자) → 개념(흰 상자, 접기) → 문제(모카 테두리, 묻는 문장이 가장 크고 굵게) → 바로 아래 보기·빈칸.
// 구역은 빌드 스크립트(scripts/build-practice-course.mjs splitSections)가 나눠 sections로 보낸다. 없는 문제는 예전처럼 본문 한 덩어리.

import GuideMarkdown from "@/components/lecture/GuideMarkdown";

import type { ProblemSections as ProblemSectionsData } from "@/lib/practice/tree";

const Label = ({ children }: { children: React.ReactNode }) => <p className="eyebrow mb-2 text-mocha-deep">{children}</p>;

export function StoryBox({ s }: { s: ProblemSectionsData }) {
  return (
    <section aria-label="이야기" className="mt-5 overflow-hidden rounded-2xl border border-line bg-gardenia/60">
      {s.image && (
        // eslint-disable-next-line @next/next/no-img-element -- 로그인 회원 전용 경로에서 받는 그림이라 next/image 최적화를 쓰지 않는다
        <img src={s.image.src} alt={s.image.alt} loading="lazy" decoding="async" className="block aspect-[16/9] w-full object-cover object-[center_30%] sm:aspect-[5/2]" />
      )}
      <div className="px-5 py-4">
        <Label>이야기</Label>
        {/* 서술·대사가 줄마다 문단이라(PRAC-32) 문단 사이는 본문보다 조금 좁게 */}
        <div className="text-[15px] [&_.guide-markdown]:text-ink [&_.guide-markdown>*+*]:mt-2.5"><GuideMarkdown source={s.story} /></div>
      </div>
    </section>
  );
}

export function ConceptBox({ s }: { s: ProblemSectionsData }) {
  return (
    <details open className="group mt-4 rounded-2xl border border-line bg-paper">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-5 py-3 [&::-webkit-details-marker]:hidden">
        <span className="eyebrow text-mocha-deep">개념</span>
        <span className="text-xs text-mute"><span className="group-open:hidden">펼치기</span><span className="hidden group-open:inline">접기</span></span>
      </summary>
      <div className="border-t border-line px-5 pb-4 pt-3 text-sm"><GuideMarkdown source={s.concept} /></div>
    </details>
  );
}

export function QuestionBox({ s }: { s: ProblemSectionsData }) {
  return (
    <section aria-label="문제" className="mt-6 rounded-2xl border-2 border-mocha bg-mocha-tint px-5 py-4">
      <Label>문제</Label>
      <div className="text-lg font-bold leading-snug sm:text-xl [&_.guide-markdown]:leading-snug [&_.guide-markdown]:text-ink"><GuideMarkdown source={s.question} /></div>
      {s.task && <div className="mt-3 rounded-xl bg-paper px-4 py-3 text-sm"><GuideMarkdown source={s.task} /></div>}
      {s.howto && <div className="mt-2 text-xs text-ink-soft"><GuideMarkdown source={`푸는 방법 — ${s.howto}`} /></div>}
    </section>
  );
}

export function HelpBox({ s }: { s: ProblemSectionsData }) {
  if (!s.help) return null;
  return (
    <details className="mt-3 rounded-xl border border-dashed border-line-strong px-4 py-2 text-sm">
      <summary className="cursor-pointer text-xs font-semibold text-ink-soft">막힐 때</summary>
      <div className="mt-2 text-ink-soft"><GuideMarkdown source={s.help} /></div>
    </details>
  );
}
