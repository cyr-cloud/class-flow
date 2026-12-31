import Link from 'next/link';
import type { PromptCard } from '@/lib/azit/cards';
import type { Lesson } from '@/lib/course/model';

// 「프롬프트 따라 하기」 목록 (GAL-13): 유코의 아지트와 같은 순서(이달의 추천 맨 위, 최근순)로 결과 그림과 함께 보여 준다.
export default function PromptGallery({ lessons, cards, counts, href }: {
  lessons: Lesson[]; cards: Map<string, PromptCard>; counts: Map<number, number>; href: (n: number) => string;
}) {
  return (
    <ol className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {lessons.map((l) => {
        const c = cards.get(l.short_code ?? ''), s = c?.sample, image = s?.image ?? c?.art, others = counts.get(l.number) ?? 0;
        return (
          <li key={l.id}>
            <Link href={href(l.number)} className={`flex h-full flex-col overflow-hidden rounded-2xl border bg-paper hover:border-mocha ${c?.pick ? 'border-mocha' : 'border-line'}`}>
              <span className="relative block aspect-[4/5] overflow-hidden bg-cream">
                {/* eslint-disable-next-line @next/next/no-img-element -- 유코의 아지트 공개 그림 */}
                {image && <img src={image} alt="" loading="lazy" className={`absolute inset-0 h-full w-full object-cover ${s?.image ? 'object-top' : ''}`} />}
                {c?.pick && <span className="absolute left-1.5 top-1.5 rounded-full bg-mocha-deep px-2 py-0.5 text-[11px] font-bold text-white">★ 유코 추천</span>}
                {s?.kind === 'video' && <span className="absolute bottom-1.5 left-1.5 rounded-full bg-ink/80 px-2 py-0.5 text-[10px] font-semibold text-white">▶ 영상</span>}
              </span>
              <span className="flex flex-1 flex-col px-3 py-3">
                <span className="break-keep text-sm font-semibold leading-snug text-ink">{l.title}</span>
                {c && <span className="mt-1 block text-xs text-mute">{Number(c.date.slice(5, 7))}/{Number(c.date.slice(8))}{c.needs && `, ${c.needs}`}</span>}
                <span className="mt-auto block pt-2 text-xs font-medium text-mocha-deep">{[s && '유코의 결과', others > 0 && `결과물 ${others}개`].filter(Boolean).join(', ') || '첫 결과를 올려 보세요'}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
