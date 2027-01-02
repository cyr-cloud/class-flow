// 배움 오솔길 문제은행 카테고리 트리(PRAC-07 설계 · PRAC-08 첫 적용, 2026-12-14).
// 대분류 > 과목 > 단원. 과목 정의는 이 파일 한 곳에만 둔다(헤더 탭의 lib/nav/tabs.ts처럼). 화면·서버 양쪽에서 쓰고 정답은 없다.
// 설계 원본: docs/practice-categories.md · 노션 PRAC-07.

/** cert는 첫 화면 일반 분야 목록에 섞지 않고 「자격증 기출 모음」 구역에만 보인다 */
export type PracticeGroupId = 'coding' | 'prompt' | 'domain' | 'cert';
/** python = 기존 3단계 문제(카테고리 5개) · bank = 문제은행(content/practice/bank.json) · soon = 준비 중 */
export type SubjectKind = 'python' | 'bank' | 'soon';

/** draft = 검토 중 과목. 운영(next start/Vercel)에서는 문제가 서버에서 빠져 목록·주소·정답·발자국 모두 없다(lib/practice/bank.ts showDrafts) */
export interface PracticeSubject { id: string; group: PracticeGroupId; name: string; blurb: string; kind: SubjectKind; draft?: true }

export const PRACTICE_GROUPS: readonly { id: Exclude<PracticeGroupId, 'cert'>; name: string; blurb: string }[] = [
  { id: 'coding', name: '코딩', blurb: '코드를 읽고 채우고 직접 써 보기' },
  { id: 'prompt', name: '프롬프트', blurb: '프롬프트에 들어갈 말을 고르고 채우기' },
  { id: 'domain', name: '도메인 지식', blurb: '분야별 용어와 개념 맞추기' },
];

export const PRACTICE_SUBJECTS: readonly PracticeSubject[] = [
  { id: 'python', group: 'coding', name: '파이썬 기초', blurb: '빈칸 → 한 줄 → 전부, 세 단계로 채우기', kind: 'python' },
  // 2026-12-18 사용자 「이거 두개는 일단 준비중으로 막아줘, 내가 나중에 확인하고 올리게」: 파이썬 활용 · 데이터분석을 준비 중으로(kind 'soon').
  // 문제 데이터 · 진도 · 정답 키는 그대로 두고 여기서만 닫는다. 다시 열 때는 두 줄의 kind를 'bank'로 되돌리면 된다
  // PRAC-48(2027-01-03): 코드가 미리 채워진 문제(읽고 고치기, 깨진 것 고치기, 하나 덧붙이기) 시범 과목. 강사 확인 전이라 운영에서 숨긴다(draft)
  { id: 'python-fix', group: 'coding', name: '파이썬 고쳐 보기', blurb: '읽고 고치기, 깨진 것 고치기, 하나 덧붙이기', kind: 'bank', draft: true },
  { id: 'python-more', group: 'coding', name: '파이썬 활용', blurb: 'API, 자동화, 응용 실습', kind: 'soon' },
  { id: 'java', group: 'coding', name: '자바 기초', blurb: '변수, 조건, 반복, 메서드, 클래스, Spring', kind: 'bank' },
  { id: 'sql', group: 'coding', name: 'SQL', blurb: '조회, 집계, 결합, 서브쿼리, 윈도 함수', kind: 'bank' },
  { id: 'data', group: 'coding', name: '데이터분석', blurb: 'Numpy, Pandas, 시각화, 모델 평가', kind: 'soon' },
  { id: 'web', group: 'coding', name: '웹 개발', blurb: 'HTML, CSS, JavaScript, 서버', kind: 'bank' },
  { id: 'llm', group: 'coding', name: 'LLM, Agent', blurb: 'LLM 활용, 에이전트, RAG', kind: 'bank' },
  { id: 'cloud', group: 'coding', name: '클라우드, 배포', blurb: 'Firebase, AWS, 배포', kind: 'bank' },
  { id: 'git', group: 'coding', name: 'Git, 협업', blurb: '버전 관리, GitHub 협업', kind: 'bank' },
  // 과목은 과정명이 아니라 주제명(2026-12-14 사용자 「카테고리에 새싹3주차라고 넣으면 안되지」). 처음 문제는 새싹 2기 3주차 1일 복습으로 만들었고
  // 그 연결은 문제의 tags(내부 꼬리표)에만 둔다. 검토가 끝날 때까지 운영에서 숨긴다(draft, 카드 「새싹만 빼고 배포」). 개발 서버에서는 보인다
  // 2026-12-15 사용자 「오솔길 배포해」: 검토 끝, 운영에 공개(draft 해제)
  { id: 'prompt-design', group: 'prompt', name: '프롬프트 설계 기초', blurb: '역할, 출력 형식, CoT, Few-shot, Temperature', kind: 'bank' },
  // PRAC-34~36(2026-12-18): 3주차 2~4일 과목. 2026-12-18 사용자 「둘다」로 운영 공개(draft 해제)
  { id: 'verify-output', group: 'prompt', name: '검증과 구조화 출력', blurb: '다수결, 검산, 정확도, JSON, 스키마', kind: 'bank' },
  { id: 'rag-basics', group: 'prompt', name: 'RAG 기초', blurb: '임베딩, 청킹, 검색, 근거, 거절', kind: 'bank' },
  { id: 'secure-spec', group: 'prompt', name: '보안과 명세', blurb: '인젝션, 가드레일, 메모리, 명세서, 합격선', kind: 'bank' },
  // PRAC-46(2026-12-31): 문서 처리 과목. 2027-01-01 사용자 「공개해」로 운영 공개(draft 해제)
  { id: 'doc-data', group: 'prompt', name: '문서를 데이터로', blurb: '읽기, 추출, 스키마, 일치율, 가리기', kind: 'bank' },
  { id: 'doc-judge', group: 'prompt', name: '문서 대조와 판정', blurb: '서류 분류, 키, 규칙 검사, 판정, 장부 대조', kind: 'bank' },
  { id: 'doc-errors', group: 'prompt', name: '추출 오류 진단', blurb: '성공과 정답, 처음 틀린 노드, 정답 데이터, 다시 재기', kind: 'bank' },
  { id: 'test-data', group: 'prompt', name: '테스트 데이터셋 만들기', blurb: '문제 유형, 가상 문서, 정답표, 채점, API', kind: 'bank' },
  { id: 'agent-basics', group: 'prompt', name: '에이전트 기초', blurb: '워크플로우, 다섯 패턴, LangGraph, Tool Calling, ReAct', kind: 'bank' },
  { id: 'agent-memory', group: 'prompt', name: '에이전트의 도구와 기억', blurb: 'MCP, 도구 스키마, 입력 검증, Agentic RAG, 메모리', kind: 'bank' },
  { id: 'agent-safety', group: 'prompt', name: '에이전트 안전장치', blurb: '컨텍스트, 인젝션과 권한, 개인정보, 사람 승인', kind: 'bank' },
  { id: 'agent-ops', group: 'prompt', name: '에이전트 점검과 운영', blurb: '평가 데이터셋, 평가기, 비용, pytest, 하네스, 명세서', kind: 'bank' },
  { id: 'prompt-basic', group: 'prompt', name: '프롬프트 기본기', blurb: '역할, 맥락, 형식, 용어', kind: 'soon' },
  { id: 'prompt-work', group: 'prompt', name: '업무 문서, 요약', blurb: '요약, 검토, 보고서', kind: 'bank' },
  { id: 'prompt-visual', group: 'prompt', name: '디자인, 이미지', blurb: '시각 자료, 이미지, 콘텐츠', kind: 'bank' },
  { id: 'prompt-video', group: 'prompt', name: '영상', blurb: '영상 프롬프트', kind: 'soon' },
  { id: 'manufacturing', group: 'domain', name: '제조, 반도체', blurb: '공정, 센서, 불량, 품질', kind: 'bank' },
  { id: 'marketing', group: 'domain', name: '마케팅', blurb: 'GA4, 광고, 퍼널, 고객 분석', kind: 'bank' },
  { id: 'design-terms', group: 'domain', name: '디자인', blurb: '디자인 용어', kind: 'soon' },
  { id: 'video-terms', group: 'domain', name: '영상', blurb: '영상 용어', kind: 'soon' },
  { id: 'bigdata-practical', group: 'cert', name: '빅데이터분석기사 실기', blurb: '작업형 1, 2, 3유형', kind: 'bank' },
];

// 자격증 기출 모음(2026-12-14 사용자 「자격증은 기출문제 따로 모아두는게 더 좋을듯」): 일반 과목에 섞지 않고
// 시험 > 회차·과목으로 따로 둔다. 기출 원문은 저작권 확인 전이라 아직 자리만 있다(문제 0개).
export interface CertExam { id: string; name: string; parts: readonly string[] }
export const CERT_EXAMS: readonly CertExam[] = [
  { id: 'bigdata-written', name: '빅데이터분석기사 필기', parts: ['빅데이터 분석 기획', '빅데이터 탐색', '빅데이터 모델링', '빅데이터 결과 해석'] },
  { id: 'bigdata-practical', name: '빅데이터분석기사 실기', parts: ['작업형 1유형', '작업형 2유형', '작업형 3유형'] },
  { id: 'eip-written', name: '정보처리기사 필기', parts: ['소프트웨어 설계', '소프트웨어 개발', '데이터베이스 구축', '프로그래밍 언어 활용', '정보시스템 구축 관리'] },
  { id: 'eip-practical', name: '정보처리기사 실기', parts: ['코드 결과 추적', 'SQL', '용어 단답'] },
];

/** 예전 과목 주소 → 새 주소(이어서 풀기에 남은 옛 주소용) */
export const MOVED_SUBJECTS: Readonly<Record<string, string>> = { 'sesac-w3': 'prompt-design' };
/** 대분류 이름(현재 위치 표시용). cert는 「자격증 기출 모음」 */
export const groupName = (id: PracticeGroupId) => (id === 'cert' ? '자격증 기출 모음' : PRACTICE_GROUPS.find((g) => g.id === id)?.name ?? '');
export const bankSubject = (id: string) => PRACTICE_SUBJECTS.find((s) => s.id === id && s.kind === 'bank');
/** 준비 중 과목(kind 'soon'). 문제 데이터가 있어도 목록 · 주소 · 채점 · 그림 · 오답 노트에서 모두 빠진다(lib/practice/bank.ts) */
export const isSoonSubject = (id: string) => PRACTICE_SUBJECTS.some((s) => s.id === id && s.kind === 'soon');
export const isDraftSubject = (id: string) => PRACTICE_SUBJECTS.some((s) => s.id === id && s.draft);
export const isBankId = (v: unknown): v is string => typeof v === 'string' && /^LB-[0-9a-f]{10}$/.test(v);
export const bankPath = (subject: string, id?: string) => `/practice/bank/${subject}${id ? `/${id}` : ''}`;

/** 화면으로 보내는 문제은행 문항(정답·해설 없음) */
/** 출처 표시: 일반 과목은 「자체 제작」만. 자격증 기출 모음만 「복원 문제 (시험명 회차)」를 허용한다(2026-12-14 사용자 「복원 문제라고 써두면 될걸?」) */
export const isCertSubject = (id: string) => PRACTICE_SUBJECTS.some((s) => s.id === id && s.group === 'cert');
export const isAllowedOrigin = (origin: string, cert: boolean) => origin === '자체 제작' || (cert && /^복원 문제 \(.+\)$/.test(origin));
/** read = 읽고 정답 보기 · choice = 객관식 · steps = 3단계(빈칸 → 한 줄 → 전체)
 *  pick = 보기 고르기(하나 또는 여럿, 서버 채점) · fill = 프롬프트 빈칸(허용 답 여러 개, 서버 채점) — 과정 복습 문제(PRAC-10)만 쓴다 */
// order = 순서 놓기 · match = 짝맞추기(pair)·나눠 담기(group)·OX(ox) · spot = 틀린 줄 찾기(PRAC-42, 2026-12-24 사용자 「객관식만 너무 많은거같아」)
// fix = 코드가 미리 채워진 문제(PRAC-48, 2027-01-03). 시작 코드를 고쳐 실행한 출력으로 채점한다(3단계의 「전체 쓰기」와 같은 비교)
export type BankKind = 'read' | 'choice' | 'steps' | 'pick' | 'fill' | 'order' | 'match' | 'spot' | 'fix';
export type MatchMode = 'pair' | 'group' | 'ox';
/** edit = 읽고 고치기(도는 코드의 값이나 글자 바꾸기) / bug = 깨진 것 고치기(에러가 나거나 결과가 틀린 코드) / add = 하나 덧붙이기(도는 코드에 한 줄 더) */
export type FixMode = 'edit' | 'bug' | 'add';
export const FIX_MODES: Readonly<Record<FixMode, { name: string; sticker: string; guide: string }>> = {
  edit: { name: '읽고 고치기', sticker: '수정형', guide: '잘 도는 코드예요. 먼저 읽어 본 뒤, 요구한 대로 값이나 글자를 바꿔 보세요.' },
  bug: { name: '깨진 것 고치기', sticker: '버그형', guide: '에러가 나거나 결과가 틀리는 코드예요. 실행해서 원인을 찾고 고쳐 보세요.' },
  add: { name: '하나 덧붙이기', sticker: '추가형', guide: '잘 도는 코드예요. 있는 줄은 그대로 두고, 요구한 줄을 하나 더 써 보세요.' },
};
export const isFixMode = (v: unknown): v is FixMode => v === 'edit' || v === 'bug' || v === 'add';
// 2026-12-14 사용자 「3단계 및 빈칸 채우기로 구현 안된곳은 일단 준비중으로 막아놔」: 3단계 문제만 연다.
// 데이터는 그대로 두고 여기서만 막으므로, 3단계로 바뀐 문제는 자동으로 열린다. 과목에 열린 문제가 없으면 「준비 중」.
// pick·fill은 직접 만든 과정 복습 문제(content/practice/course.json)에만 있어 함께 연다(자료실 객관식 choice는 계속 막는다).
export const BANK_OPEN_KINDS: readonly BankKind[] = ['steps', 'pick', 'fill', 'order', 'match', 'spot', 'fix'];
/** 한 번에 채점하는 과정 복습 문제(코드 3단계가 아닌 것) */
export const isQuizKind = (kind: string): boolean => ['pick', 'fill', 'order', 'match', 'spot'].includes(kind);
/** 단계가 하나뿐인 문제(계정 진도를 1단계 하나로 본다): 과정 복습 문제와 코드 고치기 */
export const isSingleKind = (kind: string): boolean => isQuizKind(kind) || kind === 'fix';
/** 문제 종류 이름(목차 · 제목 옆 스티커, PRAC-45) */
export const kindName = (kind: BankKind, mode?: MatchMode | FixMode): string | null =>
  kind === 'fix' ? (isFixMode(mode) ? FIX_MODES[mode].sticker : '코드형')
  : kind === 'pick' || kind === 'choice' ? '객관식' : kind === 'fill' ? '단답형' : kind === 'order' ? '순서형' : kind === 'spot' ? '오류형' : kind === 'steps' ? '코드형'
  : kind === 'match' ? (mode === 'ox' ? 'OX형' : mode === 'group' ? '분류형' : '연결형') : null;
export const isOpenBankKind = (kind: string): boolean => (BANK_OPEN_KINDS as readonly string[]).includes(kind);

/** 3단계 문제가 화면에 받는 것(빈칸 답·한 줄 답·정답 코드는 빠진다) */
/** 코드 고치기 문제가 화면에 받는 것(정답 코드와 해설은 빠진다) */
export interface BankFix { starter: string; expected: string }
export interface BankSteps { blankCode: string; blankCount: number; lineCode: string; starter: string; expected: string; files: string[]; note?: string }
/** pick: multi면 여러 개 고르기(정답 수 pickCount) · fill: [[n]] 빈칸이 든 프롬프트 글 */
export interface BankItem { id: string; origin: string; subject: string; unit: string; kind: BankKind; title: string; problem: string; options?: string[]; steps?: BankSteps; pickCount?: number; fill?: string; level?: number; blankLabels?: string[]; sections?: ProblemSections;
  cards?: string[]; mode?: MatchMode | FixMode; left?: string[]; right?: string[]; lines?: string[]; fix?: BankFix }
/** 문제 본문 구역(과정 복습 문제만). image는 이야기 삽화(로그인 회원 전용 경로) */
export interface ProblemSections { story: string; concept: string; question: string; task?: string; howto?: string; help?: string; image?: { src: string; alt: string } }
export type BankListItem = Pick<BankItem, 'id' | 'unit' | 'kind' | 'title' | 'mode'>;
/** 단원 이론 쪽(PRAC-19). 문제가 아니라 채점·발자국·진도 숫자에 들어가지 않는다. n = 단원 순서(1부터) */
export interface BankTheoryRef { n: number; unit: string; title: string }
/** 단원별로 묶기(목록 순서 유지) — 오솔길 진도(PRAC-21) */
export function unitsOf<T extends { unit: string; id: string; title: string }>(list: T[]): { name: string; items: { id: string; title: string }[] }[] {
  const out: { name: string; items: { id: string; title: string }[] }[] = [];
  for (const x of list) {
    if (out.at(-1)?.name !== x.unit) out.push({ name: x.unit, items: [] });
    out.at(-1)!.items.push({ id: x.id, title: x.title });
  }
  return out;
}
export const theoryPath = (subject: string, n: number) => `/practice/bank/${subject}/theory/${n}`;
