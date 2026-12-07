import Link from "next/link";
import type { ClassPlace } from "@/lib/live/mine";

/** 과정 머리줄(CLS-63). place가 없으면 「따로 연 수업」 */
export default function CourseHeader({ place, count }: { place: ClassPlace | null; count: number }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-gardenia/50 px-5 py-3">
      <span aria-hidden className="text-lg">{place ? "📚" : "🗂️"}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold tracking-wide text-mute">{place ? "과정" : "과정에 붙지 않은 수업"}</p>
        <p className="truncate text-[15px] font-bold text-ink">{place ? place.courseTitle : "따로 연 수업"} <span className="text-xs font-normal text-mute">· 수업 {count}개</span></p>
      </div>
      {place?.courseHref && (
        <Link href={place.courseHref} className="text-xs font-medium text-mocha hover:underline">과정 페이지 ›</Link>
      )}
    </div>
  );
}
