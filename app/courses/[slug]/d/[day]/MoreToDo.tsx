import Link from 'next/link';
import type { MoreItem } from '@/lib/course/dayMore';

/** 「더 해 보기 (선택)」(CLS-142): 배움 오솔길 문제와 마을 사건. 붙일 것이 없으면 칸도 없다 */
export function MoreToDo({ items }: { items: MoreItem[] }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="more" className="mt-6 rounded-2xl border border-dashed border-line-strong bg-paper px-5 py-4">
      <h2 id="more" className="text-sm font-bold text-ink">
        🎯 더 해 보기 (선택)
        <span className="ml-2 font-normal text-ink-soft">안 해도 괜찮아요. 시간이 남거나 복습하고 싶을 때 해 봐요</span>
      </h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {items.map((m) => (
          <li key={m.href}>
            <Link href={m.href} className="flex h-full items-center gap-3 rounded-xl border border-line bg-cream px-4 py-3.5 hover:border-mocha">
              <span aria-hidden className="text-2xl">{m.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-mocha">{m.kind}</span>
                <b className="block text-[15px] text-ink">{m.title}</b>
                <span className="mt-0.5 block text-sm text-ink-soft">{m.about}</span>
              </span>
              <span aria-hidden className="text-mute">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
