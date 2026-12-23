import PageContainer from "@/components/PageContainer";
import DocSidebar from "./_docs/Sidebar";

// 「클래스플로우란?」 사용 가이드. 왼쪽 목차 + 오른쪽 본문(공식 문서 방식, 2026-12-23).
export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return (
    <PageContainer className="pb-24 pt-8 lg:pt-10">
      <div className="grid gap-6 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-12">
        <aside><DocSidebar /></aside>
        <article className="min-w-0 max-w-3xl">{children}</article>
      </div>
    </PageContainer>
  );
}
