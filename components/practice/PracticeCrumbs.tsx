import Link from "next/link";

// 배움 오솔길 현재 위치(2026-12-14 사용자 「뭐가 대주제고 소주제인지 전혀 눈에 안 들어와」): 배움 오솔길 › 대분류 › 과목 › 단원.
// 마지막 칸(단원)은 지금 있는 곳이라 굵게, 앞 칸은 흐리게. 링크는 배움 오솔길와 과목만(대분류는 첫 화면의 구역이다).
export default function PracticeCrumbs({ group, subject, unit }: { group: string; subject: { name: string; href: string }; unit?: string }) {
  const sep = <span aria-hidden className="text-line-strong">/</span>;
  return (
    <nav aria-label="현재 위치" className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm lg:mt-6">
      <Link href="/practice" className="text-mute hover:text-mocha">배움 오솔길</Link>
      {sep}
      <span className="text-mute">{group}</span>
      {sep}
      <Link href={subject.href} className={unit ? "font-semibold text-ink-soft hover:text-mocha" : "font-bold text-ink"}>{subject.name}</Link>
      {unit && <>{sep}<span aria-current="location" className="font-bold text-ink">{unit}</span></>}
    </nav>
  );
}
