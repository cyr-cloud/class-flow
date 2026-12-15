// 배움 오솔길 문제·이론 화면의 공통 틀(PRAC-23, 2026-12-15 사용자 「오른쪽 하얀색 부분 섹션 너무 좁은데 좀 넓혀주고 … 전부다 동일한 너비로」).
// 맨 위 오솔길 띠 → (왼쪽 목차 260px | 본문) 두 칸. 본문 칸은 위치 표시부터 시작하고 남은 폭을 다 쓴다.
// 파이썬 기초(훈련장 포함) · 문제은행 · 프롬프트 과목 · 이론 쪽이 모두 이 틀을 쓴다. 폭을 바꿀 때는 여기만 고친다.

import type { ReactNode } from 'react';
import { FOCUS_SLOT } from '@/lib/practice/focusSlot';

export default function PracticeLayout({ trail, nav, crumbs, children }: { trail?: ReactNode; nav: ReactNode; crumbs: ReactNode; children: ReactNode }) {
  return (
    <>
      {trail}
      <div className="mx-auto grid max-w-7xl gap-2 px-4 pb-10 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-6">
        {nav}
        <div className="min-w-0">
          {/* 위치 표시 줄 오른쪽 칸: 집중 타이머(PRAC-25, app/practice/layout.tsx의 PracticeFocus가 여기에 그린다) */}
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <div className="min-w-0">{crumbs}</div>
            <div id={FOCUS_SLOT} className="mt-2 empty:hidden lg:mt-6" />
          </div>
          {children}
        </div>
      </div>
    </>
  );
}
