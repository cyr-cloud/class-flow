import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GUIDE, GUIDE_ZONES, type GuidePlace } from "@/lib/space/guide";
import { Doc, Note } from "../../_docs/ui";
import { zoneTitle } from "../../_docs/nav";

// 존별 할 거리. lib/space/guide.ts(마을 안 「🧭 할 거리」와 같은 자료)를 그대로 읽는다.
export function generateStaticParams() {
  return GUIDE_ZONES.map((z) => ({ zone: z.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ zone: string }> }): Promise<Metadata> {
  const { zone } = await params;
  const z = GUIDE_ZONES.find((x) => x.id === zone);
  return { title: `${z ? zoneTitle(z.label) : "마을"} — ClassFlow 가이드` };
}

export default async function ZonePage({ params }: { params: Promise<{ zone: string }> }) {
  const { zone } = await params;
  const z = GUIDE_ZONES.find((x) => x.id === zone);
  if (!z) notFound();
  const items = GUIDE[z.id as GuidePlace];

  return (
    <Doc href={`/about/village/${z.id}`} lead={<><span className="mr-1" aria-hidden="true">{z.label.split(" ")[0]}</span>{z.enter}</>}>
      <nav aria-label="이 존의 할 거리" className="flex flex-wrap gap-2">
        {items.map((it, i) => (
          <a key={it.name} href={`#item-${i}`} className="rounded-full border border-line bg-paper px-3 py-1 text-sm text-ink-soft hover:border-mocha hover:text-ink">{it.name}</a>
        ))}
      </nav>

      {items.map((it, i) => (
        <section key={it.name} id={`item-${i}`} className="scroll-mt-28 grid gap-3 border-t border-line pt-6">
          <h2 className="text-xl font-bold text-ink">{it.name}{it.isNew && <span className="ml-2 rounded-full bg-mocha px-2 py-0.5 align-middle text-xs font-semibold text-white">새로</span>}</h2>
          <p className="text-[15px] leading-relaxed text-ink-soft">{it.how}</p>
          {(it.get || it.need) && (
            <div className="flex flex-wrap gap-2">
              {it.get && <span className="rounded-full bg-mocha-tint px-3 py-1 text-sm font-medium text-mocha-deep">🐾 {it.get}</span>}
              {it.need && <span className="rounded-full bg-cream px-3 py-1 text-sm text-ink-soft">필요: {it.need}</span>}
            </div>
          )}
          {it.more && it.more.length > 0 && (
            <ul className="grid list-disc gap-1.5 pl-5 text-sm leading-relaxed text-ink-soft">
              {it.more.map((m) => <li key={m}>{m}</li>)}
            </ul>
          )}
        </section>
      ))}

      <Note>이 내용은 마을 안 「🧭 할 거리」와 같은 자료예요. 새 콘텐츠가 생기면 여기에도 함께 나와요.</Note>
    </Doc>
  );
}
