import Link from 'next/link';
import { galleryImageUrl } from '@/lib/gallery/model';
import { LAUNCH_STAGE, launchPath, type LaunchCard } from '@/lib/launch/model';

// 서비스 카드 목록(GAL-18). 발사대 페이지와 메인이 함께 쓴다
export default function LaunchCards({ items }: { items: LaunchCard[] }) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  return (
    <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 [word-break:keep-all]">
      {items.map((l) => (
        <li key={l.id}>
          <Link href={launchPath(l.id)} className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-paper transition-colors hover:border-mocha">
            {/* eslint-disable-next-line @next/next/no-img-element -- Storage 공개 주소 */}
            <img src={galleryImageUrl(base, l.image)} alt="" loading="lazy" className="aspect-video w-full border-b border-line bg-cream object-cover object-top" />
            <div className="flex flex-1 flex-col p-5">
              <p className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="rounded-full bg-mocha-tint px-2 py-0.5 font-semibold text-mocha-deep"><span aria-hidden="true">{LAUNCH_STAGE[l.stage].icon}</span> {LAUNCH_STAGE[l.stage].label}</span>
                {l.want > 0 && <span className="rounded-full bg-ink px-2 py-0.5 font-semibold text-white">후기 {l.want}개 부탁해요</span>}
                {l.status === 'hidden' && <span className="rounded-full bg-cream px-2 py-0.5 text-ink-soft">숨겨졌어요</span>}
              </p>
              <h3 className="mt-2 break-words text-lg font-bold text-ink">{l.title}</h3>
              <p className="mt-1 line-clamp-2 flex-1 break-words text-sm text-ink-soft">{l.tagline}</p>
              <p className="mt-3 text-xs text-ink-soft">{l.maker} 만듦, 써 본 사람 {l.people}명</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
