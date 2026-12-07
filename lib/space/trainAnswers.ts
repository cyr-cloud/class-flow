// GAME-118 (2026-12-07 사용자 「이미 푼건 내가 제출했던 답안을 그대로 유지해주면 좋겠는데」).
// 코드·빈칸은 회원별 브라우저에만 보관한다. 초안과 정답 확정 답안은 서로 덮어쓰지 않는다.
export type TrainInput = string | string[];
type StorageAccess = () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const browserStorage: StorageAccess = () => window.localStorage;

export function trainAnswerKey(userId: string, problemId: string, stage: number) {
  return `classflow:train:${encodeURIComponent(userId)}:${encodeURIComponent(problemId)}:${stage}`;
}

function parseInput(raw: string | null, fallback: TrainInput): TrainInput | undefined {
  try {
    const value: unknown = JSON.parse(raw ?? 'null');
    if (typeof fallback === 'string') return typeof value === 'string' ? value : undefined;
    return Array.isArray(value) && value.length === fallback.length && value.every((v) => typeof v === 'string') ? value : undefined;
  } catch { return undefined; }
}

/** 빈 문자열·빈칸 배열도 유효한 초안이다. 깨진 저장값은 다음 후보로 넘어간다. */
export function restoreTrainAnswer(draft: string | null, correct: string | null, fallback: TrainInput): TrainInput {
  return parseInput(draft, fallback) ?? parseInput(correct, fallback) ?? fallback;
}

export function readTrainAnswer(key: string, fallback: TrainInput, storage: StorageAccess = browserStorage): TrainInput {
  try {
    const local = storage();
    return restoreTrainAnswer(local.getItem(`${key}:draft`), local.getItem(`${key}:correct`), fallback);
  } catch { return fallback; }
}

export function saveTrainAnswer(key: string, kind: 'draft' | 'correct', value: TrainInput, storage: StorageAccess = browserStorage) {
  try { storage().setItem(`${key}:${kind}`, JSON.stringify(value)); } catch { /* 저장 제한이어도 계속 푼다. */ }
}

export function clearTrainDraft(key: string, storage: StorageAccess = browserStorage) {
  try { storage().removeItem(`${key}:draft`); } catch { /* 개인 정보 모드 등은 조용히 무시한다. */ }
}
