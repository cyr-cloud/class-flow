// 가이드 문서 공통 부품. 문서마다 <Doc href=…>로 감싸면 제목 위 분류 이름과 맨 아래 「이전 · 다음」이 붙는다.
import Image from "next/image";
import Link from "next/link";
import { DOC_FLAT, groupOf, neighbors } from "./nav";
import { SHOTS } from "./shots";

export function Doc({ href, lead, children }: { href: string; lead?: React.ReactNode; children: React.ReactNode }) {
  const title = DOC_FLAT.find((d) => d.href === href)?.title ?? "";
  const { prev, next } = neighbors(href);
  return (
    <>
      <p className="eyebrow">{groupOf(href)}</p>
      <h1 className="mt-2 text-3xl font-bold leading-tight text-ink">{title}</h1>
      {lead && <p className="mt-4 text-[16px] leading-relaxed text-ink-soft">{lead}</p>}
      <div className="doc-body mt-8 grid gap-8">{children}</div>
      <nav aria-label="이전 다음 문서" className="mt-16 grid gap-3 border-t border-line pt-8 sm:grid-cols-2">
        {prev ? (
          <Link href={prev.href} className="rounded-2xl border border-line bg-paper p-4 hover:border-mocha">
            <span className="block text-xs text-mute">← 이전</span>
            <span className="mt-1 block text-sm font-semibold text-ink">{prev.title}</span>
          </Link>
        ) : <span />}
        {next && (
          <Link href={next.href} className="rounded-2xl border border-line bg-paper p-4 text-right hover:border-mocha">
            <span className="block text-xs text-mute">다음 →</span>
            <span className="mt-1 block text-sm font-semibold text-ink">{next.title}</span>
          </Link>
        )}
      </nav>
    </>
  );
}

export function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="text-xl font-bold text-ink">{children}</h2>;
}

export function P({ children }: { children: React.ReactNode }) {
  return <p className="text-[15px] leading-relaxed text-ink-soft">{children}</p>;
}

export function Block({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3">
      {title && <H2>{title}</H2>}
      {children}
    </section>
  );
}

export function List({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="grid list-disc gap-1.5 pl-5 text-[15px] leading-relaxed text-ink-soft">
      {items.map((t, i) => <li key={i}>{t}</li>)}
    </ul>
  );
}

export function Note({ children, tone = "tip" }: { children: React.ReactNode; tone?: "tip" | "warn" }) {
  return (
    <div role="note" className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${tone === "tip" ? "border-mocha/40 bg-mocha-tint text-mocha-deep" : "border-line-strong bg-cream text-ink"}`}>
      {children}
    </div>
  );
}

export function Cards({ items }: { items: { icon: string; title: string; body: React.ReactNode; href?: string }[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {items.map((c) => {
        const inner = <>
          <p className="text-2xl" aria-hidden="true">{c.icon}</p>
          <p className="mt-2 text-[15px] font-bold text-ink">{c.title}</p>
          <div className="mt-1 text-sm leading-relaxed text-ink-soft">{c.body}</div>
        </>;
        return c.href
          ? <Link key={c.title} href={c.href} className="rounded-2xl border border-line bg-paper p-5 hover:border-mocha">{inner}</Link>
          : <div key={c.title} className="rounded-2xl border border-line bg-paper p-5">{inner}</div>;
      })}
    </div>
  );
}

export function Steps({ items }: { items: { title: string; body: React.ReactNode }[] }) {
  return (
    <ol className="grid gap-3">
      {items.map((s, i) => (
        <li key={s.title} className="flex gap-4 rounded-2xl border border-line bg-paper p-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">{i + 1}</span>
          <div className="text-sm leading-relaxed text-ink-soft">
            <p className="text-[15px] font-bold text-ink">{s.title}</p>
            <div className="mt-1">{s.body}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line">
      <table className="w-full min-w-[440px] text-left text-sm">
        <thead className="bg-cream text-ink">
          <tr>{head.map((h) => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="text-ink-soft">
          {rows.map((r) => (
            <tr key={r.join("|")} className="border-t border-line">
              {r.map((c, i) => <td key={i} className={`px-4 py-2.5 align-top ${i === 0 ? "font-medium text-ink" : ""}`}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function B({ children }: { children: React.ReactNode }) {
  return <b className="font-semibold text-ink">{children}</b>;
}

export function A({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="font-medium text-ink underline underline-offset-2 hover:text-mocha">{children}</Link>;
}

// 실제 화면 캡처. 빨간 네모는 누를 자리, 흐린 곳은 다른 사람 정보라 가린 곳.
export function Shot({ name, caption }: { name: string; caption?: React.ReactNode }) {
  const size = SHOTS[name];
  if (!size) return null;
  const [w, h] = size;
  return (
    <figure className="grid gap-2">
      <a href={`/about/shots/${name}.webp`} target="_blank" rel="noreferrer" className="block rounded-2xl border-2 border-ink/35 bg-ink/[0.09] p-2.5 shadow-[0_6px_20px_rgba(40,30,20,0.14)] hover:border-mocha" style={{ maxWidth: w + 18 }}>
        <Image src={`/about/shots/${name}.webp`} alt={typeof caption === "string" ? caption : "ClassFlow 화면"} width={w} height={h} sizes="(min-width: 1024px) 768px, 100vw" className="h-auto w-full rounded-lg border border-ink/25 bg-white" unoptimized />
      </a>
      {caption && <figcaption className="text-xs leading-relaxed text-mute">{caption}</figcaption>}
    </figure>
  );
}
