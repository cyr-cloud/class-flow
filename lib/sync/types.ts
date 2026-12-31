// 동기화 계층의 계약(interface).
// 화면 코드는 이 SyncProvider에만 의존한다. 로컬 → Supabase 교체가 화면에 영향 없도록.

// 강사가 조작하고 학생이 구독하는 "세션 실시간 상태".
export interface SessionState {
  currentSlide: number; // 1-based
  totalSlides: number;
  // 현재 로드된 PDF를 식별하는 키. 실제 파일 바이트는 별도 저장소(IndexedDB)에 둔다.
  pdfKey: string | null;
  pdfName: string | null;
  /** 강사가 적은 수업 제목. 없으면 파일 이름(pdfName)을 보여준다 */
  title?: string | null;
  /** 지금 열려 있는 참여요소 문항 id. null이면 닫힌 상태 */
  activeActivityId: string | null;
  /** 강사가 정답을 공개했는지 */
  revealAnswer: boolean;
  /** 강사가 마을의 「지금 하는 강의」에서 숨겼는지 */
  unlisted?: boolean;
  /** 참여 랭킹을 보여줄지. false면 끈다 — 녹화 강의처럼 학생이 없을 때. 없으면 켜진 것 */
  ranking?: boolean;
  /** 수업 타이머. 없거나 null이면 꺼진 상태 (lib/live/timer.ts) */
  timer?: import("../live/timer").LiveTimer | null;
  /** 강사 방송(CLS-144). 없거나 null이면 꺼진 상태 (lib/live/air.ts) */
  air?: import("../live/air").LiveAir | null;
  /** 슬라이드 자리에 띄운 움직이는 교안(CLS-44). 없으면 PDF만 */
  webDeck?: import("../lecture/webDeck").WebDeck | null;
  /** 움직이는 교안 장 안에서 「클릭하면 하나씩」 몇 번째까지 보였는지 */
  webStep?: number;
  /** 섹션(CLS-137) — 서버가 내려줄 때만 붙인다(저장하지 않는다). 섹션을 쓰지 않는 수업에는 없다 */
  periodId?: string;
  periods?: import("../live/periods").PeriodRow[];
  updatedAt: number;
}

export const initialSessionState: SessionState = {
  currentSlide: 1,
  totalSlides: 0,
  pdfKey: null,
  pdfName: null,
  activeActivityId: null,
  revealAnswer: false,
  updatedAt: 0,
};

export type Unsubscribe = () => void;

export interface SyncProvider {
  /** 현재 상태 스냅샷 */
  get(): SessionState;
  /** 상태 변경 구독. 즉시 현재값으로 한 번 호출된다. */
  subscribe(listener: (state: SessionState) => void): Unsubscribe;
  /** 상태 일부 갱신 (강사 화면에서 호출). */
  patch(partial: Partial<SessionState>): void;
  /** 정리 */
  dispose(): void;
}
