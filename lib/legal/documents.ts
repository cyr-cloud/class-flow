// 이용약관·개인정보처리방침 판 번호와 가입 동의 규칙 (LEGAL-04·05).
// 문서를 바꾸면 판 번호를 올린다 → 다음에 올리기·댓글을 하려는 사람에게 다시 동의를 받는다.
// 지금 판은 초안이다(LEGAL-02·03에서 확정하고 전문가 검토 후 '-draft'를 뗀다).
// 2026-12-02 판: 같이 공부하기 마을·발자국·캐릭터·명예의 전당·우편함·전광판을 넣음(사용자 요청 「처리방침 약관 초안 만들어줘」)
// 2026-12-29 판: 명예의 전당 보상을 1,000·500·300으로 올림(사용자 「보상 0하나씩 더 붙여야할듯」)
// 2026-12-30 판: 야시장 입점(그림 이용 허락, 예약과 환불, 만든 사람 몫)(LEGAL-52, GAME-309)
// 2026-12-31 판: 오피스 팀 통화(LEGAL-54, GAME-357)
// 2026-12-31b 판: 수업 방송(CLS-144), 룸메이트(GAME-287, 358), 서비스 발사대(LEGAL-53, GAL-18)
export const TERMS_VERSION = '2026-12-31b-draft';
// 2026-12-07 판: 「내 기기에 남는 것」을 내 강의실(CLS-43) 동작에 맞게 고침, 내 강의실 목록 지우기 안내, 내 강의실 로그인 저장 줄·국외 이전·만 14세·강사 범위(LEGAL-23, CLS-43b)
// 2026-12-07b 판: 실시간 수업 참여 랭킹(이름·점수·마을 캐릭터 얼굴이 같은 수업에 보임, 강사가 끌 수 있음, 별명 가능)(LEGAL-24, CLS-51)
// 2026-12-28 판: 실시간 수업 칭찬 뽑기(이름·결과가 같은 수업에 보임, 지난 기록은 강사만)(LEGAL-51, DRAW-01)
// 2026-12-30 판: 야시장 입점과 예약(LEGAL-52, GAME-309)
// 2026-12-31 판: 오피스 팀 통화(LEGAL-54, GAME-357)
// 2026-12-31b 판: 수업 방송(CLS-144), 룸메이트(GAME-287, 358), 서비스 발사대(LEGAL-53, GAL-18)
// 2027-01-03 판: 과정 안 팀 페이지(LEGAL-55, CLS-21). 1월 3일에 알리고 1월 10일부터 적용
export const PRIVACY_VERSION = '2027-01-03-draft';
// 운영자는 유코스토어와 같은 사업자, 주소는 적지 않는다(2026-11-29 사용자 결정. 주소 표기 필요 여부는 전문가 검토 때 확인).
export const OPERATOR = { company: '유니크코딩', owner: '최유라', businessNo: '401-60-01088', email: 'rkdldk37@gmail.com' } as const;
export const MIN_SIGNUP_AGE = 14; // 클래스플로우는 만 14세 이상만 가입(2026-11-20 결정)

export interface ConsentInput { age14: boolean; terms: boolean; privacy: boolean }

// 세 가지가 모두 true여야 한다. 하나라도 빠지면 무엇이 빠졌는지 알려 준다.
export function checkConsents(value: unknown): { ok: true } | { ok: false; message: string } {
  const v = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  if (v.age14 !== true) return { ok: false, message: `만 ${MIN_SIGNUP_AGE}세 이상만 가입할 수 있어요. 확인란을 체크해 주세요.` };
  if (v.terms !== true) return { ok: false, message: '이용약관에 동의해 주세요.' };
  if (v.privacy !== true) return { ok: false, message: '개인정보 수집·이용에 동의해 주세요.' };
  return { ok: true };
}

// 내가 동의한 판들 중에 지금 판이 모두 있는가
export function hasCurrentConsent(rows: { kind: string; version: string }[]): boolean {
  const has = (kind: string, version: string) => rows.some((r) => r.kind === kind && r.version === version);
  return has('age14', TERMS_VERSION) && has('terms', TERMS_VERSION) && has('privacy', PRIVACY_VERSION);
}
