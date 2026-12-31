// 강의 일자 ↔ 배움 오솔길 과목 매핑(PRAC-22, 2026-12-15 사용자 「새싹 2기 강의자료에 각 일자별로 맨 끝에 해당 내용 관련된 문제 링크 연결」).
// 과목 쪽 꼬리표(scripts/practice-course/<과목>.mjs의 COURSE.tags)와 같은 문자열을 쓴다 — 테스트가 맞는지 본다.
// subject가 null이면 아직 문제가 없는 일자다. 강의자료 맨 끝 「복습 문제」 블록 문구는 docs/practice-lecture-links.md.

// 2026-12-18(PRAC-40): 링크는 과목이 아니라 강의별 묶음(content/practice/sets.json)으로 건다. set이 그 묶음 id다
export interface LectureLink { tag: string; lecture: string; topic: string; subject: string | null; set?: string; /** 마을 사건 번호(CLS-142). 학생 공개일 때만 날짜 페이지에 보인다 */ caseId?: string }

export const SITE = 'https://class.yuniq-coding.shop';

export const LECTURE_LINKS: LectureLink[] = [
  { tag: '새싹 2기 3주차 1일', lecture: 'sesac2-w3d1', topic: 'AI 골든벨 출전 — 프롬프트 설계', subject: 'prompt-design', set: 'w3d1-prompt' },
  { tag: '새싹 2기 3주차 2일', lecture: 'sesac2-w3d2', topic: 'AI 심판 VAR 판정실 — 검증과 구조화 출력', subject: 'verify-output', set: 'w3d2-verify' },
  { tag: '새싹 2기 3주차 3일', lecture: 'sesac2-w3d3', topic: '놀이공원 AI 안내 데스크 — RAG 기초', subject: 'rag-basics', set: 'w3d3-rag' },
  { tag: '새싹 2기 3주차 4일', lecture: 'sesac2-w3d4', topic: '방탈출 카페 AI 게임마스터 — 보안과 명세', subject: 'secure-spec', set: 'w3d4-secure', caseId: 'ax02' },
  { tag: '새싹 2기 4주차 1일', lecture: 'sesac2-w4d1', topic: '월말 경비 정산 — 문서를 데이터로', subject: 'doc-data', set: 'w4d1-doc' },
  { tag: '새싹 2기 4주차 2일', lecture: 'sesac2-w4d2', topic: '청구 서류를 지급 판정으로 — 문서 대조와 판정', subject: 'doc-judge', set: 'w4d2-judge' },
  { tag: '새싹 2기 4주차 3일', lecture: 'sesac2-w4d3', topic: '입고검사 성적서 오류 진단 — 추출 오류 진단', subject: 'doc-errors', set: 'w4d3-errors' },
  { tag: '새싹 2기 4주차 4일', lecture: 'sesac2-w4d4', topic: '지급검수 테스트 데이터셋 — 테스트 데이터셋 만들기', subject: 'test-data', set: 'w4d4-testset', caseId: 'ax03' },
  { tag: '새싹 2기 5주차 1일', lecture: 'sesac2-w5d1', topic: '다음 순서를 모델이 정하게 하기 — 에이전트 기초', subject: 'agent-basics', set: 'w5d1-agent' },
  { tag: '새싹 2기 5주차 2일', lecture: 'sesac2-w5d2', topic: '찾아보고 기억하는 에이전트 — 에이전트의 도구와 기억', subject: 'agent-memory', set: 'w5d2-memory' },
  { tag: '새싹 2기 5주차 3일', lecture: 'sesac2-w5d3', topic: '속지 않고 개인정보를 유출하지 않는 에이전트 — 에이전트 안전장치', subject: 'agent-safety', set: 'w5d3-safety' },
  { tag: '새싹 2기 5주차 4일', lecture: 'sesac2-w5d4', topic: '켜기 전에 점검하는 에이전트 — 에이전트 점검과 운영', subject: 'agent-ops', set: 'w5d4-ops', caseId: 'ax04' },
];

/** 날짜 페이지 「더 해 보기」용: 웹교안 이름(sesac2-w3d1)으로 찾기 */
export const lectureExtras = (lecture: string | null | undefined) => LECTURE_LINKS.find((l) => l.lecture === lecture) ?? null;

/** 강의자료 끝에 거는 주소: 묶음 입구(이어 풀 곳으로 보낸다). 묶음이 없으면 과목 입구, 문제가 없으면 null */
export const reviewUrl = (l: LectureLink) => (l.set ? `${SITE}/practice/set/${l.set}` : l.subject ? `${SITE}/practice/bank/${l.subject}` : null);
