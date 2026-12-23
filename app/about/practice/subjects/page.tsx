import type { Metadata } from "next";
import { Block, Doc, Note, Shot, Table } from "../../_docs/ui";

export const metadata: Metadata = { title: "과목 목록 — ClassFlow 가이드" };

export default function SubjectsPage() {
  return (
    <Doc href="/about/practice/subjects" lead="배움 오솔길에서 풀 수 있는 과목이에요. 과목은 계속 늘어나요.">
      <Block>
        <Table head={["분류", "과목"]} rows={[
          ["코딩", "파이썬 기초, 자바 기초, SQL, 웹 개발, LLM과 Agent, 클라우드와 배포, Git과 협업"],
          ["프롬프트", "프롬프트 설계 기초, 검증과 구조화 출력, RAG 기초, 보안과 명세, 업무 문서와 요약, 디자인과 이미지"],
          ["도메인 지식", "제조와 반도체, 마케팅"],
          ["자격증 기출 모음", "빅데이터분석기사 실기"],
        ]} />
        <Shot name="practice-subjects" caption="분야별 과목 카드. 카드를 누르면 그 과목 지도로 들어가요." />
        <Shot name="practice-certs" caption="자격증 기출 모음은 시험별로 따로 모여 있어요." />
      </Block>
      <Block title="파이썬 기초 단원">
        <Table head={["단원", "내용"]} rows={[
          ["1", "출력, 변수, 자료형"],
          ["2", "문자열과 컬렉션"],
          ["3", "조건과 반복"],
          ["4", "함수"],
          ["5", "모듈, 파일, 객체"],
        ]} />
        <Note>「준비 중」 표시가 있는 과목은 곧 열려요.</Note>
      </Block>
    </Doc>
  );
}
