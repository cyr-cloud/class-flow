// 학생 화면의 섹션 고르기(CLS-137). 지난 섹션은 복습으로 열고, 지금 섹션은 수업 코드로 돌아온다.
// 같은 탭에서 옮겨야 내 답(탭마다 다른 참여자 번호)이 이어진다.
import { parentOf, type PeriodRow } from "@/lib/live/periods";

export default function PeriodTabs({ sessionId, periods, periodId, review }: { sessionId: string; periods: PeriodRow[] | undefined; periodId: string | undefined; review: boolean }) {
  if (!periods || periods.length < 2) return null;
  return (
    <nav aria-label="섹션" className="flex flex-wrap items-center justify-center gap-2 pb-2 text-sm">
      {periods.map((p) => {
        const on = p.id === periodId;
        // 수업이 끝난 뒤 복습으로 들어왔으면(수업 코드 + review) 지금 섹션도 복습으로 연다
        const href = p.current && !review ? `/student/${parentOf(sessionId)}` : `/student/${encodeURIComponent(p.id)}?review=1`;
        return on
          ? <span key={p.id} aria-current="page" className="rounded-full bg-mocha px-3 py-1.5 font-medium text-white">{p.label}</span>
          : <a key={p.id} href={href} className="rounded-full border border-line-strong px-3 py-1.5 text-ink-soft hover:border-mocha hover:text-mocha">{p.label}{p.current ? "" : " 다시 보기"}</a>;
      })}
      {review && <a href={`/student/${parentOf(sessionId)}`} className="rounded-full px-3 py-1.5 text-mocha underline underline-offset-2">실시간 수업으로</a>}
    </nav>
  );
}
