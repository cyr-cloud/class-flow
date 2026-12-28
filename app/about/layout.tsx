import type { Metadata } from "next";
import { tabMetadata } from "@/lib/share/tabs";
import PageContainer from "@/components/PageContainer";
import DocSidebar from "./_docs/Sidebar";
import OnThisPage from "./_docs/OnThisPage";

export const metadata: Metadata = tabMetadata("about", "클래스플로우란? — ClassFlow 가이드", true);

// 「클래스플로우란?」 사용 가이드. 왼쪽 목차 + 본문 + 오른쪽 이 페이지 목차(공식 문서 방식, 2026-12-23).
export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return (
    <PageContainer className="pb-24 pt-8 lg:pt-10">
      <div className="grid gap-6 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[230px_minmax(0,1fr)_200px]">
        <aside><DocSidebar /></aside>
        <article className="min-w-0 max-w-[880px]">{children}</article>
        <aside className="hidden xl:block"><OnThisPage /></aside>
      </div>
    </PageContainer>
  );
}
