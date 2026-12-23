import Link from 'next/link';
import PageContainer from '@/components/PageContainer';

// 이용약관·개인정보처리방침 공통 틀. 「전문가 검토 전」 안내 상자는 2026-12-23 사용자 「전문가 검토전 저런건 빼, 광고하는것도 아니고」로 뺐다. 판 이름의 -draft도 화면에는 보이지 않게 한다(동의 기록 값은 그대로).
export default function LegalDoc({ title, version, children }: { title: string; version: string; draft?: boolean; children: React.ReactNode }) {
  return (
    <PageContainer width="read" className="py-14">
      <p className="eyebrow">ClassFlow</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">{title}</h1>
      <p className="mt-2 text-xs text-mute">판: {version.replace(/-draft$/, "")}</p>
      <div className="legal-doc mt-8 grid gap-6 text-[15px] leading-relaxed text-ink-soft">{children}</div>
      <p className="mt-10 text-sm text-mute">
        <Link href="/terms" className="hover:text-mocha">이용약관</Link> · <Link href="/privacy" className="hover:text-mocha">개인정보처리방침</Link>
      </p>
    </PageContainer>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      <div className="mt-2 grid gap-2">{children}</div>
    </section>
  );
}

export function Todo({ children }: { children: React.ReactNode }) {
  return <mark className="rounded bg-mocha-tint px-1 text-mocha-deep">[확인 필요] {children}</mark>;
}
