// 신수 각성 단계마다 가호가 얼마나 세지는지(GAME-303, 2026-12-29 사용자 「정령 가호 설명에 신수 단계마다 올라가는거도 적어놔야하는거아냐?」).
// 신수의 집 · 정령 공방 · 내 모습 · 가호 배지가 같은 표를 쓴다. 숫자는 spiritBlessing.ts 하나에만 둔다.
import { GUARDIAN_AWAKE, guardianFor } from "@/lib/space/guardians";
import { spiritEffect, spiritStars, type Spirit, type SpiritStar } from "@/lib/space/spiritBlessing";

export default function SpiritStarList({ element, star, how = true }: { element: Spirit; /** 지금 내 단계. 모르면 비운다 */ star?: number | null; /** 올리는 방법을 함께 적을까 */ how?: boolean }) {
  const g = guardianFor(element);
  return <>
    <ul className="mt-1 grid gap-1 [word-break:keep-all]">
      {([1, 2, 3] as SpiritStar[]).map((n) => (
        <li key={n} aria-current={star === n || undefined} className={`grid grid-cols-[3.4em_1fr] rounded-lg px-1.5 py-0.5 ${star === n ? "bg-mocha-tint font-bold text-ink" : "text-ink-soft"}`}><span aria-label={`${n}단계`}>{spiritStars(n)}</span><span>{spiritEffect(element, n)}</span></li>))}
    </ul>
    {how && g && <p className="mt-1.5 text-xs leading-relaxed text-ink-soft [word-break:keep-all]">같은 속성 신수(<b>{g.name}</b>)를 모시고 각성시키면 올라가요. 데리고 다니며 집중한 시간이 {GUARDIAN_AWAKE[1].toLocaleString("ko-KR")}분 쌓이면 ★2, {GUARDIAN_AWAKE[2].toLocaleString("ko-KR")}분 쌓이면 ★3이고, 내 정령과 같은 속성이라 1.5배로 쌓여요.</p>}
  </>;
}
