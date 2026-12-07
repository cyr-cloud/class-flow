// 움직이는 교안 장의 「클릭하면 하나씩」 단계가 어디까지 왔는지 보여 준다.
// 2026-12-07 사용자: 「엔터를 치면 같은 장에서 애니메이션이 나오는 경우가 있는데, 어디까지 눌러야 이 장이 끝난건지 모르겠어」
// ●●○ = 3단계 중 2단계까지 나옴 · 다 나오면 「다음 → 다음 장」

import { webPage, type WebDeck } from "@/lib/lecture/webDeck";

/** 이 장의 단계 수와 지금 단계. 단계가 없는 장이면 null */
export function webStepInfo(deck: WebDeck | null | undefined, pdfPage: number | undefined, added: boolean, step: number) {
  const page = pdfPage === undefined ? null : webPage(deck, pdfPage, added);
  const max = page === null ? 0 : deck?.steps[page - 1] ?? 0;
  if (max < 1) return null;
  return { max, now: Math.min(Math.max(0, step), max) };
}

export default function WebStepDots({ max, now, dark = false }: { max: number; now: number; dark?: boolean }) {
  const done = now >= max;
  const left = max - now;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
        dark ? "bg-white/10 text-white/80" : done ? "bg-tendril-tint text-tendril-deep" : "bg-[#fff4d6] text-[#7a5600]"
      }`}
      title={done ? "이 장에 나올 것이 다 나왔어요. 다음을 누르면 다음 장으로 넘어가요" : `이 장에 ${left}번 더 나올 것이 있어요`}
      aria-label={`이 장 단계 ${now} / ${max}`}
    >
      <span className="flex gap-1" aria-hidden>
        {Array.from({ length: max }, (_, i) => (
          <i key={i} className={`block h-2 w-2 rounded-full ${i < now ? (dark ? "bg-white" : "bg-current") : dark ? "bg-white/25" : "bg-current opacity-25"}`} />
        ))}
      </span>
      {done ? "다 나옴 · 다음 → 다음 장" : `${left}번 더 눌러야 이 장 끝`}
    </span>
  );
}
