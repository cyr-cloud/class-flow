// 레벨과 경험치 막대 (2026-12-02 사용자 결정). 발자국(쓰는 것)과 따로 보여 준다.
// 경험치 = 공부로 얻은 발자국 합계라서 발자국을 써도 줄지 않는다. 대결·선물·꼬마 AI는 경험치에 들어가지 않는다.

import { levelOf } from "@/lib/footprints/level";

export default function LevelBar({ earned, className = "", dark = false }: { earned: number; className?: string; dark?: boolean }) {
  const { level, exp, need, progress } = levelOf(earned);
  const label = need ? `경험치 ${exp} / ${need}` : "최고 레벨";
  return (
    <div className={`flex min-w-0 items-center gap-2 ${className}`}>
      <b className="shrink-0 tabular-nums">Lv.{level}</b>
      <span role="progressbar" aria-label={`레벨 ${level} 경험치`} aria-valuemin={0} aria-valuemax={need || 1} aria-valuenow={need ? exp : 1} aria-valuetext={label}
        className={`relative h-2 min-w-12 flex-1 overflow-hidden rounded-full ${dark ? "bg-white/20" : "bg-gardenia"}`}>
        <span className="absolute inset-y-0 left-0 rounded-full bg-mocha" style={{ width: `${Math.round(progress * 100)}%` }} />
      </span>
      <span className={`shrink-0 text-xs tabular-nums ${dark ? "text-white/70" : "text-mute"}`}>{label}</span>
    </div>
  );
}
