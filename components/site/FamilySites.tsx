import { FAMILY } from "@/lib/family";

/** 첫 화면 아래 형제 사이트 카드. 새 창으로 열어 보던 화면을 잃지 않게 한다 */
export default function FamilySites() {
  return (
    <section aria-labelledby="home-family" className="page-shell mt-16">
      <p className="eyebrow">FAMILY SITES</p>
      <h2 id="home-family" className="mt-2 text-2xl font-bold text-ink">유코가 만든 다른 곳</h2>
      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {FAMILY.map((s) => (
          <li key={s.id}>
            <a href={s.url} target="_blank" rel="noopener" className="flex h-full items-center gap-4 rounded-2xl border border-line bg-paper p-4 transition-colors hover:border-mocha sm:gap-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image} alt="" loading="lazy" className="aspect-[16/10] w-28 shrink-0 rounded-xl border border-line object-cover object-top sm:w-48" />
              <span className="min-w-0 break-keep">
                <strong className="block text-lg text-ink">{s.name}</strong>
                <span className="mt-1 block text-sm leading-6 text-ink-soft">{s.line}</span>
                <span className="mt-2 block text-sm font-semibold text-mocha-deep">둘러보기 ↗<span className="sr-only"> (새 창)</span></span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
